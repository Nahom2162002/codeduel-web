import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rateLimit';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const { email, code } = await req.json();

    // A 6-digit code is only ~1M possibilities — fold malformed input into
    // the same generic error as a wrong guess (same reasoning as login's
    // type check) and rate-limit this step at least as tightly as login
    // itself, since this is the step that's actually brute-forceable.
    if (typeof email !== 'string' || typeof code !== 'string' || !/^\d{6}$/.test(code)) {
      return NextResponse.json({ error: 'Invalid or expired code. Please log in again to get a new one.' }, { status: 400, headers: corsHeaders });
    }

    const ip = getClientIp(req);
    const emailLimit = await checkRateLimit(`2fa-verify:email:${email.toLowerCase()}`, 8, 15 * 60 * 1000);
    if (!emailLimit.allowed) return rateLimitResponse(emailLimit.retryAfterSeconds, corsHeaders);
    const ipLimit = await checkRateLimit(`2fa-verify:ip:${ip}`, 30, 15 * 60 * 1000);
    if (!ipLimit.allowed) return rateLimitResponse(ipLimit.retryAfterSeconds, corsHeaders);

    const user = await User.findOne({ email });
    if (!user || !user.twoFactorCode || !user.twoFactorCodeExpiry || user.twoFactorCodeExpiry < new Date()) {
      return NextResponse.json({ error: 'Invalid or expired code. Please log in again to get a new one.' }, { status: 400, headers: corsHeaders });
    }

    const validCode = await bcrypt.compare(code, user.twoFactorCode);
    if (!validCode) {
      return NextResponse.json({ error: 'Invalid or expired code. Please log in again to get a new one.' }, { status: 400, headers: corsHeaders });
    }

    // Single-use — clear it immediately so the same code can't be replayed,
    // and a fresh login is required to get a new one.
    user.twoFactorCode = undefined;
    user.twoFactorCodeExpiry = undefined;
    await user.save();

    const token = jwt.sign(
        { userId: user._id.toString(), tokenVersion: user.tokenVersion },
        process.env.JWT_SECRET!,
        { expiresIn: '30d' }
    );

    return NextResponse.json({ message: 'Login successful!', token }, { headers: corsHeaders });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
  }
}
