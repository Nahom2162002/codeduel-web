import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import DailyDrillRack from '@/models/DailyDrillRack';
import { DRILL_TYPE_ORDER } from '@/lib/drillTypes';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
}

function todayKey() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
}

// A streak only counts as "alive" if the last completed day was today or
// yesterday — otherwise it's effectively broken even though the stored
// value hasn't been reset yet (that only happens lazily, on next
// completion, in app/api/drills/submit).
function displayStreak(drillStats: any, dayKey: Date) {
    const current = drillStats?.currentStreak || 0;
    const best = drillStats?.bestStreak || 0;
    const last = drillStats?.lastCompletedDate;
    if (!last) return { current: 0, best };

    const lastMidnight = new Date(last);
    lastMidnight.setHours(0, 0, 0, 0);
    const diffDays = Math.round((dayKey.getTime() - lastMidnight.getTime()) / 86400000);
    return { current: diffDays <= 1 ? current : 0, best };
}

export async function GET(req: NextRequest) {
    try {
        await connectDB();
        const user = await getUserFromRequest(req);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });

        if (user.plan !== 'pro') {
            return NextResponse.json({ error: 'Pro plan required', requiresPro: true }, { status: 403, headers: corsHeaders });
        }

        const dayKey = todayKey();
        // Read-only — the rack itself is created by /api/drills/rack the first
        // time the drills page loads, so an absent rack here just means today's
        // slots haven't been touched yet, not an error.
        const rack = await DailyDrillRack.findOne({ userId: user._id, date: dayKey });
        const slots = rack?.slots || [];

        const problems = DRILL_TYPE_ORDER.map(type => ({
            completed: slots.find((s: any) => s.type === type)?.status === 'done'
        }));

        return NextResponse.json({
            problems,
            allCompleted: problems.every(p => p.completed),
            streak: displayStreak(user.drillStats, dayKey)
        }, { headers: corsHeaders });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}
