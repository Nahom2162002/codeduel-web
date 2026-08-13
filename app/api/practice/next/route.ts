import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import Problem from '@/models/Problem';
import PracticeAttempt from '@/models/PracticeAttempt';
import Duel from '@/models/Duel';
import { getCategoryPerformance } from '@/lib/weakCategories';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

const DIFFICULTY_RANK: Record<string, number> = { easy: 0, medium: 1, hard: 2 };
const QUEUE_SIZE = 6;

export async function OPTIONS() {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
}

function categoryLabel(cat: string) {
    return cat.charAt(0).toUpperCase() + cat.slice(1).replace(/-/g, ' ');
}

function daysAgo(date: Date) {
    return Math.max(0, Math.round((Date.now() - new Date(date).getTime()) / 86400000));
}

export async function GET(req: NextRequest) {
    try {
        await connectDB();
        const user = await getUserFromRequest(req);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });

        // Practice mode is built entirely on top of the weak-category detection
        // that already gates Pro on the stats dashboard — keeping that boundary
        // consistent rather than giving free users a Pro-only signal for free.
        if (user.plan !== 'pro') {
            return NextResponse.json({ error: 'Pro plan required', requiresPro: true }, { status: 403, headers: corsHeaders });
        }

        const { weakCategories } = await getCategoryPerformance(user._id);

        if (weakCategories.length === 0) {
            return NextResponse.json({
                noWeakCategories: true,
                message: 'Play a few more duels — once a pattern shows up in your results, we\'ll build you a practice queue from it.'
            }, { headers: corsHeaders });
        }

        const candidates = await Problem.find({ category: { $in: weakCategories } });
        const candidateIds = candidates.map(p => p._id.toString());

        const passedAttempts = await PracticeAttempt.find({ userId: user._id, problemId: { $in: candidateIds }, passed: true })
            .sort({ completedAt: -1 });
        const passedByProblem = new Map<string, Date>();
        for (const a of passedAttempts) {
            const id = a.problemId.toString();
            if (!passedByProblem.has(id)) passedByProblem.set(id, a.completedAt); // most recent first due to sort
        }

        const unpassedAttempts = await PracticeAttempt.find({ userId: user._id, problemId: { $in: candidateIds }, passed: false })
            .sort({ completedAt: -1 });
        const lastUnpassedByProblem = new Map<string, any>();
        for (const a of unpassedAttempts) {
            const id = a.problemId.toString();
            if (!lastUnpassedByProblem.has(id)) lastUnpassedByProblem.set(id, a);
        }

        const duels = await Duel.find({ userId: user._id, problemId: { $in: candidateIds } });
        const duelsByProblem = new Map<string, any[]>();
        for (const d of duels) {
            const id = d.problemId.toString();
            if (!duelsByProblem.has(id)) duelsByProblem.set(id, []);
            duelsByProblem.get(id)!.push(d);
        }

        const unpassed = candidates
            .filter(p => !passedByProblem.has(p._id.toString()))
            .sort((a, b) => {
                const diff = DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty];
                if (diff !== 0) return diff;
                return a.title.localeCompare(b.title);
            });

        const buildEntry = (p: any, reason: string, tag: 'critical' | 'drifting' | 'refresh') => ({
            _id: p._id, title: p.title, difficulty: p.difficulty, category: p.category, reason, tag
        });

        const primary = unpassed.slice(0, QUEUE_SIZE).map(p => {
            const id = p._id.toString();
            const problemDuels = duelsByProblem.get(id) || [];
            const losses = problemDuels.filter(d => d.result === 'loss').length;
            const lastUnpassed = lastUnpassedByProblem.get(id);

            if (problemDuels.length > 0 && losses > 0) {
                return buildEntry(p, `Lost ${losses} of ${problemDuels.length} duel${problemDuels.length === 1 ? '' : 's'} · ${categoryLabel(p.category)} subsystem degraded`, 'critical');
            }
            if (problemDuels.length > 0) {
                const avgUser = problemDuels.reduce((s, d) => s + d.userTime, 0) / problemDuels.length;
                const avgAi = problemDuels.reduce((s, d) => s + d.aiTime, 0) / problemDuels.length;
                if (avgAi > 0 && avgUser / avgAi > 1.5) {
                    return buildEntry(p, `Slow solve · ${(avgUser / avgAi).toFixed(1)}× opponent time`, 'drifting');
                }
            }
            if (lastUnpassed) {
                return buildEntry(p, `Passed ${lastUnpassed.testsPassed}/${lastUnpassed.totalTests} tests last attempt`, 'drifting');
            }
            if (problemDuels.length === 0) {
                return buildEntry(p, `Never attempted · ${categoryLabel(p.category)} flagged`, 'critical');
            }
            return buildEntry(p, `${categoryLabel(p.category)} flagged for review`, 'drifting');
        });

        // Backfill with previously-cleared weak-category problems, stalest
        // first, when the unpassed queue alone doesn't fill 6 slots.
        let refreshers: ReturnType<typeof buildEntry>[] = [];
        if (primary.length < QUEUE_SIZE) {
            const passedIds = [...passedByProblem.keys()].sort((a, b) => passedByProblem.get(a)!.getTime() - passedByProblem.get(b)!.getTime());
            const byId = new Map(candidates.map(p => [p._id.toString(), p]));
            refreshers = passedIds
                .slice(0, QUEUE_SIZE - primary.length)
                .map(id => byId.get(id))
                .filter(Boolean)
                .map((p: any) => buildEntry(p, `Refresher · last seen ${daysAgo(passedByProblem.get(p._id.toString())!)}d ago`, 'refresh'));
        }

        const queue = [...primary, ...refreshers];

        if (queue.length === 0) {
            return NextResponse.json({
                queueComplete: true,
                weakCategories,
                message: 'You\'ve cleared every problem in your weak categories. Keep dueling and we\'ll refresh this list.'
            }, { headers: corsHeaders });
        }

        return NextResponse.json({
            weakCategories,
            remaining: unpassed.length,
            queue
        }, { headers: corsHeaders });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}
