import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import DailyDrillRack from '@/models/DailyDrillRack';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
}

function median(nums: number[]): number | null {
    if (nums.length === 0) return null;
    const sorted = [...nums].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export async function GET(req: NextRequest) {
    try {
        await connectDB();
        const user = await getUserFromRequest(req);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });

        if (user.plan !== 'pro') {
            return NextResponse.json({ error: 'Pro plan required', requiresPro: true }, { status: 403, headers: corsHeaders });
        }

        const racks = await DailyDrillRack.find({ userId: user._id });
        const racksCompleted = racks.filter(r => r.slots.length > 0 && r.slots.every((s: any) => s.status === 'done')).length;

        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const recentResults = racks
            .filter(r => r.date >= thirtyDaysAgo)
            .flatMap(r => r.slots.filter((s: any) => s.result).map((s: any) => s.result));

        const totalCorrect = recentResults.reduce((sum, r) => sum + r.correctCount, 0);
        const totalItems = recentResults.reduce((sum, r) => sum + r.totalCount, 0);
        const accuracy = totalItems > 0 ? Math.round((totalCorrect / totalItems) * 100) : null;
        const medianReactionSeconds = median(recentResults.map(r => r.elapsedSeconds));

        return NextResponse.json({ racksCompleted, accuracy, medianReactionSeconds }, { headers: corsHeaders });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}
