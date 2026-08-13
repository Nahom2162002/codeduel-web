import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import DailyDuelCount from '@/models/DailyDuelCount';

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
            practiceSessionsRemainingToday = Math.max(0, 1 - (existing?.practiceCount || 0));
        }

        return NextResponse.json({
            username: user.username,
            plan: user.plan,
            hasHadTrial: user.hasHadTrial ?? false,
            isTrialing: user.isTrialing ?? false,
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