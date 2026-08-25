import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import { anthropic } from '@/lib/anthropic';
import Problem from '@/models/Problem';
import LiveSolveSession from '@/models/LiveSolveSession';
import { buildSolutionPrompt } from '@/lib/claudeSolutionPrompt';
import { isValidObjectId, isValidLanguage } from '@/lib/inputValidator';
import { AI_PACE_TIME_MULTIPLIER, DEFAULT_AI_PACE, isAiPace } from '@/lib/aiPaceHandicap';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
}

// Starts Claude solving the problem the instant the user's duel timer starts,
// so both sides race from the same moment. The client only ever receives how
// many characters landed in each chunk — never the text itself — so the "Claude
// is typing" pane can mirror the real pace live without leaking the solution
// over the network before the user submits their own.
export async function POST(req: NextRequest) {
    try {
        await connectDB();
        const user = await getUserFromRequest(req);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });

        // One full Claude streaming completion per call, and unlike a real
        // submission this isn't gated by DailyDuelCount at all — this is the
        // only thing standing between this route and unmetered Claude usage.
        const { allowed, retryAfterSeconds } = await checkRateLimit(`duel-live-solve:${user._id}`, 20, 10 * 60 * 1000);
        if (!allowed) return rateLimitResponse(retryAfterSeconds, corsHeaders);

        const { problemId, language, pace: rawPace, solveToken: rawSolveToken } = await req.json().catch(() => ({}));
        if (!problemId || !language) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400, headers: corsHeaders });
        }
        const solveToken = typeof rawSolveToken === 'string' && rawSolveToken.length > 0 && rawSolveToken.length <= 100
            ? rawSolveToken
            : null;
        const pace = isAiPace(rawPace) ? rawPace : DEFAULT_AI_PACE;
        if (!isValidObjectId(problemId)) {
            return NextResponse.json({ error: 'Invalid problem ID' }, { status: 400, headers: corsHeaders });
        }
        if (!isValidLanguage(language)) {
            return NextResponse.json({ error: 'Unsupported language' }, { status: 400, headers: corsHeaders });
        }

        const problem = await Problem.findById(problemId);
        if (!problem) return NextResponse.json({ error: 'Problem not found' }, { status: 404, headers: corsHeaders });

        if (problem.isPremium && user.plan !== 'pro') {
            return NextResponse.json({ error: 'Pro plan required' }, { status: 403, headers: corsHeaders });
        }

        const prompt = buildSolutionPrompt(problem, language);
        const startTime = Date.now();
        const claudeStream = anthropic.messages.stream({
            model: 'claude-sonnet-4-6',
            max_tokens: 1024,
            messages: [{ role: 'user', content: prompt }]
        });

        const paceMultiplier = AI_PACE_TIME_MULTIPLIER[pace];

        const encoder = new TextEncoder();
        const body = new ReadableStream({
            async start(controller) {
                let fullText = '';
                // Chunks Claude has actually produced, each tagged with when it
                // really arrived (unthrottled) — separate from when it gets
                // forwarded to the client below.
                const events: { length: number; realElapsedMs: number }[] = [];
                let producerDone = false;
                let producerError: unknown = null;

                // Drains the real Anthropic stream as fast as it arrives. This
                // has to run with no artificial delay of its own: the SDK's
                // async iterator buffers ahead of whatever consumes it, so a
                // delay injected *here* only ever throttles the first chunk —
                // by the second or third, everything's already sitting in the
                // buffer and the observed gap between them collapses to ~0.
                // That's what was actually happening before this rewrite.
                const producer = (async () => {
                    try {
                        for await (const event of claudeStream) {
                            if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
                                fullText += event.delta.text;
                                events.push({ length: event.delta.text.length, realElapsedMs: Date.now() - startTime });
                            }
                        }
                    } catch (err) {
                        producerError = err;
                    } finally {
                        producerDone = true;
                    }
                })();

                // Forwards each chunk once real-elapsed-time-so-far reaches its
                // recorded arrival time scaled by the pace multiplier — an
                // absolute schedule measured from stream start, not from the
                // last chunk sent, so it can't be fooled by its own lag the
                // way the gap-based approach was.
                let nextIndex = 0;
                const consumer = (async () => {
                    while (!producerDone || nextIndex < events.length) {
                        if (nextIndex >= events.length) {
                            await sleep(50);
                            continue;
                        }
                        const targetMs = events[nextIndex].realElapsedMs * paceMultiplier;
                        const wait = targetMs - (Date.now() - startTime);
                        if (wait > 0) {
                            await sleep(Math.min(wait, 100));
                            continue;
                        }
                        controller.enqueue(encoder.encode(`${events[nextIndex].length}\n`));
                        nextIndex++;
                    }
                })();

                try {
                    await Promise.all([producer, consumer]);
                    if (producerError) throw producerError;

                    if (fullText.trim()) {
                        await LiveSolveSession.create({
                            userId: user._id,
                            problemId: problem._id,
                            language,
                            aiCode: fullText.trim(),
                            aiTime: (Date.now() - startTime) / 1000,
                            pace,
                            solveToken
                        });
                    }
                } catch {
                    // Submission falls back to generating Claude's solution fresh
                    // if no session was saved — nothing to clean up here.
                } finally {
                    controller.close();
                }
            }
        });

        return new Response(body, {
            headers: {
                ...corsHeaders,
                'Content-Type': 'text/plain; charset=utf-8',
                'Cache-Control': 'no-cache'
            }
        });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}
