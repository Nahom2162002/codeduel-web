import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import User from '@/models/User';
import DiagnosticsSession from '@/models/DiagnosticsSession';
import { isValidObjectId } from '@/lib/inputValidator';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

const SEVERITIES = ['critical', 'warning', 'style'];
const MAX_FINDINGS = 30;
const MAX_TEXT = 500;

function toStats(s: any) {
    const reviewsLogged = s?.reviewsLogged ?? 0;
    const totalGroundTruth = s?.totalGroundTruth ?? 0;
    const totalMatched = s?.totalMatched ?? 0;
    const totalFalseFlags = s?.totalFalseFlags ?? 0;
    return {
        reviewsLogged,
        matchRate: totalGroundTruth > 0 ? Math.round((totalMatched / totalGroundTruth) * 100) : null,
        falseFlagsPer10: reviewsLogged > 0 ? Math.round((totalFalseFlags / reviewsLogged) * 10 * 10) / 10 : null
    };
}

export async function OPTIONS() {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function POST(req: NextRequest) {
    try {
        await connectDB();
        const user = await getUserFromRequest(req);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });

        // No plan gate here — a session could only exist if generating it was
        // allowed (Pro, or within the free plan's 1/day allowance in
        // app/api/diagnostics/start), and grading your own findings against
        // it is free either way.
        const { allowed, retryAfterSeconds } = await checkRateLimit(`diagnostics-submit:${user._id}`, 40, 10 * 60 * 1000);
        if (!allowed) return rateLimitResponse(retryAfterSeconds, corsHeaders);

        const { sessionId, findings: rawFindings } = await req.json().catch(() => ({}));
        if (!isValidObjectId(sessionId)) {
            return NextResponse.json({ error: 'Invalid session ID' }, { status: 400, headers: corsHeaders });
        }
        if (!Array.isArray(rawFindings) || rawFindings.length > MAX_FINDINGS) {
            return NextResponse.json({ error: 'Invalid findings' }, { status: 400, headers: corsHeaders });
        }

        const session = await DiagnosticsSession.findOne({ _id: sessionId, userId: user._id });
        if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404, headers: corsHeaders });

        // Re-submitting an already-graded session just replays the stored
        // result instead of erroring — a safety net for a duplicate request
        // (e.g. a network retry) rather than double-counting stats.
        if (session.status === 'submitted') {
            const freshUser = await User.findById(user._id).select('diagnosticsStats');
            return NextResponse.json({
                analyzerFindings: session.findings,
                matchedCount: session.matchedCount,
                totalGroundTruth: session.findings.length,
                falseFlagCount: session.falseFlagCount,
                userFindings: session.userFindings,
                stats: toStats(freshUser?.diagnosticsStats)
            }, { headers: corsHeaders });
        }

        // The sample's defect count is shown to the operator up front (as a
        // count of sealed findings, never which lines) — grading only makes
        // sense against exactly that many guesses, not a partial sweep or a
        // guess-everything spray.
        if (rawFindings.length !== session.findings.length) {
            return NextResponse.json({
                error: `Flag exactly ${session.findings.length} line${session.findings.length === 1 ? '' : 's'} before submitting — you have ${rawFindings.length}.`
            }, { status: 400, headers: corsHeaders });
        }

        const lineCount = session.code.split('\n').length;
        const userFindings: { line: number; severity: string; text: string }[] = [];
        const seenLines = new Set<number>();
        for (const f of rawFindings) {
            const line = Math.round(Number(f?.line));
            const severity = typeof f?.severity === 'string' ? f.severity.toLowerCase() : '';
            const text = typeof f?.text === 'string' ? f.text.trim().slice(0, MAX_TEXT) : '';
            if (!Number.isFinite(line) || line < 1 || line > lineCount || !SEVERITIES.includes(severity) || !text) {
                return NextResponse.json({ error: 'Invalid finding' }, { status: 400, headers: corsHeaders });
            }
            if (seenLines.has(line)) {
                return NextResponse.json({ error: 'Each line can only be flagged once' }, { status: 400, headers: corsHeaders });
            }
            seenLines.add(line);
            userFindings.push({ line, severity, text });
        }

        let matchedCount = 0;
        const groundTruthMatched = session.findings.map((gt: any) => {
            const hit = userFindings.some(f => f.line >= gt.lineStart && f.line <= gt.lineEnd);
            if (hit) matchedCount++;
            return hit;
        });

        let falseFlagCount = 0;
        const gradedUserFindings = userFindings.map(f => {
            const matched = session.findings.some((gt: any) => f.line >= gt.lineStart && f.line <= gt.lineEnd);
            if (!matched) falseFlagCount++;
            return { ...f, matched };
        });

        session.userFindings = gradedUserFindings;
        session.matchedCount = matchedCount;
        session.falseFlagCount = falseFlagCount;
        session.status = 'submitted';
        session.submittedAt = new Date();
        await session.save();

        const updatedUser = await User.findByIdAndUpdate(user._id, {
            $inc: {
                'diagnosticsStats.reviewsLogged': 1,
                'diagnosticsStats.totalGroundTruth': session.findings.length,
                'diagnosticsStats.totalMatched': matchedCount,
                'diagnosticsStats.totalUserFindings': userFindings.length,
                'diagnosticsStats.totalFalseFlags': falseFlagCount
            }
        }, { new: true }).select('diagnosticsStats');

        return NextResponse.json({
            analyzerFindings: session.findings.map((gt: any, i: number) => ({ ...gt.toObject(), matched: groundTruthMatched[i] })),
            matchedCount,
            totalGroundTruth: session.findings.length,
            falseFlagCount,
            userFindings: gradedUserFindings,
            stats: toStats(updatedUser?.diagnosticsStats)
        }, { headers: corsHeaders });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}
