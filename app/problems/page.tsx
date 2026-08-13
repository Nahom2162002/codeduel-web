'use client';
import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { JetBrains_Mono, Press_Start_2P, Chakra_Petch } from 'next/font/google';
import UserMenu from '../components/UserMenu';
import UpgradeBanner from '../components/UpgradeBanner';

const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });
const pressStart2P = Press_Start_2P({ subsets: ['latin'], weight: '400' });
const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });

const BLUE = 'oklch(75% 0.15 220)';
const ORANGE = 'oklch(75% 0.15 55)';
const BLUE_BG = 'oklch(75% 0.15 220 / 0.18)';
const BLUE_BORDER = 'oklch(75% 0.15 220 / 0.5)';
const ORANGE_BG = 'oklch(75% 0.15 55 / 0.18)';
const ORANGE_BORDER = 'oklch(75% 0.15 55 / 0.5)';
const NEUTRAL_BG = 'oklch(40% 0.02 260 / 0.4)';
const NEUTRAL = 'oklch(85% 0.02 260)';

// Darker "control deck" surfaces on the same brand hue (260) — matches the dashboard redesign.
const BG = 'oklch(9% 0.02 260)';
const PANEL = 'oklch(13.5% 0.02 260)';
const CARD = 'oklch(16% 0.02 260)';
const BORDER = 'oklch(26% 0.02 260)';
const BORDER_SOFT = 'oklch(20% 0.02 260)';
const TEXT_DIM = 'oklch(62% 0.02 260)';
const TEXT_DIMMER = 'oklch(45% 0.02 260)';

interface Problem {
    _id: string;
    title: string;
    difficulty: 'easy' | 'medium' | 'hard';
    category: string;
    isPremium: boolean;
}

interface Me {
    username: string;
    plan: string;
    hasHadTrial?: boolean;
    isTrialing?: boolean;
    stats?: { wins: number; losses: number; draws: number; totalDuels: number; eloRating: number };
}

interface RecentDuel { problemId: { _id: string } | string; result: 'win' | 'loss' | 'draw'; completedAt: string; }
interface DrillsToday { problems: { completed: boolean }[]; allCompleted: boolean; streak: { current: number; best: number }; }

const CATEGORIES = [
    'all', 'arrays', 'strings', 'trees', 'graphs', 'dynamic-programming', 'system-design', 'binary-search', 'stacks', 'greedy', 'bit-manipulation', 'hash-table', 'two-pointers', 'heap', 'sliding-window', 'matrix', 'sorting', 'union-find', 'topological-sort', 'simulation', 'counting', 'shortest-path', 'number-theory', 'bitmask', 'recursion', 'geometry', 'divide-and-conquer', 'game-theory', 'linked-list', 'trie', 'iterator', 'interactive', 'concurrency', 'queue', 'deque', 'backtracking', 'intervals'
];

const DIFFICULTIES = ['all', 'easy', 'medium', 'hard'];
const DIFFICULTY_ORDER: Record<string, number> = { easy: 0, medium: 1, hard: 2 };
const BELT_LABELS: Record<string, string> = { all: 'All', easy: 'Class 1 · Light', medium: 'Class 2 · Standard', hard: 'Class 3 · Heavy' };

function categoryLabel(cat: string) {
    return cat === 'all' ? 'All' : cat.charAt(0).toUpperCase() + cat.slice(1).replace('-', ' ');
}

function diffColors(d: string) {
    if (d === 'easy') return { bg: BLUE_BG, color: BLUE };
    if (d === 'hard') return { bg: ORANGE_BG, color: ORANGE };
    return { bg: NEUTRAL_BG, color: NEUTRAL };
}

function DuelIcon({ size = 28 }: { size?: number }) {
    return (
        <svg width={size} height={size * (24 / 32)} viewBox="0 0 32 24" fill="none">
            <path d="M4 4L14 12L4 20" stroke={BLUE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M28 4L18 12L28 20" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

export default function ProblemsPage() {
    const [problems, setProblems] = useState<Problem[]>([]);
    const [category, setCategory] = useState('all');
    const [difficulty, setDifficulty] = useState('all');
    const [sortMode, setSortMode] = useState<'difficulty' | 'title'>('difficulty');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [me, setMe] = useState<Me | null>(null);
    const [statusByProblem, setStatusByProblem] = useState<Record<string, 'win' | 'loss' | 'draw'>>({});
    const [rank, setRank] = useState<{ rank: number; totalRanked: number } | null>(null);
    const [drills, setDrills] = useState<DrillsToday | null>(null);
    const [showUpgrade, setShowUpgrade] = useState(false);
    const router = useRouter();

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) { router.push('/login'); return; }
        const auth = { authorization: `Bearer ${token}` };

        fetch('/api/problems', { headers: auth })
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data)) setProblems(data);
                else setError(data.error);
                setLoading(false);
            })
            .catch(() => { setError('Failed to load problems'); setLoading(false); });

        fetch('/api/user/me', { headers: auth })
            .then(res => res.json())
            .then(data => { if (data.username) setMe(data); })
            .catch(() => {});

        // Most-recent result per problem, used for the "cleared / rematch" status
        // tags — capped at the last 20 duels the API returns, so a problem solved
        // further back just shows no tag rather than a guessed one.
        fetch('/api/duels', { headers: auth })
            .then(res => res.json())
            .then((data: RecentDuel[]) => {
                if (!Array.isArray(data)) return;
                const map: Record<string, 'win' | 'loss' | 'draw'> = {};
                for (const duel of data) {
                    const id = typeof duel.problemId === 'string' ? duel.problemId : duel.problemId?._id;
                    if (id && !(id in map)) map[id] = duel.result;
                }
                setStatusByProblem(map);
            })
            .catch(() => {});

        fetch('/api/leaderboard', { headers: auth })
            .then(res => res.json())
            .then(data => { if (data.you) setRank({ rank: data.you.rank, totalRanked: data.totalRanked }); })
            .catch(() => {});

        fetch('/api/drills/today', { headers: auth })
            .then(res => res.json())
            .then(data => { if (Array.isArray(data.problems)) setDrills(data); })
            .catch(() => {});
    }, []);

    const filtered = useMemo(() => {
        let result = problems;
        if (category !== 'all') result = result.filter(p => p.category === category);
        if (difficulty !== 'all') result = result.filter(p => p.difficulty === difficulty);
        result = [...result];
        if (sortMode === 'difficulty') result.sort((a, b) => DIFFICULTY_ORDER[a.difficulty] - DIFFICULTY_ORDER[b.difficulty]);
        else result.sort((a, b) => a.title.localeCompare(b.title));
        return result;
    }, [problems, category, difficulty, sortMode]);

    const wins = me?.stats?.wins ?? 0;
    const losses = me?.stats?.losses ?? 0;
    const totalDuels = me?.stats?.totalDuels ?? 0;
    const winRate = totalDuels > 0 ? Math.round((wins / totalDuels) * 100) : 0;

    const cdStyles = `
        @keyframes cdScanSweep { from { transform: translateY(-100%); } to { transform: translateY(700%); } }
        @keyframes cdBootIn { from { opacity: 0; transform: translateX(-6px); } to { opacity: 1; transform: none; } }
        .cd-btn-primary { transition: background .15s; }
        .cd-btn-primary:hover { background: oklch(82% 0.15 220) !important; }
        .cd-btn-ghost { transition: border-color .15s, color .15s; }
        .cd-btn-ghost:hover { border-color: ${BLUE} !important; color: oklch(96% 0.01 260) !important; }
        .cd-btn-duel { transition: background .15s, color .15s, border-color .15s; }
        .cd-btn-duel:hover { background: ${BLUE} !important; color: oklch(9% 0.02 260) !important; }
        .cd-nav-link { transition: color .15s; }
        .cd-nav-link:hover { color: oklch(92% 0.01 260) !important; }
        .cd-filter-belt:hover { border-color: ${BLUE} !important; color: oklch(96% 0.01 260) !important; }
        .cd-filter-tag:hover { border-color: ${BORDER} !important; color: oklch(96% 0.01 260) !important; }
        .cd-row { transition: background .15s; }
        .cd-row:hover { background: ${PANEL}; }
        .cd-sort:hover { color: oklch(90% 0.01 260) !important; }
        @media (max-width: 900px) {
            .cd-page .cd-hero { grid-template-columns: 1fr !important; }
            .cd-page .cd-hero-watermark { display: none !important; }
        }
        @media (max-width: 768px) {
            .cd-page nav { padding: 16px 20px !important; flex-wrap: wrap !important; row-gap: 12px !important; }
            .cd-page .cd-nav-left { gap: 20px !important; row-gap: 10px !important; flex-wrap: wrap !important; }
            .cd-page .cd-nav-links { gap: 16px !important; font-size: 11px !important; }
            .cd-page section, .cd-page footer { padding-left: 20px !important; padding-right: 20px !important; }
            .cd-page .cd-row-grid { grid-template-columns: 1fr !important; row-gap: 12px !important; }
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
                    <Link href="/problems" className="cd-nav-link" style={{ color: 'oklch(96% 0.01 260)', textDecoration: 'none', borderBottom: `2px solid ${BLUE}`, paddingBottom: 4 }}>Problems</Link>
                    <Link href="/dashboard" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Dashboard</Link>
                    <Link href="/practice" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Practice</Link>
                    <Link href="/drills" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Drills</Link>
                    <Link href="/flashcards" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Flashcards</Link>
                    <Link href="/review" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Code Review</Link>
                    <Link href="/rules" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Rules</Link>
                    <Link href="/leaderboard" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Leaderboard</Link>
                </div>
            </div>
            {me && <UserMenu username={me.username} plan={me.plan} hasHadTrial={me.hasHadTrial} isTrialing={me.isTrialing} />}
        </nav>
    );

    return (
        <div className={`${chakraPetch.className} cd-page`} style={{
            minHeight: '100vh',
            background: BG,
            backgroundImage: `linear-gradient(${BORDER_SOFT} 1px,transparent 1px),linear-gradient(90deg,${BORDER_SOFT} 1px,transparent 1px)`,
            backgroundSize: '56px 56px',
            color: 'oklch(96% 0.01 260)'
        }}>
            <style>{cdStyles}</style>
            {nav}

            <section className="cd-hero" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 360px', gap: 40, padding: '48px 40px 30px', maxWidth: 1440, margin: '0 auto', alignItems: 'end', position: 'relative' }}>
                <div className="cd-hero-watermark" style={{
                    position: 'absolute', right: 340, top: -16, fontFamily: jetbrainsMono.style.fontFamily, fontSize: 130, fontWeight: 700,
                    lineHeight: 1, color: BLUE, opacity: 0.05, pointerEvents: 'none', userSelect: 'none', letterSpacing: '-.04em'
                }}>01001</div>

                <div style={{ position: 'relative' }}>
                    <div className={jetbrainsMono.className} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, fontSize: 11, letterSpacing: '.26em', textTransform: 'uppercase', color: BLUE }}>
                        <span style={{ width: 20, height: 1, background: BLUE }} />
                        <span>[ SPARRING BAY // ONLINE ]</span>
                    </div>
                    <h1 style={{ fontSize: 52, fontWeight: 700, margin: '0 0 14px', letterSpacing: '-.01em', lineHeight: 1, textTransform: 'uppercase' }}>
                        Combat Module<span style={{ color: BLUE }}>_</span>
                    </h1>
                    <p className={jetbrainsMono.className} style={{ margin: 0, fontSize: 13, lineHeight: 1.8, color: TEXT_DIM, maxWidth: '58ch' }}>
                        &gt; Select a routine. The opponent unit compiles in parallel. Every duel logs telemetry against your operator profile.
                    </p>
                    <div style={{ display: 'flex', gap: 2, marginTop: 26, flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '14px 28px 14px 0', borderRight: `1px solid ${BORDER_SOFT}` }}>
                            <span className={jetbrainsMono.className} style={{ fontSize: 24, color: 'oklch(96% 0.01 260)' }}>{wins}<span style={{ color: TEXT_DIMMER }}>/</span>{losses}</span>
                            <span className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.2em', textTransform: 'uppercase', color: TEXT_DIMMER }}>Win / loss log</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '14px 28px', borderRight: `1px solid ${BORDER_SOFT}` }}>
                            <span className={jetbrainsMono.className} style={{ fontSize: 24, color: BLUE }}>{winRate}%</span>
                            <span className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.2em', textTransform: 'uppercase', color: TEXT_DIMMER }}>Accuracy index</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: '14px 28px' }}>
                            <span className={jetbrainsMono.className} style={{ fontSize: 24, color: 'oklch(96% 0.01 260)' }}>{totalDuels}</span>
                            <span className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.2em', textTransform: 'uppercase', color: TEXT_DIMMER }}>Duels played</span>
                        </div>
                    </div>
                </div>

                <div style={{ border: `1px solid ${BORDER}`, background: `linear-gradient(180deg,${CARD} 0%,${PANEL} 100%)`, padding: 22, position: 'relative', overflow: 'hidden', clipPath: 'polygon(0 0,100% 0,100% 88%,94% 100%,0 100%)' }}>
                    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 38, background: `linear-gradient(180deg,${BLUE_BG},transparent)`, animation: 'cdScanSweep 6s linear infinite', pointerEvents: 'none' }} />
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                        <span className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER }}>Operator status</span>
                        <span className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.14em', color: me?.plan === 'pro' ? BLUE : ORANGE }}>{me?.plan === 'pro' ? 'PRO CLEARANCE' : 'FREE TIER'}</span>
                    </div>
                    <div style={{ fontFamily: chakraPetch.style.fontFamily, fontSize: 28, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.02em', marginBottom: 4 }}>
                        {me?.stats?.eloRating ?? 1000} <span style={{ fontSize: 14, color: TEXT_DIMMER, textTransform: 'none', letterSpacing: 'normal' }}>ELO</span>
                    </div>
                    <div className={jetbrainsMono.className} style={{ fontSize: 12, color: TEXT_DIM, marginBottom: 18 }}>
                        {rank ? `Global rank #${rank.rank} of ${rank.totalRanked}` : 'Unranked — complete a duel to enter the ladder'}
                    </div>
                    <div style={{ height: 10, background: 'oklch(11% 0.02 260)', border: `1px solid ${BORDER_SOFT}`, display: 'flex', padding: 1 }}>
                        <div style={{ width: `${winRate}%`, background: `repeating-linear-gradient(90deg,${BLUE} 0 6px,oklch(11% 0.02 260) 6px 8px)` }} />
                    </div>
                    <div className={jetbrainsMono.className} style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 9, letterSpacing: '.1em', color: TEXT_DIMMER, textTransform: 'uppercase' }}>
                        <span>Win rate</span><span>{winRate}%</span>
                    </div>
                    {me && me.plan !== 'pro' && (
                        <button onClick={() => setShowUpgrade(true)} className={`${jetbrainsMono.className} cd-btn-primary`} style={{
                            marginTop: 16, width: '100%', border: 'none', background: BLUE, color: 'oklch(9% 0.02 260)',
                            fontSize: 11, fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase', padding: '11px 0', cursor: 'pointer'
                        }}>
                            Upgrade clearance
                        </button>
                    )}
                </div>
            </section>

            {drills && (
                <section style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 30px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 28, flexWrap: 'wrap', border: `1px solid ${drills.streak.current > 0 ? 'oklch(75% 0.15 55 / 0.4)' : BORDER}`, background: `linear-gradient(100deg,${ORANGE_BG} 0%,${PANEL} 60%)`, padding: '20px 24px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                            <div style={{ width: 50, height: 50, border: `1px solid ${ORANGE}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', clipPath: 'polygon(0 0,100% 0,100% 70%,70% 100%,0 100%)' }}>
                                <span className={pressStart2P.className} style={{ fontSize: 13, color: ORANGE }}>{drills.streak.current}</span>
                                <span className={jetbrainsMono.className} style={{ fontSize: 6.5, letterSpacing: '.1em', textTransform: 'uppercase', color: TEXT_DIMMER, marginTop: 3 }}>Days</span>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.22em', textTransform: 'uppercase', color: ORANGE }}>Priority directive · daily drills</span>
                                <span style={{ fontSize: 20, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.01em' }}>
                                    {drills.problems.filter(p => p.completed).length}/3 routines cleared today
                                </span>
                                <span className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIM }}>{drills.allCompleted ? 'Directive complete — recompiles tomorrow' : `Streak ${drills.streak.current}d · best ${drills.streak.best}d`}</span>
                            </div>
                        </div>
                        <Link href="/drills" className="cd-btn-primary" style={{
                            border: 'none', background: ORANGE, color: 'oklch(9% 0.02 260)', fontFamily: jetbrainsMono.style.fontFamily,
                            fontSize: 11, fontWeight: 700, letterSpacing: '.2em', textTransform: 'uppercase', padding: '14px 28px',
                            textDecoration: 'none', clipPath: 'polygon(0 0,100% 0,100% 68%,92% 100%,0 100%)'
                        }}>
                            {drills.allCompleted ? 'View drills' : 'Engage'}
                        </Link>
                    </div>
                </section>
            )}

            <section style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 22px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                    <span className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.22em', textTransform: 'uppercase', color: TEXT_DIMMER, marginRight: 8 }}>Class</span>
                    {DIFFICULTIES.map(diff => {
                        const active = diff === difficulty;
                        const dotColor = diff === 'all' ? TEXT_DIMMER : diffColors(diff).color;
                        return (
                            <button
                                key={diff}
                                onClick={() => setDifficulty(diff)}
                                className={`${jetbrainsMono.className} ${active ? '' : 'cd-filter-belt'}`}
                                style={{
                                    border: `1px solid ${active ? BLUE : BORDER}`, background: active ? BLUE_BG : PANEL,
                                    color: active ? 'oklch(96% 0.01 260)' : TEXT_DIM, fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase',
                                    padding: '8px 14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8
                                }}
                            >
                                <span style={{ width: 6, height: 6, background: dotColor }} />
                                {BELT_LABELS[diff]}
                            </button>
                        );
                    })}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                    <span className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.22em', textTransform: 'uppercase', color: TEXT_DIMMER, marginRight: 8 }}>Subsystem</span>
                    {CATEGORIES.map(cat => {
                        const active = cat === category;
                        return (
                            <button
                                key={cat}
                                onClick={() => setCategory(cat)}
                                className={`${jetbrainsMono.className} ${active ? '' : 'cd-filter-tag'}`}
                                style={{
                                    border: `1px solid ${active ? BORDER : BORDER_SOFT}`, background: active ? PANEL : 'transparent',
                                    color: active ? 'oklch(96% 0.01 260)' : TEXT_DIMMER, fontSize: 11, letterSpacing: '.06em',
                                    padding: '7px 12px', cursor: 'pointer'
                                }}
                            >
                                {categoryLabel(cat)}
                            </button>
                        );
                    })}
                </div>
            </section>

            <section style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 80px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px 10px', borderBottom: `1px solid ${BORDER_SOFT}` }}>
                    <span className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.22em', textTransform: 'uppercase', color: TEXT_DIMMER }}>
                        {loading ? 'Loading routines…' : `${filtered.length} routine${filtered.length === 1 ? '' : 's'} loaded`}
                    </span>
                    <button
                        onClick={() => setSortMode(m => m === 'difficulty' ? 'title' : 'difficulty')}
                        className={`${jetbrainsMono.className} cd-sort`}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 9, letterSpacing: '.22em', textTransform: 'uppercase', color: TEXT_DIMMER }}
                    >
                        Sort :: {sortMode === 'difficulty' ? 'Class rating' : 'Title A–Z'}
                    </button>
                </div>

                {error && (
                    <div className={jetbrainsMono.className} style={{ textAlign: 'center', padding: '60px 0', color: ORANGE, fontSize: 14 }}>&gt; {error}</div>
                )}

                {!error && (
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                        {filtered.map((problem, i) => {
                            const c = diffColors(problem.difficulty);
                            const locked = problem.isPremium && me?.plan !== 'pro';
                            const status = statusByProblem[problem._id];
                            const statusTag = status === 'win'
                                ? { label: 'Cleared', bg: BLUE_BG, fg: BLUE }
                                : status === 'loss'
                                    ? { label: 'Rematch', bg: ORANGE_BG, fg: ORANGE }
                                    : status === 'draw'
                                        ? { label: 'Drawn', bg: NEUTRAL_BG, fg: NEUTRAL }
                                        : null;

                            const handleClick = () => locked ? setShowUpgrade(true) : router.push(`/duel/${problem._id}`);

                            return (
                                <div
                                    key={problem._id}
                                    onClick={handleClick}
                                    className="cd-row cd-row-grid"
                                    style={{
                                        display: 'grid', gridTemplateColumns: '70px minmax(0,1fr) 150px auto', gap: 20, alignItems: 'center',
                                        padding: '18px 16px', borderBottom: `1px solid ${BORDER_SOFT}`, cursor: 'pointer',
                                        animation: 'cdBootIn .35s ease both', opacity: locked ? 0.75 : 1
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                        <div style={{ width: 3, height: 42, background: c.color }} />
                                        <span className={jetbrainsMono.className} style={{ fontSize: 12, color: TEXT_DIMMER }}>R-{String(i + 1).padStart(2, '0')}</span>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 7, minWidth: 0 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                                            {locked && <span style={{ fontSize: 13 }}>🔒</span>}
                                            <span style={{ fontFamily: chakraPetch.style.fontFamily, fontSize: 17, fontWeight: 600, color: 'oklch(93% 0.01 260)', letterSpacing: '.01em' }}>{problem.title}</span>
                                            {problem.isPremium && (
                                                <span className={jetbrainsMono.className} style={{ fontSize: 9, fontWeight: 700, padding: '2px 6px', background: BLUE_BG, color: BLUE }}>PRO</span>
                                            )}
                                            {statusTag && (
                                                <span className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.14em', textTransform: 'uppercase', padding: '3px 7px', background: statusTag.bg, color: statusTag.fg }}>{statusTag.label}</span>
                                            )}
                                        </div>
                                        <span className={jetbrainsMono.className} style={{ fontSize: 10, color: TEXT_DIM, border: `1px solid ${BORDER_SOFT}`, padding: '2px 7px', width: 'fit-content' }}>{categoryLabel(problem.category)}</span>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                        <span className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase', color: c.color }}>{BELT_LABELS[problem.difficulty].split(' · ')[0]}</span>
                                        <span className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.16em', textTransform: 'uppercase', color: TEXT_DIMMER }}>{problem.difficulty}</span>
                                    </div>

                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
                                        {!locked && (
                                            <Link
                                                href={`/sandbox/${problem._id}`}
                                                onClick={(e) => e.stopPropagation()}
                                                className={`${jetbrainsMono.className} cd-btn-ghost`}
                                                style={{
                                                    border: `1px solid ${BORDER}`, background: 'transparent', color: TEXT_DIM,
                                                    fontSize: 11, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase',
                                                    padding: '11px 16px', textDecoration: 'none', whiteSpace: 'nowrap'
                                                }}
                                            >
                                                Sandbox
                                            </Link>
                                        )}
                                        <span className={`${jetbrainsMono.className} ${locked ? '' : 'cd-btn-duel'}`} style={{
                                            border: `1px solid ${locked ? BLUE_BORDER : BLUE}`, background: locked ? 'transparent' : 'transparent',
                                            color: BLUE, fontSize: 11, fontWeight: 700, letterSpacing: '.2em', textTransform: 'uppercase',
                                            padding: '11px 18px', whiteSpace: 'nowrap', clipPath: 'polygon(0 0,100% 0,100% 68%,88% 100%,0 100%)'
                                        }}>
                                            {locked ? 'Unlock' : 'Duel'}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}

                        {!loading && filtered.length === 0 && (
                            <div className={jetbrainsMono.className} style={{ textAlign: 'center', padding: '60px 0', color: TEXT_DIMMER, fontSize: 14 }}>
                                No routines match these filters.
                            </div>
                        )}
                    </div>
                )}
            </section>

            <footer style={{ borderTop: `1px solid ${BORDER_SOFT}`, padding: '26px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, maxWidth: 1440, margin: '0 auto', flexWrap: 'wrap' }}>
                <span className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', color: TEXT_DIMMER }}>CodeDuel — stay sharp</span>
                <div className={jetbrainsMono.className} style={{ display: 'flex', gap: 20, fontSize: 11, color: TEXT_DIMMER }}>
                    <Link href="/privacy?from=problems" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy</Link>
                    <Link href="/terms?from=problems" style={{ color: 'inherit', textDecoration: 'none' }}>Terms</Link>
                </div>
            </footer>

            {showUpgrade && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 24 }}>
                    <UpgradeBanner hasHadTrial={me?.hasHadTrial} onClose={() => setShowUpgrade(false)} reason="problem" />
                </div>
            )}
        </div>
    );
}
