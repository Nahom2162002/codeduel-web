'use client';
import { useState, useEffect } from 'react';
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
    const [rivalName, setRivalName] = useState<string | null>(null);
    const [editingRival, setEditingRival] = useState(false);
    const [rivalInput, setRivalInput] = useState('');
    const [savingRival, setSavingRival] = useState(false);
    const router = useRouter();
    const isPro = plan === 'pro';

    // Self-fetched rather than threaded through as a prop — this menu is
    // rendered from nine different pages, and most of them don't otherwise
    // need rivalName, so pulling it here keeps all of them untouched.
    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) return;
        fetch('/api/user/settings', { headers: { authorization: `Bearer ${token}` } })
            .then(res => res.json())
            .then(data => { if (typeof data.rivalName !== 'undefined') setRivalName(data.rivalName); })
            .catch(() => {});
    }, []);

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

    const startEditingRival = () => {
        setRivalInput(rivalName || '');
        setEditingRival(true);
    };

    const saveRivalName = async () => {
        setSavingRival(true);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch('/api/user/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
                body: JSON.stringify({ rivalName: rivalInput })
            });
            const data = await res.json();
            if (res.ok) {
                setRivalName(data.rivalName ?? null);
                setEditingRival(false);
            }
        } catch {
            // Cosmetic setting — leave editing open so the player can retry.
        } finally {
            setSavingRival(false);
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
                        position: 'absolute', top: 36, right: 0, width: 240,
                        background: `linear-gradient(180deg,${CARD},${PANEL})`, border: `1px solid ${BORDER}`,
                        padding: 8, zIndex: 100,
                        clipPath: 'polygon(0 0,100% 0,100% 94%,95% 100%,0 100%)',
                        boxShadow: '0 12px 32px oklch(0% 0 0 / 0.5)'
                    }}>
                        {editingRival ? (
                            <div style={{ padding: '6px 4px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <span className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.1em', textTransform: 'uppercase', color: TEXT_DIM }}>
                                    Rename your rival
                                </span>
                                <input
                                    autoFocus
                                    value={rivalInput}
                                    onChange={e => setRivalInput(e.target.value)}
                                    onKeyDown={e => { if (e.key === 'Enter') saveRivalName(); if (e.key === 'Escape') setEditingRival(false); }}
                                    placeholder="Rival"
                                    maxLength={24}
                                    style={{ background: BG, border: `1px solid ${BORDER}`, color: 'var(--cd-text)', padding: '7px 9px', fontSize: 12, fontFamily: jetbrainsMono.style.fontFamily, width: '100%', boxSizing: 'border-box' }}
                                />
                                <div style={{ display: 'flex', gap: 6 }}>
                                    <button onClick={saveRivalName} disabled={savingRival} className={jetbrainsMono.className} style={{ flex: 1, border: 'none', background: BLUE, color: 'var(--cd-bg)', padding: '7px 0', fontSize: 10.5, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', cursor: 'pointer' }}>
                                        Save
                                    </button>
                                    <button onClick={() => setEditingRival(false)} className={jetbrainsMono.className} style={{ border: 'none', background: 'transparent', color: TEXT_DIM, padding: '7px 10px', fontSize: 10.5, cursor: 'pointer' }}>
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <button onClick={startEditingRival} className={`${jetbrainsMono.className} cd-menu-item`} style={itemStyle}>
                                {`Rename rival (${rivalName || 'Rival'})`}
                            </button>
                        )}
                        <div style={{ height: 1, background: BORDER, margin: '6px 4px' }} />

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
