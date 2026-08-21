import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import { anthropic } from '@/lib/anthropic';
import Problem from '@/models/Problem';
import FlashcardAttempt from '@/models/FlashcardAttempt';
import DailyFlashcardCount from '@/models/DailyFlashcardCount';
import { isValidObjectId } from '@/lib/inputValidator';
import { isPatternCategory } from '@/lib/flashcardCategories';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function POST(req: NextRequest) {
    let reservedCard = false;
    let dayKey: Date | null = null;
    let userId: string | null = null;

    try {
        await connectDB();
        const user = await getUserFromRequest(req);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });
        userId = user._id.toString();

        // Each answer is a real Claude call — same automation guard as every
        // other Claude/Judge0-consuming route.
        const { allowed, retryAfterSeconds } = await checkRateLimit(`flashcards-answer:${user._id}`, 40, 10 * 60 * 1000);
        if (!allowed) return rateLimitResponse(retryAfterSeconds, corsHeaders);

        const { problemId, selectedCategory } = await req.json().catch(() => ({}));

        if (!isValidObjectId(problemId)) {
            return NextResponse.json({ error: 'Invalid problem ID' }, { status: 400, headers: corsHeaders });
        }
        if (!isPatternCategory(selectedCategory)) {
            return NextResponse.json({ error: 'Invalid category' }, { status: 400, headers: corsHeaders });
        }

        // /api/flashcards/session is what actually reserves a free user's 2
        // rounds/day, but that only limits how many *sessions* get started —
        // this route is what actually spends a Claude call, and nothing
        // previously stopped it from being hit directly, for any valid
        // problem ID, as many times as wanted. This is the real cap: 10
        // cards/day free (2 rounds x 5 cards, matching sessionSizeFor), Pro
        // stays unlimited but still rate-limited above.
        if (user.plan !== 'pro') {
            dayKey = new Date();
            dayKey.setHours(0, 0, 0, 0);

            try {
                await DailyFlashcardCount.findOneAndUpdate(
                    { userId: user._id, date: dayKey, cardsAnswered: { $lt: 10 } },
                    { $inc: { cardsAnswered: 1 } },
                    { upsert: true, new: true }
                );
                reservedCard = true;
            } catch (reserveErr: any) {
                if (reserveErr.code === 11000) {
                    return NextResponse.json({
                        error: 'You\'ve used your free flashcards rounds for today. Upgrade to Pro for unlimited rounds.',
                        flashcardsLimitReached: true
                    }, { status: 403, headers: corsHeaders });
                }
                throw reserveErr;
            }
        }

        const problem = await Problem.findById(problemId);
        if (!problem) return NextResponse.json({ error: 'Problem not found' }, { status: 404, headers: corsHeaders });

        const correct = selectedCategory === problem.category;

        const prompt = correct
            ? `A student correctly identified that "${problem.category}" is the right approach/pattern for this problem:

Title: ${problem.title}
Description: ${problem.description}

In 2-3 sentences, confirm why "${problem.category}" is the right pattern here — what in the problem signals it. Speak directly to the student. No markdown.`
            : `A student is practicing pattern recognition. For this problem:

Title: ${problem.title}
Description: ${problem.description}

The correct approach/pattern is "${problem.category}", but the student picked "${selectedCategory}" instead. In 3-4 sentences, briefly explain why "${selectedCategory}" doesn't fit as well, then explain what in the problem actually signals "${problem.category}". Speak directly to the student, be encouraging. No markdown.`;

        const message = await anthropic.messages.create({
            model: 'claude-sonnet-4-6',
            max_tokens: 350,
            messages: [{ role: 'user', content: prompt }]
        });
        const content = message.content[0];
        const explanation = content.type === 'text' ? content.text.trim() : '';

        await FlashcardAttempt.create({
            userId: user._id,
            problemId: problem._id,
            correctCategory: problem.category,
            selectedCategory,
            correct
        });

        return NextResponse.json({
            correct,
            correctCategory: problem.category,
            explanation
        }, { headers: corsHeaders });
    } catch (err: any) {
        if (reservedCard && dayKey && userId) {
            try {
                await DailyFlashcardCount.findOneAndUpdate(
                    { userId, date: dayKey },
                    { $inc: { cardsAnswered: -1 } }
                );
            } catch {}
        }
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}
