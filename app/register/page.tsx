'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Chakra_Petch, JetBrains_Mono } from 'next/font/google';
import { ThemeToggle } from '../components/ThemeProvider';
import posthog from 'posthog-js';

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

export default function RegisterPage() {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);

    const requirements = [
        { text: 'At least 8 characters', met: password.length >= 8 },
        { text: 'At least one uppercase letter', met: /[A-Z]/.test(password) },
        { text: 'At least one lowercase letter', met: /[a-z]/.test(password) },
        { text: 'At least one number', met: /[0-9]/.test(password) },
        { text: 'At least one symbol', met: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password) },
    ];

    const handleRegister = async () => {
        if (!username || !email || !password || !confirm) {
            setError('Please fill in all fields');
            return;
        }
        if (password !== confirm) {
            setError('Passwords do not match');
            return;
        }
        if (requirements.some(r => !r.met)) {
            setError('Password does not meet requirements');
            return;
        }

        setLoading(true);
        setError('');
        setMessage('');

        try {
            const res = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, email, password })
            });
            const data = await res.json();
            if (data.message) {
                setMessage(data.message);
                posthog.capture('user_registered');
            } else {
                setError(data.error || 'Registration failed');
            }
        } catch {
            setError('Connection failed. Please try again.');
        } finally {
            setLoading(false);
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
                        <h1 style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', margin: '0 0 8px' }}>Join CodeDuel</h1>
                        <p className={jetbrainsMono.className} style={{ fontSize: 13, color: TEXT_DIM, margin: 0 }}>Create your account and start dueling</p>
                    </div>

                    {message ? (
                        <>
                            <p style={{ color: BLUE, fontSize: 14, textAlign: 'center', lineHeight: 1.6, margin: '0 0 24px' }}>
                                {message}
                            </p>
                            <Link
                                href="/login"
                                className={jetbrainsMono.className}
                                style={linkButtonStyle}
                            >
                                Go to Login
                            </Link>
                        </>
                    ) : (
                        <>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginBottom: 24 }}>
                                <div>
                                    <label className={jetbrainsMono.className} style={labelStyle}>Username</label>
                                    <input
                                        type="text"
                                        value={username}
                                        onChange={e => setUsername(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && handleRegister()}
                                        placeholder="yourhandle"
                                        className={`${chakraPetch.className} cd-input`}
                                        style={inputStyle}
                                    />
                                </div>
                                <div>
                                    <label className={jetbrainsMono.className} style={labelStyle}>Email</label>
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={e => setEmail(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && handleRegister()}
                                        placeholder="you@example.com"
                                        className={`${chakraPetch.className} cd-input`}
                                        style={inputStyle}
                                    />
                                </div>
                                <div>
                                    <label className={jetbrainsMono.className} style={labelStyle}>Password</label>
                                    <input
                                        type="password"
                                        value={password}
                                        onChange={e => setPassword(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && handleRegister()}
                                        placeholder="••••••••"
                                        className={`${chakraPetch.className} cd-input`}
                                        style={inputStyle}
                                    />
                                </div>

                                {password && (
                                    <div className={jetbrainsMono.className} style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: -8 }}>
                                        {requirements.map((req, i) => (
                                            <p key={i} style={{
                                                fontSize: 11,
                                                color: req.met ? BLUE : ORANGE,
                                                margin: 0
                                            }}>
                                                {req.met ? '✓' : '✗'} {req.text}
                                            </p>
                                        ))}
                                    </div>
                                )}

                                <div>
                                    <label className={jetbrainsMono.className} style={labelStyle}>Confirm Password</label>
                                    <input
                                        type="password"
                                        value={confirm}
                                        onChange={e => setConfirm(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && handleRegister()}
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

                            <button
                                onClick={handleRegister}
                                disabled={loading}
                                className={`${jetbrainsMono.className} cd-btn-submit`}
                                style={submitButtonStyle(loading)}
                            >
                                {loading ? 'Creating account...' : 'Create account'}
                            </button>

                            <div className={jetbrainsMono.className} style={{ textAlign: 'center', fontSize: 12.5, color: TEXT_DIM }}>
                                Already have an account?{' '}
                                <Link href="/login" style={{ color: BLUE, textDecoration: 'none', fontWeight: 700 }}>Sign in</Link>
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

const linkButtonStyle: React.CSSProperties = {
    display: 'block',
    width: '100%',
    boxSizing: 'border-box',
    textAlign: 'center',
    background: BLUE,
    color: 'var(--cd-card-alt)',
    padding: '14px 20px',
    textDecoration: 'none',
    fontWeight: 700,
    fontSize: 13,
    letterSpacing: '.12em',
    textTransform: 'uppercase',
    clipPath: 'polygon(0 0,100% 0,100% 68%,94% 100%,0 100%)'
};
