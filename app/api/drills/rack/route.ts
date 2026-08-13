import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import DailyDrillRack from '@/models/DailyDrillRack';
import { DRILL_TYPES, DRILL_TYPE_ORDER } from '@/lib/drillTypes';
import { toClientContent } from '@/lib/drillClientView';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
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

export async function GET(req: NextRequest) {
    try {
        await connectDB();
        const user = await getUserFromRequest(req);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });

        if (user.plan !== 'pro') {
            return NextResponse.json({ error: 'Pro plan required', requiresPro: true }, { status: 403, headers: corsHeaders });
        }

        const dayKey = todayKey();
        const freshSlots = DRILL_TYPE_ORDER.map((type, i) => ({ type, status: i === 0 ? 'ready' : 'locked', content: null, startedAt: null, result: null }));

        let rack;
        try {
            rack = await DailyDrillRack.findOneAndUpdate(
                { userId: user._id, date: dayKey },
                { $setOnInsert: { slots: freshSlots } },
                { upsert: true, new: true }
            );
        } catch (err: any) {
            if (err.code === 11000) {
                rack = await DailyDrillRack.findOne({ userId: user._id, date: dayKey });
            } else {
                throw err;
            }
        }

        const slots = DRILL_TYPES.map(meta => {
            const slot = rack.slots.find((s: any) => s.type === meta.type);
            const status = slot?.status || 'locked';
            return {
                type: meta.type,
                title: meta.title,
                desc: meta.desc,
                timeLimitSeconds: meta.timeLimitSeconds,
                subsystem: meta.subsystem,
                itemCount: meta.itemCount,
                status,
                started: !!slot?.startedAt,
                content: status === 'ready' && slot?.content ? toClientContent(meta.type, slot.content) : null,
                result: slot?.result || null
            };
        });

        const resetAt = new Date(dayKey.getTime() + 24 * 60 * 60 * 1000);

        return NextResponse.json({ slots, resetAt }, { headers: corsHeaders });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}
