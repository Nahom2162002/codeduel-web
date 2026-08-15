import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import { anthropic } from '@/lib/anthropic';
import Problem from '@/models/Problem';
import DiagnosticsSession from '@/models/DiagnosticsSession';
import DailyDuelCount from '@/models/DailyDuelCount';
import { isValidLanguage } from '@/lib/inputValidator';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

const SEVERITIES = ['critical', 'warning', 'style'];
// Requested count is always 2-5 (see defectCount below) — this is just a
// sanity ceiling against a malformed/runaway generation, not a real limit.
const MAX_DEFECTS = 10;

export async function OPTIONS() {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
}

function parseGeneratedSample(raw: string): { code: string; findings: { severity: string; lineStart: number; lineEnd: number; text: string }[] } | null {
    let parsed: any;
    try {
        const clean = raw.replace(/```json|```/g, '').trim();
        parsed = JSON.parse(clean);
    } catch {
        return null;
    }
    if (typeof parsed?.code !== 'string' || !parsed.code.trim() || !Array.isArray(parsed.findings) || parsed.findings.length > MAX_DEFECTS) return null;

    const lineCount = parsed.code.split('\n').length;
    const findings = parsed.findings
        .map((f: any) => {
            const severity = typeof f?.severity === 'string' ? f.severity.toLowerCase() : '';
            const lineStart = Math.max(1, Math.min(lineCount, Math.round(Number(f?.lineStart))));
            const lineEndRaw = Math.round(Number(f?.lineEnd ?? f?.lineStart));
            const lineEnd = Math.max(lineStart, Math.min(lineCount, Number.isFinite(lineEndRaw) ? lineEndRaw : lineStart));
            const text = typeof f?.text === 'string' ? f.text.trim() : '';
            if (!SEVERITIES.includes(severity) || !Number.isFinite(lineStart) || !text) return null;
            return { severity, lineStart, lineEnd, text };
        })
        .filter(Boolean);

    if (findings.length === 0) return null;
    return { code: parsed.code, findings };
}

export async function POST(req: NextRequest) {
    let reservedSlot = false;
    let dayKey: Date | null = null;
    let userId: string | null = null;

    try {
        await connectDB();
        const user = await getUserFromRequest(req);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });
        userId = user._id.toString();

        // Each sample is a real Claude generation call — same abuse-guard shape as review/submit.
        const { allowed, retryAfterSeconds } = await checkRateLimit(`diagnostics-start:${user._id}`, 20, 10 * 60 * 1000);
        if (!allowed) return rateLimitResponse(retryAfterSeconds, corsHeaders);

        const { language: rawLanguage } = await req.json().catch(() => ({}));
        const language = isValidLanguage(rawLanguage) ? rawLanguage : 'python';

        // Free users get 1 Diagnostics sample per day — reserved here, before
        // the (real, costly) Claude generation call, so a maxed-out free user
        // can't rack up generation calls that will just get thrown away.
        if (user.plan === 'free') {
            dayKey = new Date();
            dayKey.setHours(0, 0, 0, 0);

            try {
                await DailyDuelCount.findOneAndUpdate(
                    { userId: user._id, date: dayKey, diagnosticsCount: { $lt: 1 } },
                    { $inc: { diagnosticsCount: 1 } },
                    { upsert: true, new: true }
                );
                reservedSlot = true;
            } catch (reserveErr: any) {
                if (reserveErr.code === 11000) {
                    return NextResponse.json({
                        error: 'Diagnostics Bay is limited to 1 sample per day on the free plan.',
                        diagnosticsLimitReached: true
                    }, { status: 403, headers: corsHeaders });
                }
                throw reserveErr;
            }
        }

        const [problem] = await Problem.aggregate([{ $sample: { size: 1 } }]);
        if (!problem) return NextResponse.json({ error: 'No problems available' }, { status: 500, headers: corsHeaders });

        // A fixed defect count made every sample feel the same once you'd seen
        // a few — randomizing it per sample means you can't just memorize
        // "there are always 3."
        const defectCount = Math.floor(Math.random() * 4) + 2; // 2-5

        const prompt = `Write a ${language} solution to the following problem that LOOKS like a plausible, mostly-working submission but secretly contains exactly ${defectCount} real, distinct defects a careful reviewer would catch. Mix the severities across at least two different levels — at least one must be "critical" (an actual correctness bug, e.g. wrong logic, off-by-one, unhandled case that changes the output); spread the rest across "critical", "warning" (something risky but not always wrong, e.g. avoidable inefficiency, dead/unused code, missing edge case), and "style" (readability/cleanliness issue, e.g. redundant control flow, poor naming, unnecessary complexity) so the mix doesn't fall into the same pattern every time. Do not add comments that hint at the bugs. The code should otherwise look like a genuine attempt.

Problem: ${problem.title}
${problem.description}

Respond with ONLY a JSON object, no markdown fences, no commentary, in exactly this shape:
{
  "code": "the full solution as a single string with \\n line breaks, no markdown fences inside it",
  "findings": [
    { "severity": "critical" | "warning" | "style", "lineStart": <1-indexed line number>, "lineEnd": <1-indexed line number, same as lineStart unless the issue spans multiple lines>, "text": "<one or two sentences describing the defect, written for the person who has to explain it in a review>" }
  ]
}
"findings" must contain exactly ${defectCount} entries. The line numbers must exactly match the lines in "code" once split on \\n.`;

        let sample: ReturnType<typeof parseGeneratedSample> = null;
        for (let attempt = 0; attempt < 2 && !sample; attempt++) {
            const message = await anthropic.messages.create({
                model: 'claude-sonnet-4-6',
                max_tokens: 1400,
                messages: [{ role: 'user', content: prompt }]
            });
            const content = message.content[0];
            sample = parseGeneratedSample(content.type === 'text' ? content.text.trim() : '');
        }
        if (!sample) {
            if (reservedSlot) {
                try {
                    await DailyDuelCount.findOneAndUpdate({ userId, date: dayKey }, { $inc: { diagnosticsCount: -1 } });
                } catch {}
            }
            return NextResponse.json({ error: 'Failed to prepare a sample — please try again' }, { status: 502, headers: corsHeaders });
        }

        const session = await DiagnosticsSession.create({
            userId: user._id,
            problemId: problem._id,
            problemTitle: problem.title,
            difficulty: problem.difficulty,
            language,
            code: sample.code,
            findings: sample.findings,
            status: 'active'
        });

        return NextResponse.json({
            sessionId: session._id,
            problemTitle: problem.title,
            difficulty: problem.difficulty,
            language,
            code: sample.code,
            findingCount: sample.findings.length
        }, { headers: corsHeaders });
    } catch (err: any) {
        if (reservedSlot && dayKey && userId) {
            try {
                await DailyDuelCount.findOneAndUpdate({ userId, date: dayKey }, { $inc: { diagnosticsCount: -1 } });
            } catch {}
        }
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}
