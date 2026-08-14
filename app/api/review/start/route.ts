import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import Problem from '@/models/Problem';
import CodeReviewSession from '@/models/CodeReviewSession';
import DailyDuelCount from '@/models/DailyDuelCount';
import { isValidObjectId } from '@/lib/inputValidator';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

const MAX_CUSTOM_TITLE = 200;
const MAX_CUSTOM_DESCRIPTION = 5000;

export async function OPTIONS() {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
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

        // No external API call here, but each request creates a new DB document —
        // same abuse-guard as review/submit to stop scripted session spam.
        const { allowed, retryAfterSeconds } = await checkRateLimit(`review-start:${user._id}`, 40, 10 * 60 * 1000);
        if (!allowed) return rateLimitResponse(retryAfterSeconds, corsHeaders);

        const { problemId, customTitle, customDescription, language } = await req.json().catch(() => ({}));

        if (typeof language !== 'string' || !language.trim() || language.length > 30) {
            return NextResponse.json({ error: 'Invalid language' }, { status: 400, headers: corsHeaders });
        }

        let problemTitle: string;
        let problemDescription: string;
        let linkedProblemId: string | null = null;

        // Exactly one of "pick an existing problem" / "describe your own" —
        // the latter is what makes this useful for code from outside the
        // platform (a LeetCode session, an interview, a day job), which is
        // the feature's actual headline use case, not a fallback.
        if (problemId !== undefined) {
            if (!isValidObjectId(problemId)) {
                return NextResponse.json({ error: 'Invalid problem ID' }, { status: 400, headers: corsHeaders });
            }
            const problem = await Problem.findById(problemId);
            if (!problem) return NextResponse.json({ error: 'Problem not found' }, { status: 404, headers: corsHeaders });
            problemTitle = problem.title;
            problemDescription = problem.description;
            linkedProblemId = problem._id.toString();
        } else {
            if (typeof customTitle !== 'string' || !customTitle.trim() || customTitle.length > MAX_CUSTOM_TITLE) {
                return NextResponse.json({ error: 'Invalid problem title' }, { status: 400, headers: corsHeaders });
            }
            if (typeof customDescription !== 'string' || !customDescription.trim() || customDescription.length > MAX_CUSTOM_DESCRIPTION) {
                return NextResponse.json({ error: 'Invalid problem description' }, { status: 400, headers: corsHeaders });
            }
            problemTitle = customTitle.trim();
            problemDescription = customDescription.trim();
        }

        // Free users get 1 new Code Review session per day — revision rounds
        // within a session already started (see app/api/review/submit) don't
        // count against this, same shared-pool-free shape as Guided Practice.
        if (user.plan === 'free') {
            dayKey = new Date();
            dayKey.setHours(0, 0, 0, 0);

            try {
                await DailyDuelCount.findOneAndUpdate(
                    { userId: user._id, date: dayKey, reviewCount: { $lt: 1 } },
                    { $inc: { reviewCount: 1 } },
                    { upsert: true, new: true }
                );
                reservedSlot = true;
            } catch (reserveErr: any) {
                if (reserveErr.code === 11000) {
                    return NextResponse.json({
                        error: 'Code Review is limited to 1 new session per day on the free plan.',
                        reviewLimitReached: true
                    }, { status: 403, headers: corsHeaders });
                }
                throw reserveErr;
            }
        }

        const session = await CodeReviewSession.create({
            userId: user._id,
            problemId: linkedProblemId,
            problemTitle,
            problemDescription,
            language: language.trim(),
            rounds: []
        });

        return NextResponse.json({
            sessionId: session._id,
            problemTitle: session.problemTitle,
            problemDescription: session.problemDescription,
            language: session.language
        }, { headers: corsHeaders });
    } catch (err: any) {
        if (reservedSlot && dayKey && userId) {
            try {
                await DailyDuelCount.findOneAndUpdate(
                    { userId, date: dayKey },
                    { $inc: { reviewCount: -1 } }
                );
            } catch {}
        }
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}
