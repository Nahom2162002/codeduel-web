import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import DailyDrillRack from '@/models/DailyDrillRack';
import { DRILL_TYPE_ORDER, drillMeta } from '@/lib/drillTypes';
import { toClientContent } from '@/lib/drillClientView';
import { generateComplexityCall, generateOffByOne, generatePatternMatch, generateRecursionTrace, generateBigOBudget } from '@/lib/drillGeneration';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';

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

async function generateContent(type: string) {
    switch (type) {
        case 'complexity-call': return generateComplexityCall();
        case 'off-by-one': return generateOffByOne();
        case 'pattern-match': return generatePatternMatch();
        case 'recursion-trace': return generateRecursionTrace();
        case 'big-o-budget': return generateBigOBudget();
        default: throw new Error('Unknown drill type');
    }
}

export async function POST(req: NextRequest) {
    try {
        await connectDB();
        const user = await getUserFromRequest(req);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });

        if (user.plan !== 'pro') {
            return NextResponse.json({ error: 'Pro plan required', requiresPro: true }, { status: 403, headers: corsHeaders });
        }

        const { allowed, retryAfterSeconds } = await checkRateLimit(`drills-start:${user._id}`, 30, 10 * 60 * 1000);
        if (!allowed) return rateLimitResponse(retryAfterSeconds, corsHeaders);

        const { type } = await req.json().catch(() => ({}));
        const meta = drillMeta(type);
        if (!meta) return NextResponse.json({ error: 'Invalid drill type' }, { status: 400, headers: corsHeaders });

        const dayKey = todayKey();
        const rack = await DailyDrillRack.findOne({ userId: user._id, date: dayKey });
        if (!rack) return NextResponse.json({ error: 'No rack loaded for today yet' }, { status: 400, headers: corsHeaders });

        const slotIndex = rack.slots.findIndex((s: any) => s.type === type);
        const slot = rack.slots[slotIndex];
        if (!slot || slot.status !== 'ready') {
            return NextResponse.json({ error: 'This drill is not unlocked yet' }, { status: 400, headers: corsHeaders });
        }

        // Already generated (e.g. a page refresh mid-drill, or clicking back
        // into it from the rack) — replay the same content and startedAt
        // instead of regenerating and restarting the clock. If they'd
        // explicitly backed out (pausedAt set), fold that away-time into
        // pausedDurationMs now so it never counts as elapsed time.
        if (slot.content) {
            if (slot.pausedAt) {
                slot.pausedDurationMs = (slot.pausedDurationMs || 0) + (Date.now() - new Date(slot.pausedAt).getTime());
                slot.pausedAt = null;
                await rack.save();
            }
            return NextResponse.json({
                type, content: toClientContent(type, slot.content), startedAt: slot.startedAt,
                pausedDurationMs: slot.pausedDurationMs || 0
            }, { headers: corsHeaders });
        }

        const content = await generateContent(type);
        rack.slots[slotIndex].content = content;
        rack.slots[slotIndex].startedAt = new Date();
        await rack.save();

        return NextResponse.json({
            type, content: toClientContent(type, content), startedAt: rack.slots[slotIndex].startedAt,
            pausedDurationMs: 0
        }, { headers: corsHeaders });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}
