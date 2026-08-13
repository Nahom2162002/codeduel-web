'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { JetBrains_Mono, Chakra_Petch } from 'next/font/google';
import UserMenu from '../components/UserMenu';

const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });
const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });

const BLUE = 'oklch(75% 0.15 220)';
const ORANGE = 'oklch(75% 0.15 55)';
const BLUE_BG = 'oklch(75% 0.15 220 / 0.18)';

const BG = 'oklch(9% 0.02 260)';
const PANEL = 'oklch(13.5% 0.02 260)';
const CARD = 'oklch(16% 0.02 260)';
const BORDER = 'oklch(26% 0.02 260)';
const BORDER_SOFT = 'oklch(20% 0.02 260)';
const TEXT_DIM = 'oklch(62% 0.02 260)';
const TEXT_DIMMER = 'oklch(45% 0.02 260)';

interface Entry {
    rank: number;
    username: string;
    plan: string;
    eloRating: number;
    eloChange?: number;
    wins: number;
    losses: number;
    draws: number;
    totalDuels: number;
}

interface You { rank: number; username: string; eloRating: number; totalDuels: number; }
interface Me { username: string; plan: string; hasHadTrial?: boolean; isTrialing?: boolean; }
type Window_ = 'all' | 'week';

function DuelIcon({ size = 28 }: { size?: number }) {
    return (
        <svg width={size} height={size * (24 / 32)} viewBox="0 0 32 24" fill="none">
            <path d="M4 4L14 12L4 20" stroke={BLUE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M28 4L18 12L28 20" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

export default function LeaderboardClient() {
    const [leaderboard, setLeaderboard] = useState<Entry[]>([]);
    const [you, setYou] = useState<You | null>(null);
    const [totalRanked, setTotalRanked] = useState(0);
    const [me, setMe] = useState<Me | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [win, setWin] = useState<Window_>('all');

    useEffect(() => {
        const token = localStorage.getItem('token');
        setLoading(true);

        fetch(`/api/leaderboard?window=${win}`, {
            headers: token ? { authorization: `Bearer ${token}` } : {}
        })
            .then(res => res.json())
            .then(data => {
                if (data.error) {
                    setError(data.error);
                } else {
                    setLeaderboard(data.leaderboard || []);
                    setYou(data.you || null);
                    setTotalRanked(data.totalRanked || 0);
                }
                setLoading(false);
            })
            .catch(() => { setError('Failed to load leaderboard'); setLoading(false); });

        if (token && !me) {
            fetch('/api/user/me', { headers: { authorization: `Bearer ${token}` } })
                .then(res => res.json())
                .then(data => { if (data.username) setMe(data); })
                .catch(() => {});
        }
    }, [win]);

    const cdStyles = `
        @keyframes cdBootIn { from { opacity: 0; transform: translateX(-6px); } to { opacity: 1; transform: none; } }
        .cd-nav-link { transition: color .15s; }
        .cd-nav-link:hover { color: oklch(92% 0.01 260) !important; }
        .cd-filter:hover { border-color: ${BLUE} !important; color: oklch(96% 0.01 260) !important; }
        .cd-row:hover { background: ${CARD} !important; }
        @media (max-width: 900px) {
            .cd-page .cd-hero { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 768px) {
            .cd-page nav { padding: 16px 20px !important; flex-wrap: wrap !important; row-gap: 12px !important; }
            .cd-page .cd-nav-left { gap: 20px !important; row-gap: 10px !important; flex-wrap: wrap !important; }
            .cd-page .cd-nav-links { gap: 16px !important; font-size: 11px !important; }
            .cd-page section, .cd-page footer { padding-left: 20px !important; padding-right: 20px !important; }
            .cd-page .cd-row { grid-template-columns: 60px 1fr 90px !important; }
            .cd-page .cd-hide-mobile { display: none !important; }
        }
    `;

    const inTop = you && leaderboard.some(e => e.username === you.username);

    return (
        <div className={`${chakraPetch.className} cd-page`} style={{
            minHeight: '100vh',
            background: BG,
            backgroundImage: `linear-gradient(${BORDER_SOFT} 1px,transparent 1px),linear-gradient(90deg,${BORDER_SOFT} 1px,transparent 1px)`,
            backgroundSize: '56px 56px',
            color: 'oklch(96% 0.01 260)'
        }}>
            <style>{cdStyles}</style>

            <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 40px', maxWidth: 1440, margin: '0 auto', borderBottom: `1px solid ${BORDER_SOFT}` }}>
                <div className="cd-nav-left" style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
                    <Link href={me ? '/problems' : '/'} style={{
                        display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: 20,
                        letterSpacing: '-0.02em', textDecoration: 'none', color: 'oklch(96% 0.01 260)'
                    }}>
                        <DuelIcon />
                        <span className={chakraPetch.className}>CodeDuel</span>
                    </Link>
                    {me && (
                        <div className={`${jetbrainsMono.className} cd-nav-links`} style={{ display: 'flex', alignItems: 'center', gap: 26, fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase' }}>
                            <Link href="/problems" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Problems</Link>
                            <Link href="/dashboard" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Dashboard</Link>
                            <Link href="/practice" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Practice</Link>
                            <Link href="/drills" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Drills</Link>
                            <Link href="/flashcards" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Flashcards</Link>
                            <Link href="/review" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Code Review</Link>
                            <Link href="/rules" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Rules</Link>
                            <Link href="/leaderboard" className="cd-nav-link" style={{ color: 'oklch(96% 0.01 260)', textDecoration: 'none', borderBottom: `2px solid ${BLUE}`, paddingBottom: 4 }}>Leaderboard</Link>
                        </div>
                    )}
                </div>
                {me ? (
                    <UserMenu username={me.username} plan={me.plan} hasHadTrial={me.hasHadTrial} isTrialing={me.isTrialing} />
                ) : (
                    <div className={jetbrainsMono.className} style={{ display: 'flex', alignItems: 'center', gap: 18, fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase' }}>
                        <Link href="/login" style={{ color: 'oklch(96% 0.01 260)', textDecoration: 'none' }}>Log in</Link>
                        <Link href="/register" style={{ background: BLUE, color: 'oklch(9% 0.02 260)', padding: '10px 18px', textDecoration: 'none', fontWeight: 700 }}>
                            Start dueling
                        </Link>
                    </div>
                )}
            </nav>

            <section className="cd-hero" style={{ maxWidth: 1440, margin: '0 auto', padding: '48px 40px 30px', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 380px', gap: 40, alignItems: 'end' }}>
                <div>
                    <div className={jetbrainsMono.className} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, fontSize: 11, letterSpacing: '.26em', textTransform: 'uppercase', color: BLUE }}>
                        <span style={{ width: 20, height: 1, background: BLUE }} />
                        <span>[ GLOBAL RANKINGS // LIVE ]</span>
                    </div>
                    <h1 style={{ fontSize: 52, fontWeight: 700, margin: '0 0 12px', lineHeight: 1, textTransform: 'uppercase' }}>
                        Standings<span style={{ color: BLUE }}>_</span>
                    </h1>
                    <p className={jetbrainsMono.className} style={{ margin: 0, fontSize: 13, lineHeight: 1.8, color: TEXT_DIM, maxWidth: '58ch' }}>
                        &gt; Ranked by ELO. These operators are currently out-computing the opponent unit.
                    </p>
                </div>

                <div style={{ border: `1px solid ${BORDER}`, background: `linear-gradient(180deg,${CARD},${PANEL})`, padding: '20px 22px', clipPath: 'polygon(0 0,100% 0,100% 86%,94% 100%,0 100%)' }}>
                    <div className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 12 }}>Your position</div>
                    {you ? (
                        <>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, marginBottom: 6 }}>
                                <span className={jetbrainsMono.className} style={{ fontSize: 34, lineHeight: 1, color: BLUE }}>#{you.rank}</span>
                                <span className={jetbrainsMono.className} style={{ fontSize: 12, color: TEXT_DIM }}>of {totalRanked.toLocaleString()} operators</span>
                            </div>
                            <div className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIMMER }}>
                                ELO {you.eloRating}{win === 'week' ? ` · ${you.totalDuels} duel${you.totalDuels === 1 ? '' : 's'} this week` : ''}
                            </div>
                        </>
                    ) : me ? (
                        <>
                            <div className={jetbrainsMono.className} style={{ fontSize: 15, color: TEXT_DIM, marginBottom: 14, lineHeight: 1.6 }}>
                                {win === 'week' ? 'No duels logged this week yet.' : "You haven't been ranked yet."}
                            </div>
                            <Link href="/problems" className={jetbrainsMono.className} style={{
                                display: 'inline-block', background: BLUE, color: 'oklch(9% 0.02 260)', padding: '10px 16px',
                                textDecoration: 'none', fontWeight: 700, fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase'
                            }}>
                                Start a duel →
                            </Link>
                        </>
                    ) : (
                        <>
                            <div className={jetbrainsMono.className} style={{ fontSize: 15, color: TEXT_DIM, marginBottom: 14, lineHeight: 1.6 }}>
                                Sign up free and see where you'd rank.
                            </div>
                            <Link href="/register" className={jetbrainsMono.className} style={{
                                display: 'inline-block', background: BLUE, color: 'oklch(9% 0.02 260)', padding: '10px 16px',
                                textDecoration: 'none', fontWeight: 700, fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase'
                            }}>
                                Start dueling →
                            </Link>
                        </>
                    )}
                </div>
            </section>

            <section style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 20px', display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                <span className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.22em', textTransform: 'uppercase', color: TEXT_DIMMER, marginRight: 8 }}>Window</span>
                {(['all', 'week'] as const).map(w => (
                    <button
                        key={w}
                        onClick={() => setWin(w)}
                        className={`${jetbrainsMono.className} ${win === w ? '' : 'cd-filter'}`}
                        style={{
                            border: `1px solid ${win === w ? BLUE : BORDER}`, background: win === w ? BLUE_BG : PANEL,
                            color: win === w ? 'oklch(96% 0.01 260)' : TEXT_DIM, fontSize: 11, letterSpacing: '.08em',
                            textTransform: 'uppercase', padding: '8px 15px', cursor: 'pointer'
                        }}
                    >
                        {w === 'all' ? 'All time' : 'This week'}
                    </button>
                ))}
            </section>

            <section style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 80px' }}>
                {loading && (
                    <div className={jetbrainsMono.className} style={{ textAlign: 'center', padding: '60px 0', color: TEXT_DIMMER, fontSize: 13 }}>&gt; loading standings…</div>
                )}
                {error && !loading && (
                    <div className={jetbrainsMono.className} style={{ textAlign: 'center', padding: '60px 0', color: ORANGE, fontSize: 13 }}>&gt; {error}</div>
                )}
                {!loading && !error && leaderboard.length === 0 && (
                    <div className={jetbrainsMono.className} style={{ textAlign: 'center', padding: '60px 0', color: TEXT_DIMMER, fontSize: 13 }}>
                        {win === 'week' ? 'No duels completed this week yet.' : 'No duels completed yet — be the first to get ranked.'}
                    </div>
                )}

                {!loading && !error && leaderboard.length > 0 && (
                    <>
                        <div className={`${jetbrainsMono.className} cd-row`} style={{
                            display: 'grid', gridTemplateColumns: '90px minmax(0,1fr) 110px 130px 110px', gap: 20,
                            padding: '0 20px 10px', borderBottom: `1px solid ${BORDER_SOFT}`, fontSize: 9,
                            letterSpacing: '.22em', textTransform: 'uppercase', color: TEXT_DIMMER
                        }}>
                            <span>Node</span><span>Operator</span><span>ELO</span>
                            <span className="cd-hide-mobile">Record</span>
                            <span className="cd-hide-mobile">Win rate</span>
                        </div>

                        {leaderboard.map(entry => {
                            const isYou = you?.username === entry.username;
                            const winRate = entry.totalDuels > 0 ? Math.round((entry.wins / entry.totalDuels) * 100) : 0;
                            const accent = entry.rank === 1 ? ORANGE : entry.rank <= 3 ? BLUE : isYou ? BLUE : BORDER;
                            return (
                                <div
                                    key={entry.username}
                                    className="cd-row"
                                    style={{
                                        display: 'grid', gridTemplateColumns: '90px minmax(0,1fr) 110px 130px 110px', gap: 20,
                                        alignItems: 'center', padding: '15px 20px', borderBottom: `1px solid ${BORDER_SOFT}`,
                                        background: isYou ? BLUE_BG : 'transparent', animation: 'cdBootIn .3s ease both'
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                        <div style={{ width: 3, height: 32, background: accent }} />
                                        <span className={jetbrainsMono.className} style={{ fontSize: 14, color: accent }}>#{String(entry.rank).padStart(3, '0')}</span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                                        <div className={jetbrainsMono.className} style={{ width: 28, height: 28, background: 'oklch(11% 0.02 260)', border: `1px solid ${BORDER}`, display: 'grid', placeItems: 'center', fontSize: 10, color: TEXT_DIM, clipPath: 'polygon(0 0,100% 0,100% 72%,72% 100%,0 100%)', flexShrink: 0 }}>
                                            {entry.username.slice(0, 2).toUpperCase()}
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                                            <span style={{ fontSize: 15, fontWeight: 600, color: 'oklch(93% 0.01 260)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entry.username}</span>
                                            {isYou && <span className={jetbrainsMono.className} style={{ fontSize: 11, color: BLUE, flexShrink: 0 }}>(you)</span>}
                                            {entry.plan === 'pro' && (
                                                <span className={jetbrainsMono.className} style={{ fontSize: 9, fontWeight: 700, padding: '2px 7px', background: BLUE, color: 'oklch(9% 0.02 260)', flexShrink: 0 }}>PRO</span>
                                            )}
                                        </div>
                                    </div>
                                    <span className={jetbrainsMono.className} style={{ fontSize: 14, color: 'oklch(93% 0.01 260)' }}>
                                        {entry.eloRating}{win === 'week' && typeof entry.eloChange === 'number' ? <span style={{ color: entry.eloChange >= 0 ? BLUE : ORANGE, fontSize: 11 }}> {entry.eloChange >= 0 ? '▲' : '▼'}{Math.abs(entry.eloChange)}</span> : null}
                                    </span>
                                    <span className={`${jetbrainsMono.className} cd-hide-mobile`} style={{ fontSize: 12, color: TEXT_DIM }}>{entry.wins}-{entry.losses}-{entry.draws}</span>
                                    <div className="cd-hide-mobile" style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                                        <span className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIM }}>{winRate}%</span>
                                        <div style={{ height: 4, background: 'oklch(11% 0.02 260)', border: `1px solid ${BORDER_SOFT}`, padding: 1 }}>
                                            <div style={{ height: '100%', width: `${winRate}%`, background: `repeating-linear-gradient(90deg,${BLUE} 0 4px,oklch(11% 0.02 260) 4px 6px)` }} />
                                        </div>
                                    </div>
                                </div>
                            );
                        })}

                        <p className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIMMER, textAlign: 'center', margin: '20px 0 0' }}>
                            Showing top {leaderboard.length} of {totalRanked.toLocaleString()} ranked operators · updates after every duel
                        </p>
                    </>
                )}

                <div className={jetbrainsMono.className} style={{ display: 'flex', justifyContent: 'center', gap: 24, marginTop: 40, fontSize: 11, color: TEXT_DIMMER }}>
                    <Link href="/privacy" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy Policy</Link>
                    <Link href="/terms" style={{ color: 'inherit', textDecoration: 'none' }}>Terms of Service</Link>
                </div>
            </section>
        </div>
    );
}
