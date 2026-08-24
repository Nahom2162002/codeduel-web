import nodemailer from 'nodemailer';

export const transporter = nodemailer.createTransport({
    host: 'smtp-relay.brevo.com',
    port: 587,
    secure: false,
    auth: {
        user: process.env.EMAIL_USER,  // your Brevo login email
        pass: process.env.EMAIL_PASS   // your Brevo SMTP key
    }
});

export async function sendTwoFactorCode(email: string, code: string) {
    await transporter.sendMail({
        from: 'CodeDuel <support@duelai.dev>',
        replyTo: 'support@duelai.dev',
        to: email,
        subject: `${code} is your CodeDuel verification code`,
        text: `Your CodeDuel login verification code is:\n\n${code}\n\nThis code expires in 10 minutes. If you did not try to log in, you can safely ignore this email — your password has not been shared and no one can access your account without it.`,
        html: `
            <!DOCTYPE html>
            <html>
            <body style="margin: 0; padding: 0; background: #0b0c10;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: #0b0c10;">
                    <tr>
                        <td align="center" style="padding: 40px 24px;">
                            <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width: 480px; width: 100%; background: #14161b; border: 1px solid #242833; border-radius: 2px;">
                                <tr>
                                    <td style="padding: 40px 36px;">
                                        <div style="font-family: 'JetBrains Mono', 'Courier New', monospace; font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #7cd0f5; margin: 0 0 20px;">
                                            [ CodeDuel ]
                                        </div>
                                        <h1 style="font-family: 'Chakra Petch', 'Segoe UI', Helvetica, Arial, sans-serif; color: #f4f5f7; font-size: 22px; font-weight: 700; letter-spacing: -0.02em; margin: 0 0 16px;">
                                            Verify Your Login
                                        </h1>
                                        <p style="font-family: 'Chakra Petch', 'Segoe UI', Helvetica, Arial, sans-serif; color: #9aa0ac; font-size: 15px; line-height: 1.7; margin: 0 0 28px;">
                                            Enter this code to finish signing in. It expires in 10 minutes.
                                        </p>
                                        <div style="font-family: 'JetBrains Mono', 'Courier New', monospace; font-size: 36px; font-weight: 700; letter-spacing: 0.2em; color: #f4f5f7; background: #0b0c10; border: 1px solid #242833; border-radius: 2px; padding: 20px 0; text-align: center; margin: 0 0 28px;">
                                            ${code}
                                        </div>
                                        <p style="font-family: 'Chakra Petch', 'Segoe UI', Helvetica, Arial, sans-serif; color: #6b7280; font-size: 13px; line-height: 1.6; margin: 0;">
                                            If you did not try to log in, you can safely ignore this email — your password has not been shared and no one can access your account without it.
                                        </p>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding: 20px 36px; border-top: 1px solid #242833;">
                                        <p style="font-family: 'JetBrains Mono', 'Courier New', monospace; color: #4b5160; font-size: 11px; margin: 0;">
                                            © ${new Date().getFullYear()} CodeDuel. All rights reserved.
                                        </p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </body>
            </html>
        `
    });
}

// Sent once an account actually becomes usable — after email verification,
// not at registration itself, since sendVerificationEmail above already
// covers the "welcome, now verify" moment and a second welcome before the
// account is even active would be redundant.
export async function sendWelcomeEmail(email: string, username: string) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL;

    await transporter.sendMail({
        from: 'CodeDuel <support@duelai.dev>',
        replyTo: 'support@duelai.dev',
        to: email,
        subject: 'Welcome to CodeDuel',
        text: `You're verified, ${username} — your CodeDuel account is live.\n\nHead over to ${appUrl}/problems to pick a problem and duel Claude head-to-head, or ${appUrl}/practice if you'd rather warm up with a tutor first.\n\nSee you on the ladder.`,
        html: `
            <!DOCTYPE html>
            <html>
            <body style="margin: 0; padding: 0; background: #0b0c10;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: #0b0c10;">
                    <tr>
                        <td align="center" style="padding: 40px 24px;">
                            <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width: 480px; width: 100%; background: #14161b; border: 1px solid #242833; border-radius: 2px;">
                                <tr>
                                    <td style="padding: 40px 36px;">
                                        <div style="font-family: 'JetBrains Mono', 'Courier New', monospace; font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #7cd0f5; margin: 0 0 20px;">
                                            [ CodeDuel ]
                                        </div>
                                        <h1 style="font-family: 'Chakra Petch', 'Segoe UI', Helvetica, Arial, sans-serif; color: #f4f5f7; font-size: 22px; font-weight: 700; letter-spacing: -0.02em; margin: 0 0 16px;">
                                            You're in, ${username}
                                        </h1>
                                        <p style="font-family: 'Chakra Petch', 'Segoe UI', Helvetica, Arial, sans-serif; color: #9aa0ac; font-size: 15px; line-height: 1.7; margin: 0 0 28px;">
                                            Your email's verified and your account is live. Pick a problem, pick Claude's pace, and see who actually solves it faster — or start in Guided Practice if you'd rather have a tutor alongside you first.
                                        </p>
                                        <table role="presentation" cellpadding="0" cellspacing="0">
                                            <tr>
                                                <td bgcolor="#7cd0f5" style="border-radius: 2px;">
                                                    <a href="${appUrl}/problems" style="display: inline-block; font-family: 'JetBrains Mono', 'Courier New', monospace; padding: 13px 32px; color: #0b0c10; text-decoration: none; font-weight: 700; font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase;">
                                                        Pick a problem
                                                    </a>
                                                </td>
                                            </tr>
                                        </table>
                                        <p style="font-family: 'Chakra Petch', 'Segoe UI', Helvetica, Arial, sans-serif; color: #6b7280; font-size: 13px; line-height: 1.6; margin: 28px 0 0;">
                                            Free accounts get 3 duels and 2 Guided Practice sessions a day, plus Flashcards and Code Review. Questions? Just reply to this email.
                                        </p>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding: 20px 36px; border-top: 1px solid #242833;">
                                        <p style="font-family: 'JetBrains Mono', 'Courier New', monospace; color: #4b5160; font-size: 11px; margin: 0;">
                                            © ${new Date().getFullYear()} CodeDuel. All rights reserved.
                                        </p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </body>
            </html>
        `
    });
}

// Sent once the Stripe webhook actually grants Pro (see
// app/api/stripe/webhook) — never at checkout-session creation, since
// that's before payment is confirmed.
export async function sendProUpgradeEmail(email: string, username: string) {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL;

    await transporter.sendMail({
        from: 'CodeDuel <support@duelai.dev>',
        replyTo: 'support@duelai.dev',
        to: email,
        subject: "You're Pro — welcome to lifetime access",
        text: `Thanks for upgrading, ${username} — your $49 lifetime Pro access is active now, no subscription, nothing to renew.\n\nThat unlocks: unlimited duels and Guided Practice, every problem including Pro-only ones, Daily Drills, unlimited Flashcards and Code Review, plus your full stats dashboard and weak-spot detection.\n\n${appUrl}/dashboard\n\n(For your records: this is a product confirmation, not a receipt — Stripe already emailed you one separately for the payment itself.)`,
        html: `
            <!DOCTYPE html>
            <html>
            <body style="margin: 0; padding: 0; background: #0b0c10;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: #0b0c10;">
                    <tr>
                        <td align="center" style="padding: 40px 24px;">
                            <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width: 480px; width: 100%; background: #14161b; border: 1px solid #242833; border-radius: 2px;">
                                <tr>
                                    <td style="padding: 40px 36px;">
                                        <div style="font-family: 'JetBrains Mono', 'Courier New', monospace; font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #7cd0f5; margin: 0 0 20px;">
                                            [ CodeDuel ]
                                        </div>
                                        <h1 style="font-family: 'Chakra Petch', 'Segoe UI', Helvetica, Arial, sans-serif; color: #f4f5f7; font-size: 22px; font-weight: 700; letter-spacing: -0.02em; margin: 0 0 16px;">
                                            Welcome to Pro, ${username}
                                        </h1>
                                        <p style="font-family: 'Chakra Petch', 'Segoe UI', Helvetica, Arial, sans-serif; color: #9aa0ac; font-size: 15px; line-height: 1.7; margin: 0 0 20px;">
                                            Your $49 lifetime access is active — one payment, no subscription, nothing to renew. Here's what just unlocked:
                                        </p>
                                        <ul style="font-family: 'Chakra Petch', 'Segoe UI', Helvetica, Arial, sans-serif; color: #d4d7dd; font-size: 14px; line-height: 1.9; margin: 0 0 28px; padding-left: 20px;">
                                            <li>Unlimited duels and Guided Practice</li>
                                            <li>Every problem, including Pro-only ones</li>
                                            <li>Daily Drills, unlimited Flashcards and Code Review</li>
                                            <li>Full stats dashboard and weak-spot detection</li>
                                        </ul>
                                        <table role="presentation" cellpadding="0" cellspacing="0">
                                            <tr>
                                                <td bgcolor="#7cd0f5" style="border-radius: 2px;">
                                                    <a href="${appUrl}/dashboard" style="display: inline-block; font-family: 'JetBrains Mono', 'Courier New', monospace; padding: 13px 32px; color: #0b0c10; text-decoration: none; font-weight: 700; font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase;">
                                                        Open dashboard
                                                    </a>
                                                </td>
                                            </tr>
                                        </table>
                                        <p style="font-family: 'Chakra Petch', 'Segoe UI', Helvetica, Arial, sans-serif; color: #6b7280; font-size: 13px; line-height: 1.6; margin: 28px 0 0;">
                                            This is a product confirmation, not a receipt — Stripe sent you a separate email for the payment itself. Questions? Just reply here.
                                        </p>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding: 20px 36px; border-top: 1px solid #242833;">
                                        <p style="font-family: 'JetBrains Mono', 'Courier New', monospace; color: #4b5160; font-size: 11px; margin: 0;">
                                            © ${new Date().getFullYear()} CodeDuel. All rights reserved.
                                        </p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </body>
            </html>
        `
    });
}

export async function sendVerificationEmail(email: string, token: string) {
    const verifyUrl = `${process.env.NEXT_PUBLIC_APP_URL}/verify-email/${token}`;

    await transporter.sendMail({
        from: 'CodeDuel <support@duelai.dev>',
        replyTo: 'support@duelai.dev',
        to: email,
        subject: 'Verify your CodeDuel email',
        // A plain-text alternative alongside the HTML body — HTML-only mail
        // with no multipart/alternative part is a minor spam-score signal on
        // most filters (e.g. SpamAssassin's MIME_HTML_ONLY rule).
        text: `Welcome to CodeDuel! Verify your email to activate your account:\n\n${verifyUrl}\n\nThis link expires in 24 hours. If you did not create this account, you can safely ignore this email.`,
        html: `
            <!DOCTYPE html>
            <html>
            <body style="margin: 0; padding: 0; background: #0b0c10;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: #0b0c10;">
                    <tr>
                        <td align="center" style="padding: 40px 24px;">
                            <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width: 480px; width: 100%; background: #14161b; border: 1px solid #242833; border-radius: 2px;">
                                <tr>
                                    <td style="padding: 40px 36px;">
                                        <div style="font-family: 'JetBrains Mono', 'Courier New', monospace; font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #7cd0f5; margin: 0 0 20px;">
                                            [ CodeDuel ]
                                        </div>
                                        <h1 style="font-family: 'Chakra Petch', 'Segoe UI', Helvetica, Arial, sans-serif; color: #f4f5f7; font-size: 22px; font-weight: 700; letter-spacing: -0.02em; margin: 0 0 16px;">
                                            Verify Your Email
                                        </h1>
                                        <p style="font-family: 'Chakra Petch', 'Segoe UI', Helvetica, Arial, sans-serif; color: #9aa0ac; font-size: 15px; line-height: 1.7; margin: 0 0 28px;">
                                            Welcome to CodeDuel! Click the button below to verify your email and activate your account. This link expires in 24 hours.
                                        </p>
                                        <table role="presentation" cellpadding="0" cellspacing="0">
                                            <tr>
                                                <td bgcolor="#7cd0f5" style="border-radius: 2px;">
                                                    <a href="${verifyUrl}" style="display: inline-block; font-family: 'JetBrains Mono', 'Courier New', monospace; padding: 13px 32px; color: #0b0c10; text-decoration: none; font-weight: 700; font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase;">
                                                        Verify Email
                                                    </a>
                                                </td>
                                            </tr>
                                        </table>
                                        <p style="font-family: 'Chakra Petch', 'Segoe UI', Helvetica, Arial, sans-serif; color: #6b7280; font-size: 13px; line-height: 1.6; margin: 28px 0 0;">
                                            If you did not create this account, you can safely ignore this email.
                                        </p>
                                    </td>
                                </tr>
                                <tr>
                                    <td style="padding: 20px 36px; border-top: 1px solid #242833;">
                                        <p style="font-family: 'JetBrains Mono', 'Courier New', monospace; color: #4b5160; font-size: 11px; margin: 0;">
                                            © ${new Date().getFullYear()} CodeDuel. All rights reserved.
                                        </p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </body>
            </html>
        `
    });
}
