import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import DailyDrillRack from '@/models/DailyDrillRack';
import { DRILL_TYPE_ORDER, drillMeta } from '@/lib/drillTypes';
import { gradeComplexityCall, gradeOffByOne, gradePatternMatch, gradeRecursionTrace, gradeBigOBudget } from '@/lib/drillGrading';
import { isValidLanguage } from '@/lib/inputValidator';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

const MAX_CODE_LENGTH = 20000;

export async function OPTIONS() {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
}

function todayKey() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
}

export async function POST(req: NextRequest) {
    try {
        await connectDB();
        const user = await getUserFromRequest(req);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });

        if (user.plan !== 'pro') {
            return NextResponse.json({ error: 'Pro plan required', requiresPro: true }, { status: 403, headers: corsHeaders });
        }

        const { allowed, retryAfterSeconds } = await checkRateLimit(`drills-submit:${user._id}`, 40, 10 * 60 * 1000);
        if (!allowed) return rateLimitResponse(retryAfterSeconds, corsHeaders);

        const body = await req.json().catch(() => ({}));
        const { type } = body;
        const meta = drillMeta(type);
        if (!meta) return NextResponse.json({ error: 'Invalid drill type' }, { status: 400, headers: corsHeaders });

        const dayKey = todayKey();
        const rack = await DailyDrillRack.findOne({ userId: user._id, date: dayKey });
        if (!rack) return NextResponse.json({ error: 'No rack loaded for today yet' }, { status: 400, headers: corsHeaders });

        const slotIndex = rack.slots.findIndex((s: any) => s.type === type);
        const slot = rack.slots[slotIndex];
        if (!slot || slot.status !== 'ready' || !slot.content || !slot.startedAt) {
            return NextResponse.json({ error: 'This drill has not been started' }, { status: 400, headers: corsHeaders });
        }

        let grade: { correctCount: number; totalCount: number; passed: boolean };
        let analyzer: any;

        if (type === 'big-o-budget') {
            const { language, code } = body;
            if (!isValidLanguage(language)) return NextResponse.json({ error: 'Unsupported language' }, { status: 400, headers: corsHeaders });
            if (typeof code === 'string' && code.length > MAX_CODE_LENGTH) {
                return NextResponse.json({ error: 'Invalid code submission' }, { status: 400, headers: corsHeaders });
            }
            // No code (e.g. the time cap expired before anything was written) —
            // close the slot out as a miss instead of erroring, since there's
            // nothing to actually run.
            if (typeof code !== 'string' || !code.trim()) {
                const totalCount = slot.content.testCases.length + 1;
                grade = { correctCount: 0, totalCount, passed: false };
                analyzer = { testCaseResults: [], stressResult: { passed: false, error: 'No code submitted', time: 0 } };
            } else {
                const result = await gradeBigOBudget(slot.content, language, code);
                grade = result;
                analyzer = { testCaseResults: result.testCaseResults, stressResult: result.stressResult };
            }
        } else {
            const { answers } = body;
            const items = slot.content.items;
            if (type === 'complexity-call') {
                grade = gradeComplexityCall(items, answers);
                analyzer = { items: items.map((it: any, i: number) => ({ code: it.code, correctIndex: it.correctIndex, picked: answers?.[i] })) };
            } else if (type === 'off-by-one') {
                grade = gradeOffByOne(items, answers);
                analyzer = { items: items.map((it: any, i: number) => ({ code: it.code, buggy: it.buggy, explanation: it.explanation, picked: answers?.[i] })) };
            } else if (type === 'pattern-match') {
                grade = gradePatternMatch(items, answers);
                analyzer = { items: items.map((it: any, i: number) => ({ title: it.title, correctCategory: it.correctCategory, picked: answers?.[i] })) };
            } else {
                grade = gradeRecursionTrace(items, answers);
                analyzer = { items: items.map((it: any, i: number) => ({ code: it.code, callDescription: it.callDescription, correctAnswer: it.correctAnswer, picked: answers?.[i] })) };
            }
        }

        // Subtract any accumulated away-time (see app/api/drills/pause and
        // the resume branch in app/api/drills/start) so backing out and
        // coming back later doesn't inflate the recorded time.
        const rawElapsedMs = Date.now() - new Date(slot.startedAt).getTime() - (slot.pausedDurationMs || 0);
        const elapsedSeconds = Math.max(0, Math.round(rawElapsedMs / 1000));
        const result = { correctCount: grade.correctCount, totalCount: grade.totalCount, elapsedSeconds, passed: grade.passed };

        rack.slots[slotIndex].status = 'done';
        rack.slots[slotIndex].result = result;
        rack.slots[slotIndex].pausedAt = null;
        rack.slots[slotIndex].pausedDurationMs = 0;

        const nextIndex = slotIndex + 1;
        let nextSlotMeta: any = null;
        if (nextIndex < DRILL_TYPE_ORDER.length) {
            rack.slots[nextIndex].status = 'ready';
            nextSlotMeta = drillMeta(rack.slots[nextIndex].type);
        }
        await rack.save();

        const rackComplete = nextIndex >= DRILL_TYPE_ORDER.length;
        if (rackComplete) {
            // Streak counts consecutive calendar days on which the full rack
            // (all 5 slots) was completed — alive only if yesterday's rack was
            // also finished, otherwise it restarts at 1 (see displayStreak in
            // app/api/drills/today, which applies the same "today or yesterday"
            // rule for display between completions).
            const stats = user.drillStats || { currentStreak: 0, bestStreak: 0, lastCompletedDate: null };
            const lastMidnight = stats.lastCompletedDate ? new Date(stats.lastCompletedDate) : null;
            if (lastMidnight) lastMidnight.setHours(0, 0, 0, 0);
            const diffDays = lastMidnight ? Math.round((dayKey.getTime() - lastMidnight.getTime()) / 86400000) : null;

            if (diffDays !== 0) {
                stats.currentStreak = diffDays === 1 ? (stats.currentStreak || 0) + 1 : 1;
                stats.bestStreak = Math.max(stats.bestStreak || 0, stats.currentStreak);
                stats.lastCompletedDate = dayKey;
                user.drillStats = stats;
                await user.save();
            }
        }

        return NextResponse.json({
            result,
            analyzer,
            rackComplete,
            nextSlot: nextSlotMeta
        }, { headers: corsHeaders });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}
