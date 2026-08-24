import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import User from '@/models/User';
import mongoose from 'mongoose';
import { sendProUpgradeEmail } from '@/lib/mailer';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
    const body = await req.text();
    const sig = req.headers.get('stripe-signature');

    if (!sig) return NextResponse.json({ error: 'No signature' }, { status: 400 });

    let event;
    try {
        event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
        console.log('Event type:', event.type);
    } catch (err: any) {
        return NextResponse.json({ error: `Webhook error: ${err.message}` }, { status: 400 });
    }

    try {
        if (mongoose.connection.readyState !== 1) {
            await mongoose.connect(process.env.MONGODB_URI!);
        }

        // One-time $49 lifetime purchase — no subscription lifecycle to track,
        // just "did the payment for this checkout go through." Most card
        // payments settle synchronously and land here as 'completed' with
        // payment_status 'paid'; async_payment_succeeded covers the delayed
        // payment methods (e.g. bank transfers) where 'completed' fires
        // before the money has actually cleared.
        if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
            const session = event.data.object as any;
            if (session.mode === 'payment' && session.payment_status === 'paid' && session.customer) {
                // Only a real upgrade if the account wasn't already Pro — Stripe
                // can redeliver the same event, and a retry shouldn't re-stamp
                // purchasedAt or re-send the welcome-to-Pro email.
                const user = await User.findOneAndUpdate(
                    { stripeCustomerId: session.customer, plan: { $ne: 'pro' } },
                    { $set: { plan: 'pro', purchasedAt: new Date() } },
                    { new: true }
                );

                if (user) {
                    try {
                        await sendProUpgradeEmail(user.email, user.username);
                    } catch {}
                }
            }
        }

    } catch (err: any) {
        console.log('Database error:', err.message);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }

    return NextResponse.json({ received: true });
}