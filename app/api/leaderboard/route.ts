import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import User from '@/models/User';
import Duel from '@/models/Duel';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

const LIMIT = 100;

export async function OPTIONS() {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
}

async function allTimeLeaderboard() {
    const topUsers = await User.find({ 'stats.totalDuels': { $gte: 1 } })
        .sort({ 'stats.eloRating': -1, 'stats.totalDuels': -1 })
        .limit(LIMIT)
        .select('username plan stats.wins stats.losses stats.draws stats.totalDuels stats.eloRating');

    const leaderboard = topUsers.map((u: any, i: number) => ({
        rank: i + 1,
        username: u.username,
        plan: u.plan,
        eloRating: u.stats.eloRating,
        wins: u.stats.wins,
        losses: u.stats.losses,
        draws: u.stats.draws,
        totalDuels: u.stats.totalDuels
    }));

    const totalRanked = await User.countDocuments({ 'stats.totalDuels': { $gte: 1 } });
    return { leaderboard, totalRanked };
}

// Ranked by net ELO change over the last 7 days, not raw rating — a "this
// week" board that just re-sorted by absolute ELO would look identical to
// all-time for anyone with a long history. Only counts duels actually
// played in the window, so a player who hasn't duelled this week doesn't
// appear at all (there's nothing to rank them on).
async function weeklyLeaderboard() {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const agg = await Duel.aggregate([
        { $match: { completedAt: { $gte: sevenDaysAgo } } },
        {
            $group: {
                _id: '$userId',
                eloChange: { $sum: '$eloChange' },
                wins: { $sum: { $cond: [{ $eq: ['$result', 'win'] }, 1, 0] } },
                losses: { $sum: { $cond: [{ $eq: ['$result', 'loss'] }, 1, 0] } },
                draws: { $sum: { $cond: [{ $eq: ['$result', 'draw'] }, 1, 0] } },
                totalDuels: { $sum: 1 }
            }
        },
        { $sort: { eloChange: -1, totalDuels: -1 } },
        { $limit: LIMIT },
        {
            $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' }
        },
        { $unwind: '$user' },
        {
            $project: {
                userId: '$_id', eloChange: 1, wins: 1, losses: 1, draws: 1, totalDuels: 1,
                username: '$user.username', plan: '$user.plan', eloRating: '$user.stats.eloRating'
            }
        }
    ]);

    const leaderboard = agg.map((u: any, i: number) => ({
        rank: i + 1,
        username: u.username,
        plan: u.plan,
        eloRating: u.eloRating,
        eloChange: u.eloChange,
        wins: u.wins,
        losses: u.losses,
        draws: u.draws,
        totalDuels: u.totalDuels
    }));

    const totalRankedAgg = await Duel.aggregate([
        { $match: { completedAt: { $gte: sevenDaysAgo } } },
        { $group: { _id: '$userId' } },
        { $count: 'total' }
    ]);
    const totalRanked = totalRankedAgg[0]?.total ?? 0;
    return { leaderboard, totalRanked };
}

// Public — no auth required to view. Only ranks users who've actually played,
// so the board isn't padded with default-1000-ELO accounts that never duelled.
export async function GET(req: NextRequest) {
    try {
        await connectDB();

        const { searchParams } = new URL(req.url);
        const isWeekly = searchParams.get('window') === 'week';

        const { leaderboard, totalRanked } = isWeekly ? await weeklyLeaderboard() : await allTimeLeaderboard();

        // If the caller happens to be authenticated, surface their own rank even
        // if they fall outside the public top 100 — this endpoint stays public
        // either way, auth just personalizes the response.
        let you: { rank: number; username: string; eloRating: number; totalDuels: number } | null = null;
        const user = await getUserFromRequest(req);
        if (user) {
            if (isWeekly) {
                const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
                const mine = await Duel.aggregate([
                    { $match: { userId: user._id, completedAt: { $gte: sevenDaysAgo } } },
                    { $group: { _id: '$userId', eloChange: { $sum: '$eloChange' }, totalDuels: { $sum: 1 } } }
                ]);
                if (mine[0]) {
                    const higherRanked = await Duel.aggregate([
                        { $match: { completedAt: { $gte: sevenDaysAgo } } },
                        { $group: { _id: '$userId', eloChange: { $sum: '$eloChange' } } },
                        { $match: { eloChange: { $gt: mine[0].eloChange } } },
                        { $count: 'total' }
                    ]);
                    you = {
                        rank: (higherRanked[0]?.total ?? 0) + 1,
                        username: user.username,
                        eloRating: user.stats.eloRating,
                        totalDuels: mine[0].totalDuels
                    };
                }
            } else if (user.stats.totalDuels >= 1) {
                const higherRanked = await User.countDocuments({
                    'stats.totalDuels': { $gte: 1 },
                    'stats.eloRating': { $gt: user.stats.eloRating }
                });
                you = {
                    rank: higherRanked + 1,
                    username: user.username,
                    eloRating: user.stats.eloRating,
                    totalDuels: user.stats.totalDuels
                };
            }
        }

        return NextResponse.json({ leaderboard, totalRanked, you, window: isWeekly ? 'week' : 'all' }, { headers: corsHeaders });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}
