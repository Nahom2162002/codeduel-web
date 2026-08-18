'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { JetBrains_Mono, Chakra_Petch } from 'next/font/google';
import UserMenu from '../../components/UserMenu';
import UpgradeBanner from '../../components/UpgradeBanner';

const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });
const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });

const BLUE = 'oklch(75% 0.15 220)';
const ORANGE = 'oklch(75% 0.15 55)';
const BLUE_BG = 'oklch(75% 0.15 220 / 0.18)';
const ORANGE_BG = 'oklch(75% 0.15 55 / 0.18)';
const NEUTRAL_BG = 'oklch(40% 0.02 260 / 0.4)';
const NEUTRAL = 'oklch(85% 0.02 260)';

const BG = 'oklch(9% 0.02 260)';
const PANEL = 'oklch(13.5% 0.02 260)';
const BORDER = 'oklch(26% 0.02 260)';
const BORDER_SOFT = 'oklch(20% 0.02 260)';
const TEXT_DIM = 'oklch(62% 0.02 260)';
const TEXT_DIMMER = 'oklch(45% 0.02 260)';

interface DuelRow {
    _id: string;
    result: 'win' | 'loss' | 'draw';
    userScore: number;
    aiScore: number;
    eloChange: number;
    completedAt: string;
    language: string;
    pace?: 'slow' | 'average' | 'fast';
    problemId: { title: string; difficulty: string; category: string } | null;
}

interface Me {
    username: string;
    plan: string;
    hasHadTrial?: boolean;
    isTrialing?: boolean;
}

function DuelIcon({ size = 28 }: { size?: number }) {
    return (
        <svg width={size} height={size * (24 / 32)} viewBox="0 0 32 24" fill="none">
            <path d="M4 4L14 12L4 20" stroke={BLUE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M28 4L18 12L28 20" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function timeAgo(iso: string): string {
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d ago`;
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function diffColors(d: string) {
    if (d === 'easy') return { bg: BLUE_BG, color: BLUE };
    if (d === 'hard') return { bg: ORANGE_BG, color: ORANGE };
    return { bg: NEUTRAL_BG, color: NEUTRAL };
}

const PAGE_SIZE = 20;

export default function DuelHistoryPage() {
    const [me, setMe] = useState<Me | null>(null);
    const [duels, setDuels] = useState<DuelRow[] | null>(null);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [requiresPro, setRequiresPro] = useState(false);
    const [error, setError] = useState('');
    const router = useRouter();

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) { router.push('/login'); return; }

        fetch('/api/user/me', { headers: { authorization: `Bearer ${token}` } })
            .then(res => res.json())
            .then(data => {
                if (!data.username) return;
                setMe(data);
                // Same boundary as the dashboard itself — the full combat log
                // is an extension of it, not a separately-gated feature.
                if (data.plan !== 'pro') { setRequiresPro(true); setLoading(false); }
            })
            .catch(() => {});
    }, []);

    useEffect(() => {
        if (!me || me.plan !== 'pro') return;
        const token = localStorage.getItem('token');
        setLoading(true);
        fetch(`/api/duels?page=${page}&pageSize=${PAGE_SIZE}`, { headers: { authorization: `Bearer ${token}` } })
            .then(res => res.json())
            .then(data => {
                if (data.error) { setError(data.error); setLoading(false); return; }
                setDuels(data.duels);
                setTotal(data.total);
                setLoading(false);
            })
            .catch(() => { setError('Failed to load duel history'); setLoading(false); });
    }, [me, page]);

    const pageStyle: React.CSSProperties = {
        minHeight: '100vh',
        background: BG,
        backgroundImage: `linear-gradient(${BORDER_SOFT} 1px,transparent 1px),linear-gradient(90deg,${BORDER_SOFT} 1px,transparent 1px)`,
        backgroundSize: '56px 56px',
        color: 'oklch(96% 0.01 260)'
    };

    const cdStyles = `
        @keyframes cdBlink { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }
        .cd-nav-link { transition: color .15s; }
        .cd-nav-link:hover { color: oklch(92% 0.01 260) !important; }
        .cd-row { transition: background .15s; }
        .cd-row:hover { background: ${PANEL}; }
        .cd-page-btn { transition: border-color .15s, color .15s; }
        .cd-page-btn:hover:not(:disabled) { border-color: ${BLUE} !important; color: oklch(96% 0.01 260) !important; }
        .cd-page-btn:disabled { opacity: .4; cursor: default !important; }
        @media (max-width: 768px) {
            .cd-page nav { padding: 16px 20px !important; flex-wrap: wrap !important; row-gap: 12px !important; }
            .cd-page .cd-nav-left { gap: 20px !important; row-gap: 10px !important; flex-wrap: wrap !important; }
            .cd-page .cd-nav-links { gap: 16px !important; font-size: 11px !important; }
            .cd-page main { padding-left: 20px !important; padding-right: 20px !important; }
            .cd-history-row { grid-template-columns: 48px minmax(0,1fr) auto !important; gap: 10px !important; }
            .cd-history-row .cd-hide-mobile { display: none !important; }
        }
    `;

    const nav = (
        <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 40px', maxWidth: 1440, margin: '0 auto', borderBottom: `1px solid ${BORDER_SOFT}` }}>
            <div className="cd-nav-left" style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
                <Link href="/problems" style={{
                    display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: 20,
                    letterSpacing: '-0.02em', textDecoration: 'none', color: 'oklch(96% 0.01 260)'
                }}>
                    <DuelIcon />
                    <span className={chakraPetch.className}>CodeDuel</span>
                </Link>
                <div className={`${jetbrainsMono.className} cd-nav-links`} style={{ display: 'flex', alignItems: 'center', gap: 26, fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase' }}>
                    <Link href="/problems" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Problems</Link>
                    <Link href="/dashboard" className="cd-nav-link" style={{ color: 'oklch(96% 0.01 260)', textDecoration: 'none', borderBottom: `2px solid ${BLUE}`, paddingBottom: 4 }}>Dashboard</Link>
                    <Link href="/practice" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Practice</Link>
                    <Link href="/leaderboard" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Leaderboard</Link>
                </div>
            </div>
            {me && <UserMenu username={me.username} plan={me.plan} hasHadTrial={me.hasHadTrial} isTrialing={me.isTrialing} />}
        </nav>
    );

    if (requiresPro) return (
        <div className={`${chakraPetch.className} cd-page`} style={pageStyle}>
            <style>{cdStyles}</style>
            {nav}
            <main style={{ maxWidth: 1120, margin: '0 auto', padding: '80px 24px' }}>
                <UpgradeBanner hasHadTrial={me?.hasHadTrial} reason="dashboard" />
            </main>
        </div>
    );

    if (error) return (
        <div className={`${chakraPetch.className} cd-page`} style={{ ...pageStyle, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className={jetbrainsMono.className} style={{ fontSize: 13, color: ORANGE }}>&gt; {error}</span>
        </div>
    );

    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    return (
        <div className={`${chakraPetch.className} cd-page`} style={pageStyle}>
            <style>{cdStyles}</style>
            {nav}
            <main style={{ maxWidth: 1120, margin: '0 auto', padding: '40px 40px 80px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
                    <div>
                        <Link href="/dashboard" className={jetbrainsMono.className} style={{ display: 'block', fontSize: 12, color: TEXT_DIM, textDecoration: 'none', marginBottom: 10 }}>← Back to Dashboard</Link>
                        <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: BLUE, marginBottom: 8 }}>Full Combat Log</div>
                        <h1 style={{ fontSize: 32, fontWeight: 700, margin: 0, textTransform: 'uppercase' }}>Duel history<span style={{ color: BLUE }}>_</span></h1>
                    </div>
                    {total > 0 && (
                        <span className={jetbrainsMono.className} style={{ fontSize: 12, color: TEXT_DIMMER }}>{total} duel{total === 1 ? '' : 's'} total</span>
                    )}
                </div>

                <div style={{ border: `1px solid ${BORDER}`, background: PANEL, opacity: loading ? 0.5 : 1, transition: 'opacity .15s' }}>
                    {!duels || duels.length === 0 ? (
                        <div className={jetbrainsMono.className} style={{ textAlign: 'center', padding: '40px 0', color: TEXT_DIMMER, fontSize: 13 }}>
                            {loading ? 'Loading…' : (
                                <>No duels yet — <Link href="/problems" style={{ color: BLUE }}>start your first duel</Link></>
                            )}
                        </div>
                    ) : (
                        duels.map(duel => {
                            const bg = duel.result === 'win' ? BLUE_BG : duel.result === 'loss' ? ORANGE_BG : NEUTRAL_BG;
                            const fg = duel.result === 'win' ? BLUE : duel.result === 'loss' ? ORANGE : NEUTRAL;
                            const diffBadge = duel.problemId ? diffColors(duel.problemId.difficulty) : null;
                            return (
                                <Link key={duel._id} href={`/results/${duel._id}`} className="cd-row cd-history-row" style={{
                                    display: 'grid', gridTemplateColumns: '64px minmax(140px,1fr) auto auto auto auto', gap: 14, alignItems: 'center',
                                    padding: '15px 20px', borderBottom: `1px solid ${BORDER_SOFT}`, textDecoration: 'none', color: 'inherit'
                                }}>
                                    <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.1em', textTransform: 'uppercase', padding: '4px 6px', textAlign: 'center', background: bg, color: fg }}>
                                        {duel.result === 'win' ? 'Win' : duel.result === 'loss' ? 'Loss' : 'Draw'}
                                    </span>
                                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                                        <span className={chakraPetch.className} style={{ fontSize: 14.5, fontWeight: 600, color: 'oklch(93% 0.01 260)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {duel.problemId?.title || 'Unknown Problem'}
                                        </span>
                                        {diffBadge && (
                                            <span className={`${jetbrainsMono.className} cd-hide-mobile`} style={{ fontSize: 9, letterSpacing: '.08em', textTransform: 'uppercase', padding: '2px 6px', background: diffBadge.bg, color: diffBadge.color, flexShrink: 0 }}>
                                                {duel.problemId!.difficulty}
                                            </span>
                                        )}
                                    </span>
                                    <span className={`${jetbrainsMono.className} cd-hide-mobile`} style={{ fontSize: 11, color: TEXT_DIMMER, textTransform: 'capitalize', whiteSpace: 'nowrap' }}>{duel.pace || 'slow'} pace</span>
                                    <span className={`${jetbrainsMono.className} cd-hide-mobile`} style={{ fontSize: 11, color: TEXT_DIM, whiteSpace: 'nowrap' }}>{duel.userScore} – {duel.aiScore}</span>
                                    <span className={`${jetbrainsMono.className} cd-hide-mobile`} style={{ fontSize: 11, color: TEXT_DIMMER, whiteSpace: 'nowrap' }}>{timeAgo(duel.completedAt)}</span>
                                    <span className={jetbrainsMono.className} style={{ fontSize: 11, textAlign: 'right', whiteSpace: 'nowrap', minWidth: 40, color: duel.eloChange < 0 ? ORANGE : BLUE }}>
                                        {duel.eloChange >= 0 ? '+' : ''}{duel.eloChange}
                                    </span>
                                </Link>
                            );
                        })
                    )}
                </div>

                {totalPages > 1 && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, marginTop: 24 }}>
                        <button
                            onClick={() => setPage(p => Math.max(1, p - 1))}
                            disabled={page <= 1 || loading}
                            className={`${jetbrainsMono.className} cd-page-btn`}
                            style={{
                                border: `1px solid ${BORDER}`, background: 'transparent', color: TEXT_DIM, fontSize: 11, fontWeight: 700,
                                letterSpacing: '.1em', textTransform: 'uppercase', padding: '10px 18px', cursor: 'pointer'
                            }}
                        >
                            ← Prev
                        </button>
                        <span className={jetbrainsMono.className} style={{ fontSize: 11.5, color: TEXT_DIMMER }}>Page {page} of {totalPages}</span>
                        <button
                            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                            disabled={page >= totalPages || loading}
                            className={`${jetbrainsMono.className} cd-page-btn`}
                            style={{
                                border: `1px solid ${BORDER}`, background: 'transparent', color: TEXT_DIM, fontSize: 11, fontWeight: 700,
                                letterSpacing: '.1em', textTransform: 'uppercase', padding: '10px 18px', cursor: 'pointer'
                            }}
                        >
                            Next →
                        </button>
                    </div>
                )}
            </main>
        </div>
    );
}
