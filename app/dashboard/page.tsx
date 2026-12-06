'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Space_Grotesk, JetBrains_Mono, Chakra_Petch } from 'next/font/google';
import UserMenu from '../components/UserMenu';
import UpgradeBanner from '../components/UpgradeBanner';
import { getRivalryTitle, getStreakBadge } from '../../lib/rivalryTitles';

const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], weight: ['500', '600', '700'] });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });
const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });

const BLUE = 'oklch(75% 0.15 220)';
const ORANGE = 'oklch(75% 0.15 55)';
const BLUE_BG = 'oklch(75% 0.15 220 / 0.18)';
const ORANGE_BG = 'oklch(75% 0.15 55 / 0.18)';
const NEUTRAL_BG = 'var(--cd-neutral-bg)';
const NEUTRAL = 'var(--cd-text-soft)';

// Darker "control deck" surfaces layered on the same brand hue (260), used only
// for this page's terminal aesthetic — the rest of the app keeps the lighter surfaces.
const BG = 'var(--cd-bg)';
const PANEL = 'var(--cd-panel)';
const CARD = 'var(--cd-card)';
const BORDER = 'var(--cd-border)';
const BORDER_SOFT = 'var(--cd-border-soft)';
const TEXT_DIM = 'var(--cd-text-dim)';
const TEXT_DIMMER = 'var(--cd-text-dimmer)';
const ACTIVITY_LEVELS = ['var(--cd-card-alt)', 'var(--cd-heat-1)', 'var(--cd-heat-2)', 'var(--cd-heat-3)', BLUE];

interface Stats {
    stats: {
        wins: number;
        losses: number;
        draws: number;
        currentStreak: number;
        bestStreak: number;
        totalDuels: number;
        eloRating: number;
    };
    categoryStats: Record<string, { wins: number; losses: number; draws: number }>;
    difficultyStats: Record<string, { wins: number; total: number }>;
    last7Days: { date: string; duels: number; wins: number }[];
    weakCategories: string[];
    strongCategories: string[];
    recentDuels: {
        _id: string;
        result: 'win' | 'loss' | 'draw';
        userScore: number;
        aiScore: number;
        eloChange: number;
        completedAt: string;
        language: string;
        problemId: { title: string; difficulty: string; category: string };
    }[];
}

interface Me {
    username: string;
    plan: string;
    rivalName: string | null;
}

const CATEGORY_LABELS: Record<string, string> = {
    arrays: 'Arrays',
    strings: 'Strings',
    trees: 'Trees',
    graphs: 'Graphs',
    'dynamic-programming': 'Dynamic Programming',
    'system-design': 'System Design',
    'binary-search': 'Binary Search',
    stacks: 'Stacks & Queues',
    greedy: 'Greedy',
    'bit-manipulation': 'Bit Manipulation',
    'hash-table': 'Hash Table',
    'two-pointers': 'Two Pointers',
    heap: 'Heap (Priority Queue)',
    'sliding-window': 'Sliding Window',
    matrix: 'Matrix',
    sorting: 'Sorting',
    'union-find': 'Union-Find',
    'topological-sort': 'Topological Sort',
    simulation: 'Simulation',
    counting: 'Counting',
    'shortest-path': 'Shortest Path',
    'number-theory': 'Number Theory',
    bitmask: 'Bitmask',
    recursion: 'Recursion',
    geometry: 'Geometry',
    'divide-and-conquer': 'Divide and Conquer',
    'game-theory': 'Game Theory',
    'linked-list': 'Linked List',
    trie: 'Trie',
    iterator: 'Iterator',
    interactive: 'Interactive',
    concurrency: 'Concurrency',
    queue: 'Queue',
    deque: 'Deque',
    backtracking: 'Backtracking',
    intervals: 'Intervals'
};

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

interface DrillProblem { _id: string; title: string; difficulty: string; completed: boolean; }
interface DrillsToday { problems: DrillProblem[]; allCompleted: boolean; streak: { current: number; best: number }; }

export default function DashboardPage() {
    const [stats, setStats] = useState<Stats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [requiresPro, setRequiresPro] = useState(false);
    const [me, setMe] = useState<Me | null>(null);
    const [drills, setDrills] = useState<DrillsToday | null>(null);
    const [editingRivalName, setEditingRivalName] = useState(false);
    const [rivalNameInput, setRivalNameInput] = useState('');
    const [savingRivalName, setSavingRivalName] = useState(false);
    const router = useRouter();

    const saveRivalName = async (value: string) => {
        setSavingRivalName(true);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch('/api/user/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
                body: JSON.stringify({ rivalName: value })
            });
            const data = await res.json();
            if (res.ok) {
                setMe(prev => prev ? { ...prev, rivalName: data.rivalName ?? null } : prev);
                setEditingRivalName(false);
            }
        } catch {
            // Cosmetic setting — silently leave editing open so the player can retry.
        } finally {
            setSavingRivalName(false);
        }
    };

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) { router.push('/login'); return; }

        Promise.all([
            fetch('/api/user/stats', {
                headers: { authorization: `Bearer ${token}` }
            }).then(res => res.json()),
            fetch('/api/user/me', {
                headers: { authorization: `Bearer ${token}` }
            }).then(res => res.json())
        ]).then(([statsData, userData]) => {
            if (statsData.requiresPro) { setRequiresPro(true); }
            else if (statsData.error) { setError(statsData.error); }
            else { setStats(statsData); }
            if (userData.username) setMe(userData);
            setLoading(false);
        }).catch(() => {
            setError('Failed to load dashboard');
            setLoading(false);
        });

        // Dashboard is already Pro-gated end to end, so no separate check here —
        // a free user never reaches this component (see requiresPro above).
        fetch('/api/drills/today', { headers: { authorization: `Bearer ${token}` } })
            .then(res => res.json())
            .then(data => { if (Array.isArray(data.problems)) setDrills(data); })
            .catch(() => {});
    }, []);

    const pageStyle: React.CSSProperties = {
        minHeight: '100vh',
        background: BG,
        color: 'var(--cd-text)'
    };

    const cdStyles = `
        @keyframes cdBlink { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }
        @keyframes cdScanSweep { from { transform: translateY(-100%); } to { transform: translateY(700%); } }
        @keyframes cdBootIn { from { opacity: 0; transform: translateX(-6px); } to { opacity: 1; transform: none; } }
        .cd-btn-primary { transition: background .15s; }
        .cd-btn-primary:hover { background: oklch(82% 0.15 220) !important; }
        .cd-btn-ghost { transition: border-color .15s, color .15s; }
        .cd-btn-ghost:hover { border-color: ${BLUE} !important; color: var(--cd-text) !important; }
        .cd-btn-advisory { transition: background .15s, color .15s; }
        .cd-btn-advisory:hover { background: ${ORANGE} !important; color: var(--cd-card-alt) !important; }
        .cd-nav-link { transition: color .15s; }
        .cd-nav-link:hover { color: var(--cd-text) !important; }
        .cd-row { transition: background .15s; }
        .cd-row:hover { background: ${PANEL}; }
        .cd-bar:hover { opacity: .8; }
        @media (max-width: 768px) {
            .cd-page nav { padding: 16px 20px !important; flex-wrap: wrap !important; row-gap: 12px !important; }
            .cd-page .cd-nav-left { gap: 20px !important; row-gap: 10px !important; flex-wrap: wrap !important; }
            .cd-page .cd-nav-links { gap: 16px !important; font-size: 11px !important; }
            .cd-page .cd-hero { padding: 28px 20px 20px !important; flex-direction: column !important; align-items: flex-start !important; }
            .cd-page .cd-hero h1 { font-size: 36px !important; }
            .cd-page section { padding-left: 20px !important; padding-right: 20px !important; }
            .cd-page .cd-stat-grid { grid-template-columns: repeat(2, 1fr) !important; }
            .cd-page .cd-chart-grid { grid-template-columns: 1fr !important; }
            .cd-page .cd-combat-grid { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 420px) {
            .cd-page .cd-stat-grid { grid-template-columns: 1fr !important; }
            .cd-page .cd-combat-row { grid-template-columns: 48px minmax(0,1fr) auto !important; gap: 10px !important; }
            .cd-page .cd-combat-row .cd-hide-mobile { display: none !important; }
        }
    `;

    const nav = (
        <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 40px', maxWidth: 1440, margin: '0 auto', borderBottom: `1px solid ${BORDER_SOFT}` }}>
            <div className="cd-nav-left" style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
                <Link href="/problems" style={{
                    display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: 20,
                    letterSpacing: '-0.02em', textDecoration: 'none', color: 'var(--cd-text)'
                }}>
                    <DuelIcon />
                    <span className={chakraPetch.className}>CodeDuel</span>
                </Link>
                <div className={`${jetbrainsMono.className} cd-nav-links`} style={{ display: 'flex', alignItems: 'center', gap: 26, fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase' }}>
                    <Link href="/problems" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Problems</Link>
                    <Link href="/dashboard" className="cd-nav-link" style={{ color: 'var(--cd-text)', textDecoration: 'none', borderBottom: `2px solid ${BLUE}`, paddingBottom: 4 }}>Dashboard</Link>
                    <Link href="/practice" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Practice</Link>
                    <Link href="/drills" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Drills</Link>
                    <Link href="/flashcards" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Flashcards</Link>
                    <Link href="/review" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Code Review</Link>
                    <Link href="/rules" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Rules</Link>
                    <Link href="/leaderboard" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Leaderboard</Link>
                </div>
            </div>
            {me && <UserMenu username={me.username} plan={me.plan} />}
        </nav>
    );

    if (loading) return (
        <div className={`${chakraPetch.className} cd-page`} style={{ ...pageStyle, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className={jetbrainsMono.className} style={{ fontSize: 13, letterSpacing: '.14em', textTransform: 'uppercase', color: TEXT_DIM }}>
                &gt; booting diagnostics<span style={{ animation: 'cdBlink 1.1s step-start infinite' }}>_</span>
            </span>
        </div>
    );

    if (requiresPro) return (
        <div className={`${chakraPetch.className} cd-page`} style={pageStyle}>
            <style>{cdStyles}</style>
            {nav}
            <main style={{ maxWidth: 1120, margin: '0 auto', padding: '80px 24px' }}>
                <UpgradeBanner reason="dashboard" />
            </main>
        </div>
    );

    if (error) return (
        <div className={`${chakraPetch.className} cd-page`} style={{ ...pageStyle, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className={jetbrainsMono.className} style={{ fontSize: 13, color: ORANGE }}>&gt; {error}</span>
        </div>
    );

    if (!stats) return null;

    const { wins, losses, draws, currentStreak, bestStreak, totalDuels, eloRating } = stats.stats;
    const winRate = totalDuels > 0 ? Math.round((wins / totalDuels) * 100) : 0;
    const rivalryTitle = getRivalryTitle(totalDuels, bestStreak);
    const streakBadge = getStreakBadge(currentStreak);
    const rivalLabel = me?.rivalName || 'Rival';

    const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const eloThisWeek = stats.recentDuels
        .filter(d => new Date(d.completedAt).getTime() >= oneWeekAgo)
        .reduce((sum, d) => sum + d.eloChange, 0);

    // Reconstruct recent ELO history from current rating + each duel's eloChange
    const recentForChart = stats.recentDuels.slice(0, 8);
    const eloAfterEachDuel: number[] = [];
    let running = eloRating;
    for (let i = 0; i < recentForChart.length; i++) {
        eloAfterEachDuel.push(running);
        running -= recentForChart[i].eloChange;
    }
    const chartPoints = eloAfterEachDuel.slice().reverse(); // oldest -> newest
    const maxElo = Math.max(...chartPoints, 0);
    const minElo = Math.min(...chartPoints, 0);
    const chartBars = chartPoints.map((v, i) => ({
        height: `${10 + ((v - minElo) / (maxElo - minElo || 1)) * 90}%`,
        label: `D${i + 1}`,
        color: recentForChart[recentForChart.length - 1 - i].eloChange >= 0 ? BLUE : ORANGE
    }));

    const weakSpots = stats.weakCategories
        .map(cat => {
            const s = stats.categoryStats[cat] || { wins: 0, losses: 0, draws: 0 };
            const total = s.wins + s.losses + s.draws;
            const lossRate = total > 0 ? Math.round((s.losses / total) * 100) : 0;
            return { category: CATEGORY_LABELS[cat] || cat, lossRate };
        })
        .sort((a, b) => b.lossRate - a.lossRate)
        .slice(0, 4);

    const stat = (label: string, value: string | number, sub: string, accent: string) => ({ label, value, sub, accent });
    const statCards = [
        stat('ELO Rating', eloRating.toLocaleString(), `${eloThisWeek >= 0 ? '+' : ''}${eloThisWeek} this week`, BLUE),
        stat('Head-to-Head', draws > 0 ? `${wins}-${losses}-${draws}` : `${wins}-${losses}`, `${winRate}% win rate vs ${rivalLabel}`, ORANGE),
        stat('Current Streak', String(currentStreak), currentStreak > 0 ? 'Wins in a row' : 'No active streak', BLUE),
        stat('Duels Played', String(totalDuels), 'All time', ORANGE),
    ];

    // "Subsystem diagnostics" — per-category performance, most-played first.
    const subsystems = Object.entries(stats.categoryStats)
        .map(([cat, s]) => {
            const total = s.wins + s.losses + s.draws;
            const rate = total > 0 ? Math.round((s.wins / total) * 100) : 0;
            return { name: CATEGORY_LABELS[cat] || cat, total, rate, status: rate >= 55 ? 'Nominal' : 'Needs work', color: rate >= 55 ? BLUE : ORANGE };
        })
        .filter(s => s.total > 0)
        .sort((a, b) => b.total - a.total)
        .slice(0, 5);

    // "Activity matrix" — last 7 days of duel volume.
    const maxDayDuels = Math.max(...stats.last7Days.map(d => d.duels), 1);
    const activityCells = stats.last7Days.map(d => {
        const level = d.duels === 0 ? 0 : Math.min(4, Math.ceil((d.duels / maxDayDuels) * 4));
        return {
            bg: ACTIVITY_LEVELS[level],
            dayLabel: new Date(d.date).toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2)
        };
    });

    const topWeak = weakSpots[0];
    const secondaryCta = drills
        ? { label: drills.allCompleted ? 'View drills' : 'Continue drills', href: '/drills' }
        : { label: 'Practice weak spots', href: '/practice' };

    return (
        <div className={`${chakraPetch.className} cd-page`} style={pageStyle}>
            <style>{cdStyles}</style>
            {nav}

            <section className="cd-hero" style={{ maxWidth: 1440, margin: '0 auto', padding: '44px 40px 28px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 40, flexWrap: 'wrap' }}>
                <div>
                    <div className={jetbrainsMono.className} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, fontSize: 11, letterSpacing: '.26em', textTransform: 'uppercase', color: BLUE }}>
                        <span style={{ width: 20, height: 1, background: BLUE }} />
                        <span>[ DUELIST TELEMETRY ]</span>
                    </div>
                    <h1 style={{ fontSize: 52, fontWeight: 700, margin: '0 0 12px', lineHeight: 1, textTransform: 'uppercase' }}>
                        Welcome back, {me?.username}<span style={{ color: BLUE }}>_</span>
                    </h1>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                        <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.14em', textTransform: 'uppercase', padding: '5px 10px', border: `1px solid ${BLUE}55`, background: BLUE_BG, color: BLUE }}>
                            {rivalryTitle}
                        </span>
                        {streakBadge && (
                            <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.14em', textTransform: 'uppercase', padding: '5px 10px', border: `1px solid ${ORANGE}55`, background: ORANGE_BG, color: ORANGE }}>
                                {streakBadge}
                            </span>
                        )}
                    </div>
                    <p className={jetbrainsMono.className} style={{ margin: 0, fontSize: 13, lineHeight: 1.8, color: TEXT_DIM, maxWidth: '60ch' }}>
                        &gt; {totalDuels} duel{totalDuels === 1 ? '' : 's'} logged · {weakSpots.length > 0 ? `${weakSpots.length} categor${weakSpots.length === 1 ? 'y' : 'ies'} flagged for practice` : 'no weak spots detected'}.
                    </p>
                    {editingRivalName ? (
                        <div className={jetbrainsMono.className} style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, fontSize: 12 }}>
                            <input
                                autoFocus
                                value={rivalNameInput}
                                onChange={e => setRivalNameInput(e.target.value)}
                                onKeyDown={e => { if (e.key === 'Enter') saveRivalName(rivalNameInput); if (e.key === 'Escape') setEditingRivalName(false); }}
                                placeholder="Rival"
                                maxLength={24}
                                style={{ background: PANEL, border: `1px solid ${BORDER}`, color: 'var(--cd-text)', padding: '6px 10px', fontSize: 12, fontFamily: jetbrainsMono.style.fontFamily, width: 160 }}
                            />
                            <button onClick={() => saveRivalName(rivalNameInput)} disabled={savingRivalName} className={jetbrainsMono.className} style={{ border: 'none', background: BLUE, color: 'var(--cd-card-alt)', padding: '7px 12px', fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', cursor: 'pointer' }}>
                                Save
                            </button>
                            <button onClick={() => setEditingRivalName(false)} className={jetbrainsMono.className} style={{ border: 'none', background: 'transparent', color: TEXT_DIMMER, padding: '7px 4px', fontSize: 11, cursor: 'pointer' }}>
                                Cancel
                            </button>
                        </div>
                    ) : (
                        <button
                            onClick={() => { setRivalNameInput(me?.rivalName || ''); setEditingRivalName(true); }}
                            className={jetbrainsMono.className}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 10, border: 'none', background: 'transparent', color: TEXT_DIMMER, fontSize: 11.5, letterSpacing: '.04em', cursor: 'pointer', padding: 0 }}
                        >
                            {`Dueling ${rivalLabel} ✎`}
                        </button>
                    )}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                    <Link href="/problems" className={`${jetbrainsMono.className} cd-btn-primary`} style={{
                        border: 'none', background: BLUE, color: 'var(--cd-card-alt)', fontSize: 11, fontWeight: 700,
                        letterSpacing: '.2em', textTransform: 'uppercase', whiteSpace: 'nowrap', padding: '14px 26px',
                        textDecoration: 'none', display: 'inline-block', clipPath: 'polygon(0 0,100% 0,100% 68%,92% 100%,0 100%)'
                    }}>
                        Start a duel
                    </Link>
                    <Link href={secondaryCta.href} className="cd-btn-ghost" style={{
                        border: `1px solid ${BORDER}`, background: 'transparent', color: TEXT_DIM, fontFamily: jetbrainsMono.style.fontFamily,
                        fontSize: 11, fontWeight: 700, letterSpacing: '.2em', textTransform: 'uppercase', whiteSpace: 'nowrap',
                        padding: '14px 22px', textDecoration: 'none', display: 'inline-block'
                    }}>
                        {secondaryCta.label}
                    </Link>
                </div>
            </section>

            <section className="cd-stat-grid" style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 14 }}>
                {statCards.map((s, i) => (
                    <div key={i} style={{ border: `1px solid ${BORDER}`, background: `linear-gradient(180deg,${CARD},${PANEL})`, padding: 20, position: 'relative', clipPath: 'polygon(0 0,100% 0,100% 84%,93% 100%,0 100%)' }}>
                        <div className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.22em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 12 }}>{s.label}</div>
                        <div className={jetbrainsMono.className} style={{ fontSize: 28, fontWeight: 700, lineHeight: 1.3, color: s.accent, marginBottom: 10 }}>{s.value}</div>
                        <div className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIM }}>{s.sub}</div>
                    </div>
                ))}
            </section>

            {drills && (
                <section style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 24px' }}>
                    <div style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16,
                        border: `1px solid ${drills.streak.current > 0 ? BLUE + '55' : BORDER}`,
                        background: drills.streak.current > 0 ? `linear-gradient(100deg,${BLUE_BG} 0%,${PANEL} 60%)` : PANEL,
                        padding: '20px 24px', clipPath: 'polygon(0 0,100% 0,100% 88%,95% 100%,0 100%)'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
                            <div style={{ border: `1px solid ${drills.streak.current > 0 ? BLUE : BORDER}`, padding: '10px 16px', textAlign: 'center', clipPath: 'polygon(0 0,100% 0,100% 70%,80% 100%,0 100%)' }}>
                                <div className={jetbrainsMono.className} style={{ fontSize: 20, fontWeight: 700, color: drills.streak.current > 0 ? BLUE : NEUTRAL }}>
                                    {drills.streak.current}
                                </div>
                                <div className={jetbrainsMono.className} style={{ fontSize: 8, letterSpacing: '.16em', textTransform: 'uppercase', color: TEXT_DIMMER, marginTop: 4 }}>Day chain</div>
                            </div>
                            <div>
                                <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.22em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 6 }}>Daily drills</div>
                                <div style={{ fontSize: 15, fontWeight: 600, textTransform: 'uppercase' }}>
                                    {drills.problems.filter(p => p.completed).length}/3 done today{drills.allCompleted ? ' · complete' : ''}
                                </div>
                            </div>
                        </div>
                        <Link href="/drills" className="cd-btn-primary" style={{
                            background: BLUE, color: 'var(--cd-card-alt)', padding: '10px 18px', fontFamily: jetbrainsMono.style.fontFamily,
                            textDecoration: 'none', fontWeight: 700, fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', whiteSpace: 'nowrap',
                            clipPath: 'polygon(0 0,100% 0,100% 62%,90% 100%,0 100%)'
                        }}>
                            {drills.allCompleted ? 'View drills' : 'Start drilling →'}
                        </Link>
                    </div>
                </section>
            )}

            <section className="cd-chart-grid" style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 24px', display: 'grid', gridTemplateColumns: 'minmax(0,1.55fr) minmax(280px,1fr)', gap: 14 }}>
                <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '22px 24px' }}>
                    <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 22 }}>
                        ELO trace · last {chartBars.length || 0} duels
                    </div>
                    {chartBars.length === 0 ? (
                        <div className={jetbrainsMono.className} style={{ textAlign: 'center', padding: '40px 0', color: TEXT_DIMMER, fontSize: 13 }}>
                            No duels yet — start competing!
                        </div>
                    ) : (
                        <>
                            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 190, borderBottom: `1px solid ${BORDER_SOFT}`, paddingBottom: 2 }}>
                                {chartBars.map((b, i) => (
                                    <div key={i} className="cd-bar" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
                                        <div style={{ background: b.color, height: b.height }} />
                                    </div>
                                ))}
                            </div>
                            <div className={jetbrainsMono.className} style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 9, letterSpacing: '.16em', textTransform: 'uppercase', color: TEXT_DIMMER }}>
                                <span>{chartBars[0]?.label}</span><span>Now</span>
                            </div>
                        </>
                    )}
                </div>

                <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '22px 24px', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 34, background: `linear-gradient(180deg,${ORANGE_BG},transparent)`, animation: 'cdScanSweep 7s linear infinite', pointerEvents: 'none' }} />
                    <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 20 }}>Subsystem diagnostics</div>
                    {subsystems.length === 0 ? (
                        <div className={jetbrainsMono.className} style={{ textAlign: 'center', padding: '20px 0', color: TEXT_DIMMER, fontSize: 13 }}>
                            No duels logged yet
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            {subsystems.map((s, i) => (
                                <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                                        <span style={{ fontSize: 12.5, color: 'var(--cd-text-secondary)' }}>{s.name}</span>
                                        <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.14em', textTransform: 'uppercase', color: s.color }}>{s.status}</span>
                                    </div>
                                    <div style={{ height: 6, background: 'var(--cd-bg-input)', border: `1px solid ${BORDER_SOFT}`, padding: 1 }}>
                                        <div style={{ height: '100%', width: `${s.rate}%`, background: `repeating-linear-gradient(90deg,${s.color} 0 4px,var(--cd-bg-input) 4px 6px)` }} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            <section className="cd-combat-grid" style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 24px', display: 'grid', gridTemplateColumns: 'minmax(0,1.55fr) minmax(280px,1fr)', gap: 14, alignItems: 'start' }}>
                <div style={{ border: `1px solid ${BORDER}`, background: PANEL }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 24px', borderBottom: `1px solid ${BORDER_SOFT}` }}>
                        <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER }}>Combat log</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                            <Link href="/dashboard/history" className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.16em', textTransform: 'uppercase', color: TEXT_DIM, textDecoration: 'none' }}>Full log →</Link>
                            <Link href="/problems" className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.16em', textTransform: 'uppercase', color: BLUE, textDecoration: 'none' }}>New duel →</Link>
                        </div>
                    </div>
                    {stats.recentDuels.length === 0 ? (
                        <div className={jetbrainsMono.className} style={{ textAlign: 'center', padding: '32px 0', color: TEXT_DIMMER, fontSize: 13 }}>
                            No duels yet — <Link href="/problems" style={{ color: BLUE }}>start your first duel</Link>
                        </div>
                    ) : (
                        stats.recentDuels.map(duel => {
                            const bg = duel.result === 'win' ? BLUE_BG : duel.result === 'loss' ? ORANGE_BG : NEUTRAL_BG;
                            const fg = duel.result === 'win' ? BLUE : duel.result === 'loss' ? ORANGE : NEUTRAL;
                            return (
                                <Link key={duel._id} href={`/results/${duel._id}`} className="cd-row cd-combat-row" style={{
                                    display: 'grid', gridTemplateColumns: '64px minmax(120px,1fr) auto auto auto', gap: 14, alignItems: 'center',
                                    padding: '15px 20px', borderBottom: `1px solid ${BORDER_SOFT}`, textDecoration: 'none', color: 'inherit'
                                }}>
                                    <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.1em', textTransform: 'uppercase', padding: '4px 6px', textAlign: 'center', background: bg, color: fg }}>
                                        {duel.result === 'win' ? 'Win' : duel.result === 'loss' ? 'Loss' : 'Draw'}
                                    </span>
                                    <span className={chakraPetch.className} style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--cd-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {duel.problemId?.title || 'Unknown Problem'}
                                    </span>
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

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '22px 24px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                            <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER }}>Activity · 7d</span>
                            {drills && drills.streak.current > 0 && (
                                <span className={jetbrainsMono.className} style={{ fontSize: 10, color: BLUE }}>{drills.streak.current}d chain</span>
                            )}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 6 }}>
                            {activityCells.map((c, i) => (
                                <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                                    <div style={{ width: '100%', aspectRatio: '1', background: c.bg }} />
                                    <span className={jetbrainsMono.className} style={{ fontSize: 8, letterSpacing: '.1em', textTransform: 'uppercase', color: TEXT_DIMMER }}>{c.dayLabel}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {topWeak && (
                        <div style={{ border: '1px solid var(--cd-tint-orange-border)', background: `linear-gradient(120deg,${ORANGE_BG},${PANEL})`, padding: '22px 24px' }}>
                            <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: ORANGE, marginBottom: 10 }}>Recalibration advised</div>
                            <div className={chakraPetch.className} style={{ fontSize: 20, fontWeight: 700, textTransform: 'uppercase', marginBottom: 8 }}>{topWeak.category}</div>
                            <p className={jetbrainsMono.className} style={{ margin: '0 0 18px', fontSize: 11, lineHeight: 1.7, color: TEXT_DIM }}>
                                &gt; {topWeak.lossRate}% of recent duels lost on this topic. Guided practice can help close the gap.
                            </p>
                            <Link href="/practice" className="cd-btn-advisory" style={{
                                border: `1px solid ${ORANGE}`, background: 'transparent', color: ORANGE, fontFamily: jetbrainsMono.style.fontFamily,
                                fontSize: 11, fontWeight: 700, letterSpacing: '.2em', textTransform: 'uppercase', whiteSpace: 'nowrap',
                                padding: '12px 20px', textDecoration: 'none', display: 'inline-block', clipPath: 'polygon(0 0,100% 0,100% 68%,90% 100%,0 100%)'
                            }}>
                                Go to practice
                            </Link>
                        </div>
                    )}
                </div>
            </section>

            <footer style={{ borderTop: `1px solid ${BORDER_SOFT}`, padding: '26px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, maxWidth: 1440, margin: '0 auto', flexWrap: 'wrap' }}>
                <span className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', color: TEXT_DIMMER }}>CodeDuel — race your rival</span>
                <div className={jetbrainsMono.className} style={{ display: 'flex', gap: 20, fontSize: 11, color: TEXT_DIMMER }}>
                    <Link href="/privacy" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy</Link>
                    <Link href="/terms" style={{ color: 'inherit', textDecoration: 'none' }}>Terms</Link>
                </div>
            </footer>
        </div>
    );
}
