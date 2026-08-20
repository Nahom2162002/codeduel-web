import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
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

export async function POST(req: NextRequest) {
    try {
        await connectDB();
        const user = await getUserFromRequest(req);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });

        if (user.plan === 'pro') {
            return NextResponse.json({ error: 'Already on Pro plan' }, { status: 400, headers: corsHeaders });
        }

        let customerId = user.stripeCustomerId;
        if (customerId) {
            try {
                await stripe.customers.retrieve(customerId);
            } catch {
                customerId = null;
            }
        }

        if (!customerId) {
            const customer = await stripe.customers.create({
                email: user.email,
                metadata: { userId: user._id.toString() }
            });
            customerId = customer.id;
            await User.findByIdAndUpdate(user._id, { stripeCustomerId: customer.id });
        }

        // One-time purchase — lifetime Pro access, no recurring billing and
        // nothing to trial or cancel. See app/api/stripe/webhook/route.ts for
        // where this gets granted once payment actually completes.
        const session = await stripe.checkout.sessions.create({
            customer: customerId,
            line_items: [{ price: process.env.STRIPE_PRICE_ID!, quantity: 1 }],
            mode: 'payment',
            success_url: `${process.env.NEXT_PUBLIC_APP_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/problems`,
        });
        return NextResponse.json({ url: session.url }, { headers: corsHeaders });

    } catch (err: any) {
        console.log('Checkout error:', err.message);
        return NextResponse.json({ error: err.message }, { status: 500, headers: corsHeaders });
    }
}