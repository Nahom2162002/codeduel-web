import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import { anthropic } from '@/lib/anthropic';
import Problem from '@/models/Problem';
import PracticeSession from '@/models/PracticeSession';
import DailyDuelCount from '@/models/DailyDuelCount';
import { isValidObjectId, isValidLanguage } from '@/lib/inputValidator';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

const MAX_MESSAGE_LENGTH = 1000;
const MAX_CODE_LENGTH = 20000;
const MAX_LOG_LENGTH = 40;

export async function OPTIONS() {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
}

// GET — load the existing chat thread for a problem (if any), so reopening
// an in-progress practice session restores the conversation.
export async function GET(req: NextRequest) {
    try {
        await connectDB();
        const user = await getUserFromRequest(req);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });

        const problemId = req.nextUrl.searchParams.get('problemId');
        if (!isValidObjectId(problemId)) {
            return NextResponse.json({ error: 'Invalid problem ID' }, { status: 400, headers: corsHeaders });
        }

        const session = await PracticeSession.findOne({ userId: user._id, problemId });
        return NextResponse.json({ chatLog: session?.chatLog || [] }, { headers: corsHeaders });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}

export async function POST(req: NextRequest) {
    try {
        await connectDB();
        const user = await getUserFromRequest(req);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });

        const { allowed, retryAfterSeconds } = await checkRateLimit(`practice-chat:${user._id}`, 40, 10 * 60 * 1000);
        if (!allowed) return rateLimitResponse(retryAfterSeconds, corsHeaders);

        const { problemId, language, message, code } = await req.json().catch(() => ({}));

        if (!isValidObjectId(problemId)) {
            return NextResponse.json({ error: 'Invalid problem ID' }, { status: 400, headers: corsHeaders });
        }
        if (!isValidLanguage(language)) {
            return NextResponse.json({ error: 'Unsupported language' }, { status: 400, headers: corsHeaders });
        }
        if (typeof message !== 'string' || !message.trim() || message.length > MAX_MESSAGE_LENGTH) {
            return NextResponse.json({ error: 'Invalid message' }, { status: 400, headers: corsHeaders });
        }
        if (typeof code !== 'string' || code.length > MAX_CODE_LENGTH) {
            return NextResponse.json({ error: 'Invalid code' }, { status: 400, headers: corsHeaders });
        }

        const problem = await Problem.findById(problemId);
        if (!problem) return NextResponse.json({ error: 'Problem not found' }, { status: 404, headers: corsHeaders });

        if (problem.isPremium && user.plan !== 'pro') {
            return NextResponse.json({ error: 'Pro plan required', requiresPro: true }, { status: 403, headers: corsHeaders });
        }

        // Read-only check mirroring /api/practice/hint — doesn't reserve a slot
        // itself (that happens at submit), just blocks chatting once the
        // free-tier daily allowance is already spent.
        if (user.plan === 'free') {
            const dayKey = new Date();
            dayKey.setHours(0, 0, 0, 0);
            const existing = await DailyDuelCount.findOne({ userId: user._id, date: dayKey });
            if (existing && existing.practiceCount >= 1) {
                return NextResponse.json({ error: 'Guided Practice is limited to 1 session per day on the free plan.', practiceLimitReached: true }, { status: 403, headers: corsHeaders });
            }
            if (existing && existing.count >= 3) {
                return NextResponse.json({ error: 'Free tier limit reached. Upgrade to Pro for unlimited duels.', limitReached: true }, { status: 403, headers: corsHeaders });
            }
        }

        let session = await PracticeSession.findOne({ userId: user._id, problemId });
        if (!session) session = new PracticeSession({ userId: user._id, problemId, language, chatLog: [] });

        const history = session.chatLog.slice(-12).map((m: any) => `${m.role === 'user' ? 'STUDENT' : 'TUTOR'}: ${m.text}`).join('\n');

        const prompt = `You are a Socratic coding tutor helping a student work through this problem live. Never give the full solution or write substantial code for them — ask guiding questions, point at the relevant idea, or confirm/correct their reasoning, the way a good TA would in office hours. Keep it to 1-3 short sentences.

Problem: ${problem.title}
${problem.description}

${history ? `Conversation so far:\n${history}\n` : ''}
The student's current code (${language}):
\`\`\`${language}
${code || '(empty — nothing written yet)'}
\`\`\`

STUDENT: ${message.trim()}

Respond as TUTOR, speaking directly to the student. No markdown, no code blocks unless truly necessary for a single short line of syntax.`;

        const aiMessage = await anthropic.messages.create({
            model: 'claude-sonnet-4-6',
            max_tokens: 250,
            messages: [{ role: 'user', content: prompt }]
        });
        const content = aiMessage.content[0];
        const reply = content.type === 'text' ? content.text.trim() : "I couldn't come up with a response — try rephrasing?";

        session.language = language;
        session.chatLog.push({ role: 'user', text: message.trim(), at: new Date() });
        session.chatLog.push({ role: 'tutor', text: reply, at: new Date() });
        if (session.chatLog.length > MAX_LOG_LENGTH) session.chatLog = session.chatLog.slice(-MAX_LOG_LENGTH);
        session.updatedAt = new Date();
        await session.save();

        return NextResponse.json({ reply, chatLog: session.chatLog }, { headers: corsHeaders });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}
