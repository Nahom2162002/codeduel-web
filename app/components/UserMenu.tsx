'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Chakra_Petch, JetBrains_Mono } from 'next/font/google';
import UpgradeBanner from './UpgradeBanner';
import posthog from 'posthog-js';

const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });

const BLUE = 'oklch(75% 0.15 220)';
const ORANGE = 'oklch(75% 0.15 55)';
const BG = 'oklch(9% 0.02 260)';
const PANEL = 'oklch(13.5% 0.02 260)';
const CARD = 'oklch(16% 0.02 260)';
const BORDER = 'oklch(26% 0.02 260)';
const TEXT_DIM = 'oklch(62% 0.02 260)';

interface UserMenuProps {
    username: string;
    plan: string;
    hasHadTrial?: boolean;
    isTrialing?: boolean;
}

export default function UserMenu({ username, plan, hasHadTrial = false, isTrialing = false }: UserMenuProps) {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [showUpgrade, setShowUpgrade] = useState(false);
    const router = useRouter();
    const isPro = plan === 'pro';

    // If the user navigates back from Stripe via the browser's back button, the
    // page can be restored from bfcache with `loading` frozen mid-request.
    useEffect(() => {
        const handlePageShow = (e: PageTransitionEvent) => {
            if (e.persisted) setLoading(false);
        };
        window.addEventListener('pageshow', handlePageShow);
        return () => window.removeEventListener('pageshow', handlePageShow);
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('token');
        posthog.reset();
        router.push('/login');
    };

    const handlePortal = async () => {
        setLoading(true);
        setError('');
        const token = localStorage.getItem('token');

        try {
            const res = await fetch('/api/stripe/portal', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    authorization: `Bearer ${token}`
                }
            });
            const data = await res.json();
            if (data.url) {
                window.location.href = data.url;
            } else if (data.cancelled) {
                window.location.reload();
            } else {
                setError(data.error || 'Something went wrong. Please try again.');
                setLoading(false);
            }
        } catch {
            setError('Connection failed. Please try again.');
            setLoading(false);
        }
    };

    const handleMenuClick = () => {
        if (isPro) {
            handlePortal();
        } else {
            setOpen(false);
            setShowUpgrade(true);
            posthog.capture('upgrade_clicked', {
                source: 'navbar'
            });
        }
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
                style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7, fontSize: 15, fontWeight: 600, color: 'oklch(92% 0.01 260)', userSelect: 'none' }}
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
                        <button onClick={handleMenuClick} disabled={loading} className={`${jetbrainsMono.className} cd-menu-item`} style={{ ...itemStyle, cursor: loading ? 'not-allowed' : 'pointer' }}>
                            {loading ? 'Loading...' : isPro ? (isTrialing ? 'Cancel Trial' : 'Manage Subscription') : 'Upgrade to Pro'}
                        </button>

                        {error && (
                            <p className={jetbrainsMono.className} style={{ color: ORANGE, fontSize: 11, lineHeight: 1.5, margin: '0 4px 6px', padding: '0 8px' }}>
                                {error}
                            </p>
                        )}

                        {isPro && (
                            <Link href="/dashboard" onClick={() => setOpen(false)} className={`${jetbrainsMono.className} cd-menu-item`} style={itemStyle}>
                                Dashboard
                            </Link>
                        )}

                        <div style={{ height: 1, background: BORDER, margin: '6px 4px' }} />

                        <button onClick={handleLogout} className={`${jetbrainsMono.className} cd-menu-item`} style={itemStyle}>
                            Log out
                        </button>
                    </div>
                </>
            )}

            <style>{`
                .cd-menu-item:hover:not(:disabled) { background: ${BG} !important; color: oklch(96% 0.01 260) !important; }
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
                    <UpgradeBanner hasHadTrial={hasHadTrial} reason="general" onClose={() => setShowUpgrade(false)} />
                </div>
            )}
        </div>
    );
}
