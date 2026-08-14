import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import Duel from '@/models/Duel';
import Problem from '@/models/Problem';
import { redactHiddenTestCases } from '@/lib/redactHiddenTestCases';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await connectDB();
        const user = await getUserFromRequest(req);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });

        const { id } = await params;
        const duel = await Duel.findById(id).populate('problemId', 'title difficulty category');

        if (!duel) return NextResponse.json({ error: 'Duel not found' }, { status: 404, headers: corsHeaders });
        if (duel.userId.toString() !== user._id.toString()) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });
        }

        const duelJson = duel.toObject();
        if (duelJson.testCaseResults) {
            duelJson.testCaseResults = redactHiddenTestCases(duelJson.testCaseResults);
        }

        return NextResponse.json(duelJson, { headers: corsHeaders });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}