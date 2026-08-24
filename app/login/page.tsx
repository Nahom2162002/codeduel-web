'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Chakra_Petch, JetBrains_Mono } from 'next/font/google';
import { ThemeToggle } from '../components/ThemeProvider';

const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });

const BLUE = 'oklch(75% 0.15 220)';
const ORANGE = 'oklch(75% 0.15 55)';
const BG = 'var(--cd-bg)';
const PANEL = 'var(--cd-panel)';
const CARD = 'var(--cd-card)';
const BORDER = 'var(--cd-border)';
const BORDER_SOFT = 'var(--cd-border-soft)';
const TEXT_DIM = 'var(--cd-text-dim)';
const TEXT_DIMMER = 'var(--cd-text-dimmer)';

function DuelIcon({ size = 28 }: { size?: number }) {
    return (
        <svg width={size} height={size * (24 / 32)} viewBox="0 0 32 24" fill="none">
            <path d="M4 4L14 12L4 20" stroke={BLUE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M28 4L18 12L28 20" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [needsVerification, setNeedsVerification] = useState(false);
    const [resendMessage, setResendMessage] = useState('');
    const [resending, setResending] = useState(false);
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState<'credentials' | 'code'>('credentials');
    const [code, setCode] = useState('');
    const [verifying, setVerifying] = useState(false);
    const [codeMessage, setCodeMessage] = useState('');
    const [resendingCode, setResendingCode] = useState(false);
    const router = useRouter();

    const handleLogin = async () => {
        if (!email || !password) { setError('Please fill in all fields'); return; }
        setLoading(true);
        setError('');
        setNeedsVerification(false);
        setResendMessage('');

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            if (data.requiresTwoFactor) {
                setStep('code');
                setCode('');
                setCodeMessage(`We sent a 6-digit code to ${email}. It expires in 10 minutes.`);
            } else {
                setError(data.error || 'Login failed');
                setNeedsVerification(!!data.needsVerification);
            }
        } catch {
            setError('Connection failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyCode = async () => {
        if (!/^\d{6}$/.test(code)) { setError('Enter the 6-digit code from your email'); return; }
        setVerifying(true);
        setError('');

        try {
            const res = await fetch('/api/auth/verify-login-code', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, code })
            });
            const data = await res.json();
            if (data.token) {
                localStorage.setItem('token', data.token);
                router.push('/problems');
            } else {
                setError(data.error || 'Verification failed');
            }
        } catch {
            setError('Connection failed. Please try again.');
        } finally {
            setVerifying(false);
        }
    };

    const handleResendCode = async () => {
        setResendingCode(true);
        setError('');
        setCodeMessage('');

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            if (data.requiresTwoFactor) {
                setCode('');
                setCodeMessage(`A new code was sent to ${email}.`);
            } else {
                setError(data.error || 'Could not resend the code');
            }
        } catch {
            setError('Connection failed. Please try again.');
        } finally {
            setResendingCode(false);
        }
    };

    const handleBackToCredentials = () => {
        setStep('credentials');
        setCode('');
        setError('');
        setCodeMessage('');
    };

    const handleResend = async () => {
        setResending(true);
        setResendMessage('');
        try {
            const res = await fetch('/api/auth/resend-verification', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });
            const data = await res.json();
            setResendMessage(data.message || data.error || 'Something went wrong');
        } catch {
            setResendMessage('Connection failed. Please try again.');
        } finally {
            setResending(false);
        }
    };

    return (
        <div className={`${chakraPetch.className} auth-page`} style={{
            minHeight: '100vh',
            background: BG,
            backgroundImage: `linear-gradient(${BORDER_SOFT} 1px,transparent 1px),linear-gradient(90deg,${BORDER_SOFT} 1px,transparent 1px)`,
            backgroundSize: '56px 56px',
            color: 'var(--cd-text)',
            display: 'flex',
            flexDirection: 'column'
        }}>
            <style>{`
                .cd-input:focus { border-color: ${BLUE} !important; }
                .cd-btn-submit:hover:not(:disabled) { background: oklch(82% 0.15 220) !important; }
                .cd-link-dim:hover { color: var(--cd-text) !important; }
                @media (max-width: 480px) {
                    .auth-page nav { padding-left: 20px !important; padding-right: 20px !important; }
                    .auth-page main { padding: 24px 16px !important; }
                    .auth-page .auth-card { padding: 28px 22px !important; }
                    .auth-page footer { padding-left: 20px !important; padding-right: 20px !important; }
                }
            `}</style>
            <nav style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '20px 48px',
                maxWidth: 1280,
                margin: '0 auto',
                width: '100%',
                boxSizing: 'border-box',
                borderBottom: `1px solid ${BORDER_SOFT}`
            }}>
                <Link href="/" style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    fontWeight: 700,
                    fontSize: 20,
                    letterSpacing: '-0.02em',
                    textDecoration: 'none',
                    color: 'var(--cd-text)'
                }}>
                    <DuelIcon />
                    <span className={chakraPetch.className}>CodeDuel</span>
                </Link>
                <ThemeToggle jetbrainsMono={jetbrainsMono.className} textDim={TEXT_DIM} border={BORDER} blue={BLUE} />
            </nav>

            <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 24px' }}>
                <div className="auth-card" style={{
                    width: '100%',
                    maxWidth: 420,
                    background: `linear-gradient(180deg, ${CARD}, ${PANEL})`,
                    border: `1px solid ${BORDER}`,
                    padding: 40,
                    position: 'relative',
                    clipPath: 'polygon(0 0,100% 0,100% 92%,94% 100%,0 100%)'
                }}>
                    <div style={{ textAlign: 'center', marginBottom: 32 }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
                            <DuelIcon size={30} />
                        </div>
                        <h1 style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', margin: '0 0 8px' }}>CodeDuel</h1>
                        <p className={jetbrainsMono.className} style={{ fontSize: 13, color: TEXT_DIM, margin: 0 }}>
                            {step === 'credentials' ? 'Sign in to your account' : 'Enter your verification code'}
                        </p>
                    </div>

                    {step === 'credentials' ? (
                        <>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginBottom: 24 }}>
                                <div>
                                    <label className={jetbrainsMono.className} style={labelStyle}>
                                        Email
                                    </label>
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={e => setEmail(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && handleLogin()}
                                        placeholder="you@example.com"
                                        className={`${chakraPetch.className} cd-input`}
                                        style={inputStyle}
                                    />
                                </div>
                                <div>
                                    <label className={jetbrainsMono.className} style={labelStyle}>
                                        Password
                                    </label>
                                    <input
                                        type="password"
                                        value={password}
                                        onChange={e => setPassword(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && handleLogin()}
                                        placeholder="••••••••"
                                        className={`${chakraPetch.className} cd-input`}
                                        style={inputStyle}
                                    />
                                </div>
                            </div>

                            {error && (
                                <p className={jetbrainsMono.className} style={{ color: ORANGE, fontSize: 13, textAlign: 'center', margin: '0 0 16px' }}>
                                    {error}
                                </p>
                            )}

                            {needsVerification && (
                                <div style={{ textAlign: 'center', margin: '0 0 16px' }}>
                                    {resendMessage ? (
                                        <p className={jetbrainsMono.className} style={{ color: BLUE, fontSize: 13 }}>
                                            {resendMessage}
                                        </p>
                                    ) : (
                                        <button
                                            onClick={handleResend}
                                            disabled={resending}
                                            className={jetbrainsMono.className}
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                color: BLUE,
                                                fontSize: 13,
                                                textDecoration: 'underline',
                                                cursor: resending ? 'not-allowed' : 'pointer',
                                                padding: 0
                                            }}
                                        >
                                            {resending ? 'Sending...' : 'Resend verification email'}
                                        </button>
                                    )}
                                </div>
                            )}

                            <button
                                onClick={handleLogin}
                                disabled={loading}
                                className={`${jetbrainsMono.className} cd-btn-submit`}
                                style={submitButtonStyle(loading)}
                            >
                                {loading ? 'Signing in...' : 'Sign in'}
                            </button>

                            <div className={jetbrainsMono.className} style={{ textAlign: 'center', fontSize: 12.5, color: TEXT_DIM, marginBottom: 12 }}>
                                Don't have an account?{' '}
                                <Link href="/register" style={{ color: BLUE, textDecoration: 'none', fontWeight: 700 }}>Sign up</Link>
                            </div>
                            <div style={{ textAlign: 'center' }}>
                                <Link
                                    href="/forgot-password"
                                    className={`${jetbrainsMono.className} cd-link-dim`}
                                    style={{ fontSize: 12, color: TEXT_DIMMER, textDecoration: 'none' }}
                                >
                                    Forgot password?
                                </Link>
                            </div>
                        </>
                    ) : (
                        <>
                            {codeMessage && (
                                <p className={jetbrainsMono.className} style={{ color: TEXT_DIM, fontSize: 12.5, lineHeight: 1.6, textAlign: 'center', margin: '0 0 20px' }}>
                                    {codeMessage}
                                </p>
                            )}

                            <div style={{ marginBottom: 24 }}>
                                <label className={jetbrainsMono.className} style={labelStyle}>
                                    Verification code
                                </label>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    value={code}
                                    onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                    onKeyDown={e => e.key === 'Enter' && handleVerifyCode()}
                                    placeholder="000000"
                                    maxLength={6}
                                    autoFocus
                                    className={`${jetbrainsMono.className} cd-input`}
                                    style={{ ...inputStyle, fontSize: 24, letterSpacing: '.5em', textAlign: 'center', paddingLeft: 0, paddingRight: 0 }}
                                />
                            </div>

                            {error && (
                                <p className={jetbrainsMono.className} style={{ color: ORANGE, fontSize: 13, textAlign: 'center', margin: '0 0 16px' }}>
                                    {error}
                                </p>
                            )}

                            <button
                                onClick={handleVerifyCode}
                                disabled={verifying}
                                className={`${jetbrainsMono.className} cd-btn-submit`}
                                style={submitButtonStyle(verifying)}
                            >
                                {verifying ? 'Verifying...' : 'Verify & sign in'}
                            </button>

                            <div className={jetbrainsMono.className} style={{ textAlign: 'center', fontSize: 12.5, color: TEXT_DIM, marginBottom: 12 }}>
                                Didn't get it?{' '}
                                <button
                                    onClick={handleResendCode}
                                    disabled={resendingCode}
                                    className={jetbrainsMono.className}
                                    style={{ background: 'none', border: 'none', color: BLUE, fontSize: 12.5, fontWeight: 700, textDecoration: 'underline', cursor: resendingCode ? 'not-allowed' : 'pointer', padding: 0 }}
                                >
                                    {resendingCode ? 'Sending...' : 'Resend code'}
                                </button>
                            </div>
                            <div style={{ textAlign: 'center' }}>
                                <button
                                    onClick={handleBackToCredentials}
                                    className={`${jetbrainsMono.className} cd-link-dim`}
                                    style={{ background: 'none', border: 'none', fontSize: 12, color: TEXT_DIMMER, cursor: 'pointer', padding: 0 }}
                                >
                                    ← Use a different account
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </main>

            <footer style={{
                borderTop: `1px solid ${BORDER_SOFT}`,
                padding: '24px 48px',
                maxWidth: 1280,
                margin: '0 auto',
                width: '100%',
                boxSizing: 'border-box',
                textAlign: 'center'
            }}>
                <div className={jetbrainsMono.className} style={{ fontSize: 12, color: TEXT_DIMMER }}>
                    © {new Date().getFullYear()} CodeDuel. All rights reserved.
                </div>
            </footer>
        </div>
    );
}

const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: 11,
    color: TEXT_DIM,
    marginBottom: 8,
    letterSpacing: '.08em',
    textTransform: 'uppercase'
};

const inputStyle: React.CSSProperties = {
    width: '100%',
    boxSizing: 'border-box',
    background: PANEL,
    border: `1px solid ${BORDER}`,
    padding: '12px 14px',
    fontSize: 15,
    color: 'var(--cd-text)',
    outline: 'none'
};

function submitButtonStyle(loading: boolean): React.CSSProperties {
    return {
        display: 'block',
        width: '100%',
        textAlign: 'center',
        background: loading ? 'oklch(75% 0.15 220 / 0.5)' : BLUE,
        color: 'var(--cd-card-alt)',
        padding: '14px 20px',
        border: 'none',
        fontWeight: 700,
        fontSize: 13,
        letterSpacing: '.12em',
        textTransform: 'uppercase',
        marginBottom: 20,
        cursor: loading ? 'not-allowed' : 'pointer',
        clipPath: 'polygon(0 0,100% 0,100% 68%,94% 100%,0 100%)'
    };
}
