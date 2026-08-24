'use client';
import { useEffect } from 'react';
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

export default function SuccessPage() {
    const router = useRouter();

    useEffect(() => {
        const timer = setTimeout(() => router.push('/problems'), 5000);
        return () => clearTimeout(timer);
    }, []);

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
                @media (max-width: 480px) {
                    .auth-page nav { padding-left: 20px !important; padding-right: 20px !important; }
                    .auth-page main { padding: 24px 16px !important; }
                    .auth-page .auth-card { padding: 28px 22px !important; }
                    .auth-page footer { padding-left: 20px !important; padding-right: 20px !important; }
                }
            `}</style>
            <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 48px', maxWidth: 1280, margin: '0 auto', width: '100%', boxSizing: 'border-box', borderBottom: `1px solid ${BORDER_SOFT}` }}>
                <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: 20, letterSpacing: '-0.02em', textDecoration: 'none', color: 'var(--cd-text)' }}>
                    <DuelIcon />
                    <span className={chakraPetch.className}>CodeDuel</span>
                </Link>
                <ThemeToggle jetbrainsMono={jetbrainsMono.className} textDim={TEXT_DIM} border={BORDER} blue={BLUE} />
            </nav>

            <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 24px' }}>
                <div className="auth-card" style={{
                    width: '100%', maxWidth: 460,
                    background: `linear-gradient(180deg, ${CARD}, ${PANEL})`,
                    border: `1px solid ${BLUE}`,
                    padding: 40, textAlign: 'center', position: 'relative',
                    clipPath: 'polygon(0 0,100% 0,100% 92%,94% 100%,0 100%)'
                }}>
                    <p style={{ fontSize: 56, margin: '0 0 16px' }}>🏆</p>
                    <h1 style={{ fontSize: 26, fontWeight: 700, color: BLUE, margin: '0 0 12px', letterSpacing: '-0.02em' }}>
                        Welcome to CodeDuel Pro!
                    </h1>
                    <p style={{ color: 'var(--cd-text-soft)', fontSize: 15, lineHeight: 1.7, margin: '0 0 32px' }}>
                        Your Pro access is now active. You have unlimited duels, all problem categories, ELO tracking, and full dashboard access.
                    </p>
                    <div className={jetbrainsMono.className} style={{
                        background: PANEL, border: `1px solid ${BORDER}`,
                        padding: 16, marginBottom: 32, fontSize: 13, color: TEXT_DIM
                    }}>
                        Redirecting to problems in 5 seconds...
                    </div>
                    <Link
                        href="/problems"
                        className={jetbrainsMono.className}
                        style={{
                            display: 'block', padding: '14px 20px', border: 'none', background: BLUE,
                            color: 'var(--cd-card-alt)', fontSize: 13, fontWeight: 700, letterSpacing: '.12em',
                            textTransform: 'uppercase', textDecoration: 'none',
                            clipPath: 'polygon(0 0,100% 0,100% 68%,94% 100%,0 100%)'
                        }}
                    >
                        Start Dueling
                    </Link>
                </div>
            </main>

            <footer style={{
                borderTop: `1px solid ${BORDER_SOFT}`, padding: '24px 48px', maxWidth: 1280, margin: '0 auto',
                width: '100%', boxSizing: 'border-box', textAlign: 'center'
            }}>
                <div className={jetbrainsMono.className} style={{ fontSize: 12, color: TEXT_DIMMER }}>
                    © {new Date().getFullYear()} CodeDuel. All rights reserved.
                </div>
            </footer>
        </div>
    );
}
