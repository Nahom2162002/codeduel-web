'use client';
import { useState } from 'react';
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

function InstagramIcon({ size = 17 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" />
        </svg>
    );
}

function TikTokIcon({ size = 17 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
            <path d="M16.6 5.82s.51.5 0 0A4.278 4.278 0 0 1 15.54 3h-3.09v12.4a2.592 2.592 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z" />
        </svg>
    );
}

function XIcon({ size = 17 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
            <path d="M18.9 3H21.6l-5.85 6.69L22.6 21H17.3l-4.16-5.44L8.4 21H5.7l6.26-7.16L5.4 3h5.44l3.76 4.98L18.9 3zm-.93 16.3h1.48L8.1 4.62H6.5l11.47 14.68z" />
        </svg>
    );
}

const inputStyle: React.CSSProperties = {
    width: '100%',
    background: BG,
    border: `1px solid ${BORDER}`,
    padding: '13px 14px',
    color: 'var(--cd-text)',
    fontSize: 13.5,
    fontFamily: 'inherit',
    outline: 'none',
    boxSizing: 'border-box'
};

const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: 11,
    letterSpacing: '.1em',
    textTransform: 'uppercase',
    color: TEXT_DIM,
    marginBottom: 8
};

const cdStyles = `
    @keyframes cdBlink { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }
    .cd-nav-link { transition: color .15s; }
    .cd-nav-link:hover { color: var(--cd-text) !important; }
    .cd-btn-primary { transition: background .15s; }
    .cd-btn-primary:hover { background: oklch(82% 0.15 220) !important; }
    .cd-social:hover { color: var(--cd-text) !important; }
    .cd-input:focus { border-color: ${BLUE} !important; }
    @media (max-width: 768px) {
        .cd-page nav { padding: 12px 20px !important; }
        .cd-page .cd-nav-links { display: none !important; }
        .cd-page main, .cd-page footer { padding-left: 20px !important; padding-right: 20px !important; }
        .cd-page h1 { font-size: 32px !important; }
    }
`;

export default function ContactPage() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [sent, setSent] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !email.trim() || !message.trim()) {
            setError('Please fill in all fields');
            return;
        }
        setLoading(true);
        setError('');
        try {
            const res = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, message })
            });
            const data = await res.json();
            if (res.ok) {
                setSent(true);
            } else {
                setError(data.error || 'Something went wrong. Please try again.');
            }
        } catch {
            setError('Connection failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={`${chakraPetch.className} cd-page`} style={{
            minHeight: '100vh', background: BG,
            backgroundImage: `linear-gradient(${BORDER_SOFT} 1px,transparent 1px),linear-gradient(90deg,${BORDER_SOFT} 1px,transparent 1px)`,
            backgroundSize: '56px 56px', color: 'var(--cd-text)'
        }}>
            <style>{cdStyles}</style>

            <nav style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px 20px',
                padding: '14px 40px', borderBottom: `1px solid ${BORDER_SOFT}`, position: 'sticky', top: 0,
                background: 'var(--cd-overlay)', backdropFilter: 'blur(10px)', zIndex: 50
            }}>
                <Link href="/" style={{
                    display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: 20,
                    letterSpacing: '-0.02em', textDecoration: 'none', color: 'var(--cd-text)'
                }}>
                    <DuelIcon />
                    <span className={chakraPetch.className}>CodeDuel</span>
                </Link>
                <div className={`${jetbrainsMono.className} cd-nav-links`} style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px 22px', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: TEXT_DIM }}>
                    <Link href="/#how-it-works" className="cd-nav-link" style={{ color: 'inherit', textDecoration: 'none' }}>How it works</Link>
                    <Link href="/#features" className="cd-nav-link" style={{ color: 'inherit', textDecoration: 'none' }}>Features</Link>
                    <Link href="/#pricing" className="cd-nav-link" style={{ color: 'inherit', textDecoration: 'none' }}>Pricing</Link>
                    <Link href="/blog" className="cd-nav-link" style={{ color: 'inherit', textDecoration: 'none' }}>Blog</Link>
                    <Link href="/contact" className="cd-nav-link" style={{ color: 'var(--cd-text)', textDecoration: 'none', borderBottom: `2px solid ${BLUE}`, paddingBottom: 4 }}>Contact</Link>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <ThemeToggle jetbrainsMono={jetbrainsMono.className} textDim={TEXT_DIM} border={BORDER} blue={BLUE} />
                    <Link href="/register" className={`${jetbrainsMono.className} cd-btn-primary`} style={{
                        background: BLUE, color: 'var(--cd-bg)', fontSize: 11, fontWeight: 700, letterSpacing: '.16em',
                        textTransform: 'uppercase', whiteSpace: 'nowrap', padding: '11px 20px', textDecoration: 'none',
                        clipPath: 'polygon(0 0,100% 0,100% 68%,92% 100%,0 100%)'
                    }}>
                        Start dueling
                    </Link>
                </div>
            </nav>

            <main style={{ maxWidth: 620, margin: '0 auto', padding: '56px 40px 90px' }}>
                <div className={jetbrainsMono.className} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18, fontSize: 11, letterSpacing: '.24em', textTransform: 'uppercase', color: BLUE }}>
                    <span style={{ width: 20, height: 1, background: BLUE }} />
                    <span>[ CONTACT // OPEN CHANNEL ]</span>
                </div>

                <h1 style={{ fontSize: 40, fontWeight: 700, letterSpacing: '-0.01em', margin: '0 0 16px', textTransform: 'uppercase', lineHeight: 1.05 }}>
                    Get in touch<span style={{ color: BLUE }}>_</span>
                </h1>
                <p className={jetbrainsMono.className} style={{ fontSize: 14, color: TEXT_DIM, margin: '0 0 40px', lineHeight: 1.85, maxWidth: '54ch' }}>
                    &gt; Questions, bug reports, feedback on a problem, or anything else — send us a message and we&apos;ll get back to you.
                </p>

                {sent ? (
                    <div style={{
                        border: `1px solid oklch(75% 0.15 220 / 0.4)`, background: `linear-gradient(150deg,${CARD},${BG})`,
                        padding: 30, textAlign: 'center',
                        clipPath: 'polygon(0 0,100% 0,100% 92%,96% 100%,0 100%)'
                    }}>
                        <p style={{ fontSize: 28, margin: '0 0 12px' }}>✓</p>
                        <h2 className={chakraPetch.className} style={{ fontSize: 19, fontWeight: 700, margin: '0 0 8px', textTransform: 'uppercase' }}>Message sent</h2>
                        <p className={jetbrainsMono.className} style={{ color: TEXT_DIM, fontSize: 13, lineHeight: 1.75, margin: 0 }}>
                            Thanks for reaching out — we&apos;ll get back to you at {email}.
                        </p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} style={{
                        display: 'flex', flexDirection: 'column', gap: 20,
                        border: `1px solid ${BORDER}`, background: `linear-gradient(180deg, ${CARD}, ${PANEL})`,
                        padding: 28, clipPath: 'polygon(0 0,100% 0,100% 96%,98% 100%,0 100%)'
                    }}>
                        <div>
                            <label className={jetbrainsMono.className} style={labelStyle}>Name</label>
                            <input
                                type="text"
                                value={name}
                                onChange={e => setName(e.target.value)}
                                placeholder="Your name"
                                className={`${jetbrainsMono.className} cd-input`}
                                style={inputStyle}
                                maxLength={100}
                            />
                        </div>
                        <div>
                            <label className={jetbrainsMono.className} style={labelStyle}>Email</label>
                            <input
                                type="email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                className={`${jetbrainsMono.className} cd-input`}
                                style={inputStyle}
                                maxLength={254}
                            />
                        </div>
                        <div>
                            <label className={jetbrainsMono.className} style={labelStyle}>Message</label>
                            <textarea
                                value={message}
                                onChange={e => setMessage(e.target.value)}
                                placeholder="What's on your mind?"
                                rows={7}
                                maxLength={5000}
                                className={`${jetbrainsMono.className} cd-input`}
                                style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.6 }}
                            />
                        </div>

                        {error && (
                            <p className={jetbrainsMono.className} style={{ color: ORANGE, fontSize: 13, lineHeight: 1.5, margin: 0 }}>
                                {error}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className={jetbrainsMono.className}
                            style={{
                                padding: 15, border: 'none',
                                background: loading ? 'oklch(75% 0.15 220 / 0.5)' : BLUE,
                                color: 'var(--cd-bg)', fontSize: 12, fontWeight: 700,
                                letterSpacing: '.14em', textTransform: 'uppercase',
                                cursor: loading ? 'not-allowed' : 'pointer',
                                clipPath: 'polygon(0 0,100% 0,100% 70%,96% 100%,0 100%)'
                            }}
                        >
                            {loading ? 'Sending...' : 'Send message'}
                        </button>
                    </form>
                )}

                <p className={jetbrainsMono.className} style={{ fontSize: 12, color: TEXT_DIMMER, marginTop: 32 }}>
                    You can also reach us directly at{' '}
                    <a href="mailto:support@duelai.dev" style={{ color: BLUE }}>support@duelai.dev</a>.
                </p>
            </main>

            <footer style={{ borderTop: `1px solid ${BORDER_SOFT}`, padding: '26px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, maxWidth: 1440, margin: '0 auto' }}>
                <span className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', color: TEXT_DIMMER }}>© {new Date().getFullYear()} CodeDuel. All rights reserved.</span>
                <div className={jetbrainsMono.className} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 20, fontSize: 11, color: TEXT_DIMMER }}>
                    <a href="https://x.com/Duel_with_AI" target="_blank" rel="noopener noreferrer" aria-label="CodeDuel on X" className="cd-social" style={{ color: 'inherit', display: 'flex' }}><XIcon /></a>
                    <a href="https://www.instagram.com/code.duel/" target="_blank" rel="noopener noreferrer" aria-label="CodeDuel on Instagram" className="cd-social" style={{ color: 'inherit', display: 'flex' }}><InstagramIcon /></a>
                    <a href="https://www.tiktok.com/@duel_ai" target="_blank" rel="noopener noreferrer" aria-label="CodeDuel on TikTok" className="cd-social" style={{ color: 'inherit', display: 'flex' }}><TikTokIcon /></a>
                    <Link href="/contact" className="cd-social" style={{ color: 'inherit', textDecoration: 'none' }}>Contact</Link>
                    <Link href="/privacy" className="cd-social" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy</Link>
                    <Link href="/terms" className="cd-social" style={{ color: 'inherit', textDecoration: 'none' }}>Terms</Link>
                </div>
            </footer>
        </div>
    );
}
