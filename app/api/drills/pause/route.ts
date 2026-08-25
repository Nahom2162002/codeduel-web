import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import DailyDrillRack from '@/models/DailyDrillRack';
import { drillMeta } from '@/lib/drillTypes';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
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

// Called when the user backs out of an in-progress drill (see backToRack in
// app/drills/page.tsx) — records the moment they left so app/api/drills/start
// can fold the away-time into pausedDurationMs once they come back, instead
// of the elapsed clock (and the cap/auto-submit it drives) running the whole
// time they were gone.
export async function POST(req: NextRequest) {
    try {
        await connectDB();
        const user = await getUserFromRequest(req);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });

        const { type } = await req.json().catch(() => ({}));
        const meta = drillMeta(type);
        if (!meta) return NextResponse.json({ error: 'Invalid drill type' }, { status: 400, headers: corsHeaders });

        const dayKey = todayKey();
        const rack = await DailyDrillRack.findOne({ userId: user._id, date: dayKey });
        if (!rack) return NextResponse.json({ error: 'No rack loaded for today yet' }, { status: 400, headers: corsHeaders });

        const slot = rack.slots.find((s: any) => s.type === type);
        // Only a real, running attempt can be paused — already-submitted,
        // never-started, or already-paused slots are silent no-ops rather
        // than errors, since a stray/duplicate pause call is harmless.
        if (slot && slot.status === 'ready' && slot.startedAt && !slot.pausedAt) {
            slot.pausedAt = new Date();
            await rack.save();
        }

        return NextResponse.json({ ok: true }, { headers: corsHeaders });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}
