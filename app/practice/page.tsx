'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { JetBrains_Mono, Chakra_Petch } from 'next/font/google';
import UserMenu from '../components/UserMenu';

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
const CARD = 'oklch(16% 0.02 260)';
const BORDER = 'oklch(26% 0.02 260)';
const BORDER_SOFT = 'oklch(20% 0.02 260)';
const TEXT_DIM = 'oklch(62% 0.02 260)';
const TEXT_DIMMER = 'oklch(45% 0.02 260)';

const CATEGORY_LABELS: Record<string, string> = {
    arrays: 'Arrays', strings: 'Strings', trees: 'Trees', graphs: 'Graphs',
    'dynamic-programming': 'Dynamic Programming', 'system-design': 'System Design',
    'binary-search': 'Binary Search', stacks: 'Stacks & Queues', greedy: 'Greedy',
    'bit-manipulation': 'Bit Manipulation', 'hash-table': 'Hash Table', 'two-pointers': 'Two Pointers',
    heap: 'Heap (Priority Queue)', 'sliding-window': 'Sliding Window', matrix: 'Matrix', sorting: 'Sorting',
    'union-find': 'Union-Find', 'topological-sort': 'Topological Sort', simulation: 'Simulation',
    counting: 'Counting', 'shortest-path': 'Shortest Path', 'number-theory': 'Number Theory',
    bitmask: 'Bitmask', recursion: 'Recursion', geometry: 'Geometry',
    'divide-and-conquer': 'Divide and Conquer', 'game-theory': 'Game Theory', 'linked-list': 'Linked List',
    trie: 'Trie', iterator: 'Iterator', interactive: 'Interactive', concurrency: 'Concurrency',
    queue: 'Queue', deque: 'Deque', backtracking: 'Backtracking', intervals: 'Intervals'
};

export type TimerMode = 'off' | 'soft' | 'hard';
export interface PracticeSessionConfig {
    queueIds: string[];
    position: number;
    // The queue index the session actually began at — "Session length" counts
    // routines from here, not from the front of queueIds, since a session can
    // be started from any selected row, not just the first.
    startPosition: number;
    sessionLength: number | 'endless';
    timerMode: TimerMode;
}
export const PRACTICE_SESSION_KEY = 'codeduel:practiceSession';

interface Me { username: string; plan: string; hasHadTrial?: boolean; isTrialing?: boolean; practiceSessionsRemainingToday: number | null; }
interface QueueEntry { _id: string; title: string; difficulty: 'easy' | 'medium' | 'hard'; category: string; reason: string; tag: 'critical' | 'drifting' | 'refresh'; }
interface NextResponse_ {
    requiresPro?: boolean; noWeakCategories?: boolean; queueComplete?: boolean; message?: string;
    weakCategories?: string[]; remaining?: number; queue?: QueueEntry[]; error?: string;
}
interface ProblemSummary { _id: string; title: string; difficulty: 'easy' | 'medium' | 'hard'; category: string; isPremium: boolean; }

function diffColors(d: string) {
    if (d === 'easy') return { bg: BLUE_BG, color: BLUE };
    if (d === 'hard') return { bg: ORANGE_BG, color: ORANGE };
    return { bg: NEUTRAL_BG, color: NEUTRAL };
}

const TAG_META: Record<string, { label: string; color: string; bg: string }> = {
    critical: { label: 'Critical', color: ORANGE, bg: ORANGE_BG },
    drifting: { label: 'Drifting', color: 'oklch(75% 0.1 55)', bg: 'oklch(75% 0.1 55 / 0.14)' },
    refresh: { label: 'Refresh', color: BLUE, bg: BLUE_BG }
};

function DuelIcon({ size = 22 }: { size?: number }) {
    return (
        <svg width={size} height={size * (24 / 32)} viewBox="0 0 32 24" fill="none">
            <path d="M4 4L14 12L4 20" stroke={BLUE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M28 4L18 12L28 20" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

export default function PracticePage() {
    const router = useRouter();
    const [me, setMe] = useState<Me | null>(null);
    const [data, setData] = useState<NextResponse_ | null>(null);
    const [problems, setProblems] = useState<ProblemSummary[]>([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

    const [sessionLength, setSessionLength] = useState<number | 'endless'>(6);
    const [timerMode, setTimerMode] = useState<TimerMode>('off');
    const [selected, setSelected] = useState<{ source: 'queue'; index: number } | { source: 'list'; id: string } | null>(null);

    const toggleCategory = (cat: string) => {
        setExpandedCategories(prev => {
            const next = new Set(prev);
            if (next.has(cat)) next.delete(cat); else next.add(cat);
            return next;
        });
    };

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) { router.push('/login'); return; }

        Promise.all([
            fetch('/api/practice/next', { headers: { authorization: `Bearer ${token}` } }).then(res => res.json()),
            fetch('/api/user/me', { headers: { authorization: `Bearer ${token}` } }).then(res => res.json()),
            fetch('/api/problems', { headers: { authorization: `Bearer ${token}` } }).then(res => res.json())
        ]).then(([nextData, userData, problemsData]) => {
            setData(nextData);
            if (userData.username) setMe(userData);
            if (Array.isArray(problemsData)) setProblems(problemsData);
            setLoading(false);
        }).catch(() => {
            setData({ error: 'Failed to load practice queue' });
            setLoading(false);
        });
    }, [router]);

    const beginSession = (queueIds: string[], startPosition: number) => {
        const config: PracticeSessionConfig = { queueIds, position: startPosition, startPosition, sessionLength, timerMode };
        sessionStorage.setItem(PRACTICE_SESSION_KEY, JSON.stringify(config));
        router.push(`/practice/${queueIds[startPosition]}`);
    };

    const cdStyles = `
        @keyframes cdScanSweep { from { transform: translateY(-100%); } to { transform: translateY(900%); } }
        @keyframes cdBlink { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }
        @keyframes cdBootIn { from { opacity: 0; transform: translateX(-6px); } to { opacity: 1; transform: none; } }
        .cd-nav-link { transition: color .15s; }
        .cd-nav-link:hover { color: oklch(92% 0.01 260) !important; }
        .cd-btn-primary { transition: background .15s; }
        .cd-btn-primary:hover:not(:disabled) { background: oklch(82% 0.15 220) !important; }
        .cd-row:hover { background: ${CARD} !important; }
        .cd-param-opt:hover { border-color: ${BLUE} !important; }
        @media (max-width: 1024px) {
            .cd-page .cd-practice-grid { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 768px) {
            .cd-page nav { padding: 16px 20px !important; flex-wrap: wrap !important; row-gap: 12px !important; }
            .cd-page .cd-nav-left { gap: 20px !important; row-gap: 10px !important; flex-wrap: wrap !important; }
            .cd-page .cd-nav-links { gap: 16px !important; font-size: 11px !important; }
            .cd-page section, .cd-page footer { padding-left: 20px !important; padding-right: 20px !important; }
            .cd-page .cd-queue-row { grid-template-columns: 40px 1fr !important; row-gap: 10px !important; }
        }
    `;

    const nav = (
        <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 40px', maxWidth: 1440, margin: '0 auto', borderBottom: `1px solid ${BORDER_SOFT}` }}>
            <div className="cd-nav-left" style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
                <Link href="/problems" style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: 20, letterSpacing: '-0.02em', textDecoration: 'none', color: 'oklch(96% 0.01 260)' }}>
                    <DuelIcon /><span className={chakraPetch.className}>CodeDuel</span>
                </Link>
                <div className={`${jetbrainsMono.className} cd-nav-links`} style={{ display: 'flex', alignItems: 'center', gap: 26, fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase' }}>
                    <Link href="/problems" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Problems</Link>
                    <Link href="/dashboard" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Dashboard</Link>
                    <Link href="/practice" className="cd-nav-link" style={{ color: 'oklch(96% 0.01 260)', textDecoration: 'none', borderBottom: `2px solid ${BLUE}`, paddingBottom: 4 }}>Practice</Link>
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

    const pageWrap = (children: React.ReactNode) => (
        <div className={`${chakraPetch.className} cd-page`} style={{
            minHeight: '100vh', background: BG,
            backgroundImage: `linear-gradient(${BORDER_SOFT} 1px,transparent 1px),linear-gradient(90deg,${BORDER_SOFT} 1px,transparent 1px)`,
            backgroundSize: '56px 56px', color: 'oklch(96% 0.01 260)'
        }}>
            <style>{cdStyles}</style>
            {nav}
            {children}
        </div>
    );

    if (loading) return pageWrap(<div className={jetbrainsMono.className} style={{ textAlign: 'center', padding: '120px 24px', color: TEXT_DIM, fontSize: 13 }}>&gt; loading practice queue…</div>);
    if (data?.error && !data.requiresPro) return pageWrap(<div className={jetbrainsMono.className} style={{ textAlign: 'center', padding: '120px 24px', color: ORANGE, fontSize: 13 }}>&gt; {data.error}</div>);

    const isPro = me?.plan === 'pro';
    const filteredProblems = problems.filter(p => p.title.toLowerCase().includes(search.trim().toLowerCase()));
    const groupedProblems = filteredProblems.reduce((acc, p) => { (acc[p.category] ||= []).push(p); return acc; }, {} as Record<string, ProblemSummary[]>);
    const sortedCategories = Object.keys(groupedProblems).sort((a, b) => (CATEGORY_LABELS[a] || a).localeCompare(CATEGORY_LABELS[b] || b));

    // The session chain deliberately ignores the search box, even though the
    // box is what's used to find and click the starting row below — it's a
    // way to locate a problem, not a definition of "how many are left to
    // practice." Building the chain from the filtered list meant leftover
    // search text could silently cap it (an "Endless" session run from a
    // 2-result search would stop after 2), so this always walks the same
    // category-grouped, alphabetized order over the *full* catalog, skipping
    // only what the free plan can't open — same ordering the list below
    // renders in whenever the search box is empty.
    const allGroupedProblems = problems.reduce((acc, p) => { (acc[p.category] ||= []).push(p); return acc; }, {} as Record<string, ProblemSummary[]>);
    const allSortedCategories = Object.keys(allGroupedProblems).sort((a, b) => (CATEGORY_LABELS[a] || a).localeCompare(CATEGORY_LABELS[b] || b));
    const visibleFlatList = allSortedCategories.flatMap(cat => allGroupedProblems[cat]).filter(p => !(p.isPremium && !isPro));

    const toggleQueueSelection = (index: number) => {
        setSelected(prev => (prev?.source === 'queue' && prev.index === index) ? null : { source: 'queue', index });
    };
    const toggleListSelection = (id: string) => {
        setSelected(prev => (prev?.source === 'list' && prev.id === id) ? null : { source: 'list', id });
    };

    const selectedQueueEntry = selected?.source === 'queue' ? data?.queue?.[selected.index] : null;
    const selectedListEntry = selected?.source === 'list' ? visibleFlatList.find(p => p._id === selected.id) : null;
    const selectedTitle = selectedQueueEntry?.title ?? selectedListEntry?.title ?? null;

    // How many routines are actually available starting from the selected
    // row — the weak-spot queue can hold fewer than a full batch on days
    // without enough flagged problems, and picking a row partway through
    // either list leaves less behind it than the front of the list would.
    // "Session length" can only ever run this many, whichever is smaller.
    const availableFromSelection = selected?.source === 'queue'
        ? (data?.queue ? data.queue.length - selected.index : null)
        : selected?.source === 'list'
            ? visibleFlatList.length - visibleFlatList.findIndex(p => p._id === selected.id)
            : null;
    const cappedLength = availableFromSelection != null && sessionLength !== 'endless' && availableFromSelection < sessionLength
        ? availableFromSelection
        : null;

    const canInitiate = !!selected;

    const initiateSession = () => {
        if (selected?.source === 'list') {
            const idx = visibleFlatList.findIndex(p => p._id === selected.id);
            if (idx === -1) return;
            beginSession(visibleFlatList.map(p => p._id), idx);
            return;
        }
        if (selected?.source === 'queue') {
            if (!data?.queue) return;
            beginSession(data.queue.map(q => q._id), selected.index);
        }
    };

    const searchInput = (
        <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search problems…"
            className={jetbrainsMono.className}
            style={{ width: '100%', boxSizing: 'border-box', background: 'oklch(11% 0.02 260)', border: `1px solid ${BORDER}`, padding: '10px 14px', fontSize: 13, color: 'oklch(92% 0.01 260)', outline: 'none' }}
        />
    );

    const problemList = (
        <>
            {filteredProblems.length === 0 && (
                <div className={jetbrainsMono.className} style={{ padding: 24, textAlign: 'center', color: TEXT_DIMMER, fontSize: 12.5 }}>No problems match &quot;{search}&quot;</div>
            )}
            {sortedCategories.map(cat => {
                const isOpen = search.trim() !== '' || expandedCategories.has(cat);
                return (
                    <div key={cat}>
                        <div onClick={() => toggleCategory(cat)} className={jetbrainsMono.className} style={{
                            position: 'sticky', top: 0, zIndex: 1, cursor: 'pointer', userSelect: 'none', display: 'flex', alignItems: 'center', gap: 8,
                            background: CARD, padding: '7px 16px', fontSize: 10, fontWeight: 700, color: BLUE, textTransform: 'uppercase', letterSpacing: '.06em', borderBottom: `1px solid ${BORDER_SOFT}`
                        }}>
                            <span style={{ display: 'inline-block', transition: 'transform 0.15s', transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)', fontSize: 9 }}>▶</span>
                            {CATEGORY_LABELS[cat] || cat} · {groupedProblems[cat].length}
                        </div>
                        {isOpen && groupedProblems[cat].map(p => {
                            const locked = p.isPremium && !isPro;
                            const isSelected = selected?.source === 'list' && selected.id === p._id;
                            const c = diffColors(p.difficulty);
                            return (
                                <div key={p._id} onClick={() => !locked && toggleListSelection(p._id)} className="cd-row" style={{
                                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
                                    padding: '12px 16px 12px 32px', cursor: locked ? 'default' : 'pointer', borderBottom: `1px solid ${BORDER_SOFT}`,
                                    opacity: locked ? 0.6 : 1, background: isSelected ? BLUE_BG : 'transparent'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                                        {locked ? <span style={{ fontSize: 12.5, flexShrink: 0 }}>🔒</span> : (
                                            <span className={jetbrainsMono.className} style={{ fontSize: 12, color: isSelected ? BLUE : TEXT_DIMMER, flexShrink: 0 }}>{isSelected ? '✓' : '○'}</span>
                                        )}
                                        <span style={{ fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.title}</span>
                                    </div>
                                    <span className={jetbrainsMono.className} style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.04em', padding: '4px 8px', background: c.bg, color: c.color, textTransform: 'uppercase', flexShrink: 0 }}>{p.difficulty}</span>
                                </div>
                            );
                        })}
                    </div>
                );
            })}
        </>
    );

    const paramOption = <T,>(current: T, value: T, onClick: () => void, label: string) => (
        <button key={label} onClick={onClick} className={`${jetbrainsMono.className} cd-param-opt`} style={{
            flex: 1, border: `1px solid ${current === value ? BLUE : BORDER}`, background: current === value ? BLUE_BG : 'oklch(11% 0.02 260)',
            color: current === value ? 'oklch(96% 0.01 260)' : TEXT_DIM, fontSize: 11, letterSpacing: '.06em', textTransform: 'uppercase', padding: '9px 6px', cursor: 'pointer'
        }}>{label}</button>
    );

    return pageWrap(
        <>
            <section style={{ maxWidth: 1440, margin: '0 auto', padding: '44px 40px 28px' }}>
                <div className={jetbrainsMono.className} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, fontSize: 11, letterSpacing: '.26em', textTransform: 'uppercase', color: BLUE }}>
                    <span style={{ width: 20, height: 1, background: BLUE }} />
                    <span>[ TRAINING MODE // NO ELO IMPACT ]</span>
                </div>
                <h1 style={{ fontSize: 48, fontWeight: 700, margin: '0 0 12px', lineHeight: 1, textTransform: 'uppercase' }}>Guided Practice<span style={{ color: BLUE }}>_</span></h1>
                <p className={jetbrainsMono.className} style={{ margin: 0, fontSize: 13, lineHeight: 1.8, color: TEXT_DIM, maxWidth: '64ch' }}>
                    &gt; The tutor unit walks the routine with you live in chat — no scoring beyond a final tally, no rating movement. Queue is assembled from your flagged subsystems.
                </p>
            </section>

            <section className="cd-practice-grid" style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 26px', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 420px', gap: 14, alignItems: 'start' }}>
                {isPro ? (
                    <div style={{ border: `1px solid ${BORDER}`, background: PANEL }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 24px', borderBottom: `1px solid ${BORDER_SOFT}`, flexWrap: 'wrap', gap: 8 }}>
                            <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER }}>Weak-spot queue · auto-assembled</span>
                            {data?.queue && <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.14em', textTransform: 'uppercase', color: BLUE }}>{data.queue.length} routine{data.queue.length === 1 ? '' : 's'} staged</span>}
                        </div>

                        {data?.noWeakCategories && (
                            <div style={{ padding: '32px 24px' }}>
                                <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Not enough data yet</div>
                                <div className={jetbrainsMono.className} style={{ color: TEXT_DIM, fontSize: 12.5, lineHeight: 1.7 }}>{data.message}</div>
                            </div>
                        )}

                        {data?.queueComplete && (
                            <div style={{ padding: '32px 24px' }}>
                                <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8, color: BLUE }}>Queue cleared</div>
                                <div className={jetbrainsMono.className} style={{ color: TEXT_DIM, fontSize: 12.5, lineHeight: 1.7 }}>{data.message}</div>
                            </div>
                        )}

                        {data?.queue && data.queue.map((q, i) => {
                            const tag = TAG_META[q.tag];
                            const c = diffColors(q.difficulty);
                            const isSelected = selected?.source === 'queue' && selected.index === i;
                            return (
                                <div key={q._id} onClick={() => toggleQueueSelection(i)} className="cd-row cd-queue-row" style={{
                                    display: 'grid', gridTemplateColumns: '56px minmax(0,1fr) 160px 120px', gap: 18, alignItems: 'center',
                                    padding: '17px 24px', borderBottom: `1px solid ${BORDER_SOFT}`, animation: 'cdBootIn .3s ease both',
                                    cursor: 'pointer', background: isSelected ? BLUE_BG : 'transparent'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                        <div style={{ width: 3, height: 40, background: tag.color }} />
                                        <span className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIMMER }}>Q-{String(i + 1).padStart(2, '0')}</span>
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
                                        <span style={{ fontFamily: chakraPetch.style.fontFamily, fontSize: 16, fontWeight: 600, color: 'oklch(93% 0.01 260)' }}>{q.title}</span>
                                        <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.06em', color: TEXT_DIM, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{q.reason}</span>
                                    </div>
                                    <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.14em', textTransform: 'uppercase', padding: '4px 8px', justifySelf: 'start', background: tag.bg, color: tag.color }}>{tag.label}</span>
                                    <span className={jetbrainsMono.className} style={{
                                        justifySelf: 'end', fontSize: 10, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase',
                                        color: isSelected ? BLUE : TEXT_DIMMER
                                    }}>
                                        {isSelected ? '✓ Selected' : 'Select'}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div style={{ border: `1px solid ${BORDER}`, background: PANEL }}>
                        <div style={{ padding: '18px 24px', borderBottom: `1px solid ${BORDER_SOFT}` }}>
                            <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER }}>Pick a problem</span>
                        </div>
                        <div style={{ padding: '16px 24px 0' }}>{searchInput}</div>
                        <div style={{ maxHeight: 520, overflowY: 'auto', marginTop: 12 }}>
                            {problemList}
                        </div>
                    </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ border: `1px solid ${BORDER}`, background: `linear-gradient(180deg,${CARD},${PANEL})`, padding: '22px 24px', position: 'relative', overflow: 'hidden' }}>
                        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 34, background: `linear-gradient(180deg,${BLUE_BG},transparent)`, animation: 'cdScanSweep 7s linear infinite', pointerEvents: 'none' }} />
                        <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 18 }}>Session parameters</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.16em', textTransform: 'uppercase', color: TEXT_DIM }}>Session length</span>
                                <div style={{ display: 'flex', gap: 6 }}>
                                    {paramOption(sessionLength, 3, () => setSessionLength(3), '3 routines')}
                                    {paramOption(sessionLength, 6, () => setSessionLength(6), '6 routines')}
                                    {paramOption(sessionLength, 'endless', () => setSessionLength('endless'), 'Endless')}
                                </div>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.16em', textTransform: 'uppercase', color: TEXT_DIM }}>Timer</span>
                                <div style={{ display: 'flex', gap: 6 }}>
                                    {paramOption(timerMode, 'off', () => setTimerMode('off'), 'Off')}
                                    {paramOption(timerMode, 'soft', () => setTimerMode('soft'), 'Soft')}
                                    {paramOption(timerMode, 'hard', () => setTimerMode('hard'), 'Hard cap')}
                                </div>
                            </div>
                        </div>

                        <div className={jetbrainsMono.className} style={{ fontSize: 11, color: selectedTitle ? BLUE : TEXT_DIMMER, marginTop: 18, lineHeight: 1.6 }}>
                            {selectedTitle ? (
                                <>Starting from: <span style={{ color: 'oklch(96% 0.01 260)' }}>{selectedTitle}</span>{' '}
                                    <span onClick={() => setSelected(null)} style={{ color: TEXT_DIMMER, cursor: 'pointer', textDecoration: 'underline' }}>clear</span>
                                    {cappedLength && (
                                        <div style={{ color: ORANGE, marginTop: 4 }}>
                                            Only {cappedLength} routine{cappedLength === 1 ? '' : 's'} available from here — session will run {cappedLength}, not {sessionLength}.
                                        </div>
                                    )}
                                </>
                            ) : 'Select a routine below to begin.'}
                        </div>

                        <button
                            onClick={initiateSession}
                            disabled={!canInitiate}
                            className={`${jetbrainsMono.className} cd-btn-primary`}
                            style={{
                                width: '100%', marginTop: 10, border: 'none', background: canInitiate ? BLUE : BORDER,
                                color: 'oklch(9% 0.02 260)', fontSize: 11, fontWeight: 700, letterSpacing: '.22em', textTransform: 'uppercase',
                                padding: 15, cursor: canInitiate ? 'pointer' : 'default',
                                clipPath: 'polygon(0 0,100% 0,100% 72%,96% 100%,0 100%)'
                            }}
                        >
                            Initiate session
                        </button>
                    </div>

                    <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '20px 22px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                            <span style={{ width: 6, height: 6, background: BLUE, animation: 'cdBlink 1.4s steps(1,end) infinite' }} />
                            <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER }}>Tutor channel</span>
                        </div>
                        <p className={jetbrainsMono.className} style={{ margin: 0, fontSize: 11.5, lineHeight: 1.8, color: TEXT_DIM }}>
                            Once you're in a routine, a live chat panel sits next to the editor — ask anything, in your own words, and the tutor answers with a guiding question or nudge instead of the solution. Chatting never affects your score.
                        </p>
                    </div>
                </div>
            </section>

            {isPro && (
                <section style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 80px' }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                        <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER }}>Or pick any problem</span>
                    </div>

                    <div style={{ marginBottom: 12, maxWidth: 500 }}>{searchInput}</div>

                    <div style={{ border: `1px solid ${BORDER}`, background: PANEL, maxHeight: 400, overflowY: 'auto', maxWidth: 700 }}>
                        {problemList}
                    </div>
                </section>
            )}

            <footer style={{ borderTop: `1px solid ${BORDER_SOFT}`, padding: '26px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, maxWidth: 1440, margin: '0 auto', flexWrap: 'wrap' }}>
                <span className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', color: TEXT_DIMMER }}>CodeDuel — stay sharp</span>
                <div className={jetbrainsMono.className} style={{ display: 'flex', gap: 20, fontSize: 11, color: TEXT_DIMMER }}>
                    <Link href="/privacy?from=practice" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy</Link>
                    <Link href="/terms?from=practice" style={{ color: 'inherit', textDecoration: 'none' }}>Terms</Link>
                </div>
            </footer>
        </>
    );
}
