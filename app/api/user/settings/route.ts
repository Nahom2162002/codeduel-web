import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import User from '@/models/User';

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

        return NextResponse.json({ strictMode: user.strictMode ?? false, rivalName: user.rivalName ?? null }, { headers: corsHeaders });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}

const MAX_RIVAL_NAME_LENGTH = 24;

export async function PUT(req: NextRequest) {
    try {
        await connectDB();
        const user = await getUserFromRequest(req);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });

        const body = await req.json();
        const update: Record<string, unknown> = {};

        if ('strictMode' in body) {
            if (user.plan !== 'pro') return NextResponse.json({ error: 'Pro plan required' }, { status: 403, headers: corsHeaders });
            update.strictMode = !!body.strictMode;
        }

        // Cosmetic and free for everyone — an empty/whitespace-only string
        // resets it back to the default "Rival" label.
        if ('rivalName' in body) {
            if (typeof body.rivalName !== 'string') {
                return NextResponse.json({ error: 'Invalid rival name' }, { status: 400, headers: corsHeaders });
            }
            const trimmed = body.rivalName.trim();
            if (trimmed.length > MAX_RIVAL_NAME_LENGTH) {
                return NextResponse.json({ error: `Rival name must be ${MAX_RIVAL_NAME_LENGTH} characters or fewer` }, { status: 400, headers: corsHeaders });
            }
            update.rivalName = trimmed.length > 0 ? trimmed : null;
        }

        await User.findByIdAndUpdate(user._id, update);

        return NextResponse.json({ message: 'Settings updated!', ...update }, { headers: corsHeaders });
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}