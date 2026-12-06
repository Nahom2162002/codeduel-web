import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import DailyDuelCount from '@/models/DailyDuelCount';
import Duel from '@/models/Duel';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function GET(req: NextRequest) {
    try {
        await connectDB();
        const user = await getUserFromRequest(req);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });

        // Only meaningful for free plan (Pro is unlimited) — used by the
        // Practice landing page's "pick any problem" free-tier notice.
        let practiceSessionsRemainingToday: number | null = null;
        if (user.plan !== 'pro') {
            const dayKey = new Date();
            dayKey.setHours(0, 0, 0, 0);
            const existing = await DailyDuelCount.findOne({ userId: user._id, date: dayKey });
            practiceSessionsRemainingToday = Math.max(0, 2 - (existing?.practiceCount || 0));
        }

        // Last 5 results only, for the duel page's rival "confidence" meter
        // (see lib/rivalryTitles.ts) — a cheap, indexed, limited query (see
        // the userId+completedAt index on Duel) rather than the heavier
        // Pro-gated aggregation /api/user/stats already does.
        const recentDuels = await Duel.find({ userId: user._id })
            .sort({ completedAt: -1 })
            .limit(5)
            .select('result')
            .lean();

        return NextResponse.json({
            username: user.username,
            plan: user.plan,
            rivalName: user.rivalName ?? null,
            recentResults: recentDuels.map(d => d.result),
            stats: {
                wins: user.stats.wins,
                losses: user.stats.losses,
                draws: user.stats.draws,
                totalDuels: user.stats.totalDuels,
                eloRating: user.stats.eloRating
            },
            diagnosticsStats: {
                reviewsLogged: user.diagnosticsStats?.reviewsLogged ?? 0,
                totalGroundTruth: user.diagnosticsStats?.totalGroundTruth ?? 0,
                totalMatched: user.diagnosticsStats?.totalMatched ?? 0,
                totalFalseFlags: user.diagnosticsStats?.totalFalseFlags ?? 0
            },
            practiceSessionsRemainingToday
        }, { headers: corsHeaders });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}