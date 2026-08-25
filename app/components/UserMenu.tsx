'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Chakra_Petch, JetBrains_Mono } from 'next/font/google';
import UpgradeBanner from './UpgradeBanner';
import { ThemeToggle } from './ThemeProvider';
import posthog from 'posthog-js';

const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });

const BLUE = 'oklch(75% 0.15 220)';
const BG = 'var(--cd-bg)';
const PANEL = 'var(--cd-panel)';
const CARD = 'var(--cd-card)';
const BORDER = 'var(--cd-border)';
const TEXT_DIM = 'var(--cd-text-dim)';

interface UserMenuProps {
    username: string;
    plan: string;
}

export default function UserMenu({ username, plan }: UserMenuProps) {
    const [open, setOpen] = useState(false);
    const [showUpgrade, setShowUpgrade] = useState(false);
    const router = useRouter();
    const isPro = plan === 'pro';

    const handleLogout = () => {
        localStorage.removeItem('token');
        posthog.reset();
        router.push('/login');
    };

    const handleUpgradeClick = () => {
        setOpen(false);
        setShowUpgrade(true);
        posthog.capture('upgrade_clicked', {
            source: 'navbar'
        });
    };

    const itemStyle: React.CSSProperties = {
        display: 'block',
        width: '100%',
        boxSizing: 'border-box',
        textAlign: 'left',
        padding: '10px 12px',
        border: 'none',
        background: 'transparent',
        color: TEXT_DIM,
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: '.1em',
        textTransform: 'uppercase',
        textDecoration: 'none',
        cursor: 'pointer'
    };

    return (
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12 }}>
            <ThemeToggle jetbrainsMono={jetbrainsMono.className} textDim={TEXT_DIM} border={BORDER} blue={BLUE} />

            <span className={jetbrainsMono.className} style={{
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: '.16em',
                padding: '4px 9px',
                border: `1px solid ${isPro ? BLUE : BORDER}`,
                color: isPro ? BLUE : TEXT_DIM
            }}>
                {isPro ? 'PRO' : 'FREE'}
            </span>

            <div
                onClick={() => setOpen(o => !o)}
                className={chakraPetch.className}
                style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7, fontSize: 15, fontWeight: 600, color: 'var(--cd-text)', userSelect: 'none' }}
            >
                {username}
                <span className={jetbrainsMono.className} style={{ fontSize: 10, color: TEXT_DIM, transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.15s' }}>▾</span>
            </div>

            {open && (
                <>
                    <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 99 }} />
                    <div style={{
                        position: 'absolute', top: 36, right: 0, width: 220,
                        background: `linear-gradient(180deg,${CARD},${PANEL})`, border: `1px solid ${BORDER}`,
                        padding: 8, zIndex: 100,
                        clipPath: 'polygon(0 0,100% 0,100% 94%,95% 100%,0 100%)',
                        boxShadow: '0 12px 32px oklch(0% 0 0 / 0.5)'
                    }}>
                        {!isPro && (
                            <>
                                <button onClick={handleUpgradeClick} className={`${jetbrainsMono.className} cd-menu-item`} style={itemStyle}>
                                    Upgrade to Pro
                                </button>
                                <div style={{ height: 1, background: BORDER, margin: '6px 4px' }} />
                            </>
                        )}

                        <button onClick={handleLogout} className={`${jetbrainsMono.className} cd-menu-item`} style={itemStyle}>
                            Log out
                        </button>
                    </div>
                </>
            )}

            <style>{`
                .cd-menu-item:hover:not(:disabled) { background: ${BG} !important; color: var(--cd-text) !important; }
            `}</style>

            {showUpgrade && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(0,0,0,0.85)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000,
                    padding: 24
                }}>
                    <UpgradeBanner reason="general" onClose={() => setShowUpgrade(false)} />
                </div>
            )}
        </div>
    );
}
