import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import { anthropic } from '@/lib/anthropic';
import Problem from '@/models/Problem';
import PracticeAttempt from '@/models/PracticeAttempt';
import PracticeSession from '@/models/PracticeSession';
import DailyDuelCount from '@/models/DailyDuelCount';
import { buildSolutionPrompt } from '@/lib/claudeSolutionPrompt';
import { isValidObjectId, isValidLanguage } from '@/lib/inputValidator';
import { executeCode, wrapWithIO } from '@/lib/codeExecution';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { redactHiddenTestCases } from '@/lib/redactHiddenTestCases';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

const MAX_ATTEMPTS = 3;
const MAX_CODE_LENGTH = 20000;

export async function OPTIONS() {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
}

// Practice mode reuses the exact same Judge0 execution pipeline as real duels
// (see lib/codeExecution.ts) — Claude tutors live in chat instead of racing,
// scoring purely on correctness, but it never touches ELO. Each call here is
// one attempt: the solution + score are
// only generated (and only cost a Claude call) once the attempt is terminal —
// the user passed, they've used all 3 attempts, or they explicitly asked to
// see the solution early via forceReveal.
export async function POST(req: NextRequest) {
    let reservedSlot = false;
    let dayKey: Date | null = null;
    let userId: string | null = null;

    try {
        await connectDB();
        const user = await getUserFromRequest(req);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });
        userId = user._id.toString();

        // Each submission is a real Judge0 run, and a terminal one adds two
        // Claude calls (solution + explanation) — same abuse-guard as
        // sandbox/step.
        const { allowed, retryAfterSeconds } = await checkRateLimit(`practice-submit:${user._id}`, 40, 10 * 60 * 1000);
        if (!allowed) return rateLimitResponse(retryAfterSeconds, corsHeaders);

        const { problemId, language, userCode, attemptNumber, forceReveal } = await req.json().catch(() => ({}));

        if (!isValidObjectId(problemId)) {
            return NextResponse.json({ error: 'Invalid problem ID' }, { status: 400, headers: corsHeaders });
        }
        if (!isValidLanguage(language)) {
            return NextResponse.json({ error: 'Unsupported language' }, { status: 400, headers: corsHeaders });
        }
        if (typeof userCode !== 'string' || !userCode.trim() || userCode.length > MAX_CODE_LENGTH) {
            return NextResponse.json({ error: 'Invalid submission' }, { status: 400, headers: corsHeaders });
        }
        if (!Number.isInteger(attemptNumber) || attemptNumber < 1 || attemptNumber > MAX_ATTEMPTS) {
            return NextResponse.json({ error: 'Invalid attempt number' }, { status: 400, headers: corsHeaders });
        }

        const problem = await Problem.findById(problemId);
        if (!problem) return NextResponse.json({ error: 'Problem not found' }, { status: 404, headers: corsHeaders });

        if (problem.isPremium && user.plan !== 'pro') {
            return NextResponse.json({ error: 'Pro plan required', requiresPro: true }, { status: 403, headers: corsHeaders });
        }

        // Free users get 3 duels/day and, separately, 2 Guided Practice
        // sessions/day — the two no longer share a pool. Reserved once, on
        // the first attempt of a session, not on every retry within it.
        if (user.plan === 'free' && attemptNumber === 1) {
            dayKey = new Date();
            dayKey.setHours(0, 0, 0, 0);

            try {
                await DailyDuelCount.findOneAndUpdate(
                    { userId: user._id, date: dayKey, practiceCount: { $lt: 2 } },
                    { $inc: { practiceCount: 1 } },
                    { upsert: true, new: true }
                );
                reservedSlot = true;
            } catch (reserveErr: any) {
                if (reserveErr.code === 11000) {
                    return NextResponse.json({
                        error: 'Guided Practice is limited to 2 sessions per day on the free plan.',
                        practiceLimitReached: true
                    }, { status: 403, headers: corsHeaders });
                }
                throw reserveErr;
            }
        }

        const wrappedUserCode = userCode.includes('stdin') || userCode.includes('sys.stdin')
            ? userCode
            : wrapWithIO(userCode, language, problem);

        const userResults = await executeCode(wrappedUserCode, language, problem.testCases);
        const testsPassed = userResults.filter(r => r.passed).length;
        const totalTests = problem.testCases.length;
        const passed = testsPassed === totalTests;

        const testCaseResults = redactHiddenTestCases(problem.testCases.map((tc: any, i: number) => ({
            input: tc.input,
            expectedOutput: tc.expectedOutput,
            output: userResults[i].output,
            error: userResults[i].error,
            passed: userResults[i].passed,
            isHidden: !!tc.isHidden,
            consoleOutput: userResults[i].consoleOutput
        })));

        // Terminal: the user solved it, burned through all 3 attempts, or
        // asked to see the solution early. Anything else is just a test run —
        // no solution, no score, no Claude call, no PracticeAttempt row, so a
        // failed early attempt doesn't quietly cost anything extra.
        const reveal = passed || attemptNumber >= MAX_ATTEMPTS || forceReveal === true;

        if (!reveal) {
            return NextResponse.json({
                testsPassed, totalTests, passed, testCaseResults,
                attemptNumber, solutionRevealed: false
            }, { headers: corsHeaders });
        }

        const totalScore = Math.round((testsPassed / totalTests) * 100);

        const solutionPrompt = buildSolutionPrompt(problem, language);
        const solutionMessage = await anthropic.messages.create({
            model: 'claude-sonnet-4-6',
            max_tokens: 1024,
            messages: [{ role: 'user', content: solutionPrompt }]
        });
        const solutionContent = solutionMessage.content[0];
        const rawSolutionCode = solutionContent.type === 'text' ? solutionContent.text.trim() : '';

        const explanationMessage = await anthropic.messages.create({
            model: 'claude-sonnet-4-6',
            max_tokens: 512,
            messages: [{
                role: 'user',
                content: `A student just went through "${problem.title}" in ${language} in Guided Practice tutoring mode, across ${attemptNumber} attempt${attemptNumber === 1 ? '' : 's'}, and got ${testsPassed}/${totalTests} test cases passing. Here is the reference solution:

\`\`\`${language}
${rawSolutionCode}
\`\`\`

Explain the approach and the key insight, in 3-5 sentences, directly to the student. Be educational and encouraging. No markdown headers.`
            }]
        });
        const explanationContent = explanationMessage.content[0];
        const solutionExplanation = explanationContent.type === 'text' ? explanationContent.text.trim() : '';

        await PracticeAttempt.create({
            userId: user._id,
            problemId: problem._id,
            language,
            userCode,
            attempts: attemptNumber,
            testsPassed,
            totalTests,
            passed,
            totalScore,
            solutionCode: rawSolutionCode,
            solutionExplanation
        });

        // The practice for this problem is over — the tutor thread only
        // persists across visits so an in-progress, unsolved attempt keeps
        // context; once it's terminal, a future re-visit to this problem
        // should start the tutor fresh rather than resuming an old, stale
        // conversation (possibly from weeks ago).
        await PracticeSession.updateOne({ userId: user._id, problemId: problem._id }, { $set: { chatLog: [] } });

        return NextResponse.json({
            testsPassed,
            totalTests,
            passed,
            testCaseResults,
            attemptNumber,
            solutionRevealed: true,
            totalScore,
            solutionCode: rawSolutionCode,
            solutionExplanation
        }, { headers: corsHeaders });
    } catch (err: any) {
        if (reservedSlot && dayKey && userId) {
            try {
                await DailyDuelCount.findOneAndUpdate(
                    { userId, date: dayKey },
                    { $inc: { practiceCount: -1 } }
                );
            } catch {}
        }
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}
