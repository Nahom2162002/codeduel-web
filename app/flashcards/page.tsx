'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { JetBrains_Mono, Chakra_Petch } from 'next/font/google';
import UserMenu from '../components/UserMenu';
import UpgradeBanner from '../components/UpgradeBanner';

const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });
const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });

const BLUE = 'oklch(75% 0.15 220)';
const ORANGE = 'oklch(75% 0.15 55)';
const BLUE_BG = 'oklch(75% 0.15 220 / 0.18)';
const ORANGE_BG = 'oklch(75% 0.15 55 / 0.18)';

// Darker "control deck" surfaces on the same brand hue (260) — matches the rest of the redesign series.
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
    'bit-manipulation': 'Bit Manipulation', 'hash-table': 'Hash Map', 'two-pointers': 'Two Pointers',
    heap: 'Heap (Priority Queue)', 'sliding-window': 'Sliding Window', matrix: 'Matrix', sorting: 'Sorting',
    'union-find': 'Union-Find', 'topological-sort': 'Topological Sort', simulation: 'Simulation',
    counting: 'Counting', 'shortest-path': 'Shortest Path / BFS', 'number-theory': 'Number Theory',
    bitmask: 'Bitmask', recursion: 'Recursion', geometry: 'Geometry',
    'divide-and-conquer': 'Divide and Conquer', 'game-theory': 'Game Theory', 'linked-list': 'Linked List',
    trie: 'Trie', iterator: 'Iterator', interactive: 'Interactive', concurrency: 'Concurrency',
    queue: 'Queue', deque: 'Deque', backtracking: 'Backtracking', intervals: 'Intervals'
};

// General one-line descriptions of each pattern — flavor text for the answer
// options, not tied to any specific problem, so nothing here is a spoiler.
const PATTERN_DESCRIPTIONS: Record<string, string> = {
    trees: 'Traverse a hierarchical parent/child structure — DFS, BFS, or recursion over subtrees.',
    graphs: 'Model entities and relationships as nodes and edges; traverse for paths or connectivity.',
    'dynamic-programming': 'Break into overlapping subproblems and cache results to avoid recomputation.',
    'binary-search': 'Repeatedly halve a sorted or monotonic search space to find a target in O(log n).',
    stacks: 'LIFO structure for matching, backtracking, or resolving nested/most-recent relationships.',
    greedy: 'Make the locally optimal choice at each step and prove it reaches a global optimum.',
    'bit-manipulation': 'Operate directly on binary representation for O(1) tricks or compact state.',
    'hash-table': 'Trade space for near O(1) lookups when you need existence checks or counts fast.',
    'two-pointers': 'Converge or slide two indices — usually on sorted data or when looking for pairs.',
    heap: 'Maintain a priority queue to repeatedly pull the min or max element efficiently.',
    'sliding-window': 'Expand and contract a contiguous window over the input to track a running property.',
    matrix: 'Work over a 2D grid — traversal, transformation, or search across rows and columns.',
    sorting: 'Order the data first so a simpler pass or comparison can solve the rest.',
    'union-find': 'Track and merge disjoint sets efficiently to answer connectivity queries.',
    'topological-sort': 'Order nodes in a DAG so every edge points forward — for dependency resolution.',
    counting: 'Tally occurrences or frequencies, often with a hash map or fixed-size array.',
    'shortest-path': 'Find the minimum-cost path between nodes — BFS unweighted, Dijkstra/Bellman-Ford weighted.',
    'number-theory': 'Apply properties of integers — primes, GCD/LCM, modular arithmetic.',
    bitmask: 'Represent a subset or state as bits in an integer to enumerate or DP over combinations.',
    recursion: 'Solve the problem in terms of a smaller instance of itself, with a clear base case.',
    'divide-and-conquer': 'Split into independent subproblems, solve each, then merge the results.',
    'linked-list': 'Manipulate node-to-node pointers directly — reversal, cycle detection, merging.',
    trie: 'Store strings in a prefix tree for fast prefix lookup or dictionary matching.',
    queue: 'FIFO structure for level-order processing or maintaining arrival order.',
    deque: 'Double-ended queue — push/pop from both ends, often for sliding-window maximums.',
    backtracking: "Explore choices recursively and undo when a partial solution can't work.",
    intervals: 'Sort by start/end and sweep to merge, overlap-check, or schedule ranges.'
};

const DIFFICULTY_CLASS: Record<string, string> = { easy: 'CLASS-1', medium: 'CLASS-2', hard: 'CLASS-3' };
const OPTION_KEYS = ['A', 'B', 'C', 'D'];

interface Me { username: string; plan: string; hasHadTrial?: boolean; isTrialing?: boolean; }

interface CardData {
    _id: string;
    title: string;
    description: string;
    difficulty: 'easy' | 'medium' | 'hard';
    examples: { input: string; output: string; explanation?: string }[];
    constraints: string[];
    options: string[];
}

interface PatternStat { category: string; accuracy: number; attempts: number; }
interface Stats { totalAttempts: number; overallAccuracy: number | null; weakestPatterns: PatternStat[]; patternsByVolume: PatternStat[]; }
interface AnswerResult { correct: boolean; correctCategory: string; explanation: string; }
type CardOutcome = 'correct' | 'incorrect' | null;

function DuelIcon({ size = 22 }: { size?: number }) {
    return (
        <svg width={size} height={size * (24 / 32)} viewBox="0 0 32 24" fill="none">
            <path d="M4 4L14 12L4 20" stroke={BLUE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M28 4L18 12L28 20" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function formatElapsed(sec: number) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

type Phase = 'landing' | 'loading' | 'quiz' | 'summary';

export default function FlashcardsPage() {
    const router = useRouter();
    const [me, setMe] = useState<Me | null>(null);
    const [stats, setStats] = useState<Stats | null>(null);
    const [phase, setPhase] = useState<Phase>('landing');
    const [cards, setCards] = useState<CardData[]>([]);
    const [index, setIndex] = useState(0);
    const [selected, setSelected] = useState<string | null>(null);
    const [answer, setAnswer] = useState<AnswerResult | null>(null);
    const [answering, setAnswering] = useState(false);
    const [correctCount, setCorrectCount] = useState(0);
    const [cardOutcomes, setCardOutcomes] = useState<CardOutcome[]>([]);
    const [cardCorrectCategory, setCardCorrectCategory] = useState<(string | null)[]>([]);
    const [error, setError] = useState('');
    const [flashcardsLimitReached, setFlashcardsLimitReached] = useState(false);
    const [elapsed, setElapsed] = useState(0);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) { router.push('/login'); return; }

        Promise.all([
            fetch('/api/user/me', { headers: { authorization: `Bearer ${token}` } }).then(res => res.json()),
            fetch('/api/flashcards/stats', { headers: { authorization: `Bearer ${token}` } }).then(res => res.json())
        ]).then(([userData, statsData]) => {
            if (userData.username) setMe(userData);
            if (!statsData.error) setStats(statsData);
        }).catch(() => {});
    }, []);

    // Live per-card timer — stops once the card is answered, resets on the next card.
    useEffect(() => {
        if (phase !== 'quiz' || answer) {
            if (timerRef.current) clearInterval(timerRef.current);
            return;
        }
        setElapsed(0);
        timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000);
        return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }, [phase, index, answer]);

    const startSession = async () => {
        setPhase('loading');
        setError('');
        setFlashcardsLimitReached(false);
        const token = localStorage.getItem('token');
        try {
            const res = await fetch('/api/flashcards/session', { headers: { authorization: `Bearer ${token}` } });
            const data = await res.json();
            if (data.flashcardsLimitReached) { setFlashcardsLimitReached(true); setPhase('landing'); return; }
            if (data.error) { setError(data.error); setPhase('landing'); return; }
            setCards(data.cards);
            setIndex(0);
            setCorrectCount(0);
            setCardOutcomes(Array(data.cards.length).fill(null));
            setCardCorrectCategory(Array(data.cards.length).fill(null));
            setSelected(null);
            setAnswer(null);
            setPhase('quiz');
        } catch {
            setError('Failed to start session');
            setPhase('landing');
        }
    };

    const submitAnswer = async (category: string) => {
        if (selected) return;
        setSelected(category);
        setAnswering(true);
        const token = localStorage.getItem('token');
        try {
            const res = await fetch('/api/flashcards/answer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
                body: JSON.stringify({ problemId: cards[index]._id, selectedCategory: category })
            });
            const data = await res.json();
            if (data.error) { setError(data.error); return; }
            setAnswer(data);
            setCardOutcomes(o => o.map((v, i) => i === index ? (data.correct ? 'correct' : 'incorrect') : v));
            setCardCorrectCategory(c => c.map((v, i) => i === index ? data.correctCategory : v));
            if (data.correct) setCorrectCount(c => c + 1);
        } catch {
            setError('Failed to submit answer');
        } finally {
            setAnswering(false);
        }
    };

    const nextCard = () => {
        if (index + 1 >= cards.length) {
            setPhase('summary');
        } else {
            setIndex(i => i + 1);
            setSelected(null);
            setAnswer(null);
        }
    };

    const cdStyles = `
        @keyframes cdBlink { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }
        @keyframes cdScanSweep { from { transform: translateY(-100%); } to { transform: translateY(1400%); } }
        @keyframes cdBootIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        .cd-nav-link { transition: color .15s; }
        .cd-nav-link:hover { color: oklch(92% 0.01 260) !important; }
        .cd-btn-primary { transition: background .15s; }
        .cd-btn-primary:hover:not(:disabled) { background: oklch(82% 0.15 220) !important; }
        .cd-btn-ghost { transition: border-color .15s, color .15s; }
        .cd-btn-ghost:hover:not(:disabled) { border-color: ${BLUE} !important; color: oklch(96% 0.01 260) !important; }
        .cd-option:hover:not(:disabled) { border-color: ${BLUE} !important; }
        @media (max-width: 900px) {
            .cd-page .cd-quiz-grid { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 768px) {
            .cd-page nav { padding: 16px 20px !important; flex-wrap: wrap !important; row-gap: 12px !important; }
            .cd-page .cd-nav-left { gap: 20px !important; row-gap: 10px !important; flex-wrap: wrap !important; }
            .cd-page .cd-nav-links { gap: 16px !important; font-size: 11px !important; }
            .cd-page main, .cd-page section { padding-left: 20px !important; padding-right: 20px !important; }
            .cd-page .cd-options-grid { grid-template-columns: 1fr !important; }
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
                    <Link href="/dashboard" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Dashboard</Link>
                    <Link href="/practice" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Practice</Link>
                    <Link href="/drills" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Drills</Link>
                    <Link href="/flashcards" className="cd-nav-link" style={{ color: 'oklch(96% 0.01 260)', textDecoration: 'none', borderBottom: `2px solid ${BLUE}`, paddingBottom: 4 }}>Flashcards</Link>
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
            minHeight: '100vh',
            background: BG,
            backgroundImage: `linear-gradient(${BORDER_SOFT} 1px,transparent 1px),linear-gradient(90deg,${BORDER_SOFT} 1px,transparent 1px)`,
            backgroundSize: '56px 56px',
            color: 'oklch(96% 0.01 260)'
        }}>
            <style>{cdStyles}</style>
            {nav}
            {children}
        </div>
    );

    const sessionSize = me?.plan === 'pro' ? 10 : 5;

    if (phase === 'landing' || phase === 'loading') {
        return pageWrap(
            <main style={{ maxWidth: 720, margin: '0 auto', padding: '60px 40px 100px', textAlign: 'center' }}>
                <div className={jetbrainsMono.className} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 14, fontSize: 11, letterSpacing: '.26em', textTransform: 'uppercase', color: BLUE }}>
                    <span style={{ width: 20, height: 1, background: BLUE }} />
                    <span>[ PATTERN RECOGNITION // NO COMPILER ]</span>
                    <span style={{ width: 20, height: 1, background: BLUE }} />
                </div>
                <h1 style={{ fontSize: 44, fontWeight: 700, margin: '0 0 12px', lineHeight: 1, textTransform: 'uppercase' }}>
                    Recall Bank<span style={{ color: BLUE }}>_</span>
                </h1>
                <p className={jetbrainsMono.className} style={{ margin: '0 0 32px', fontSize: 13, lineHeight: 1.8, color: TEXT_DIM, maxWidth: '58ch', marginLeft: 'auto', marginRight: 'auto' }}>
                    &gt; See a problem, select the correct approach from four candidates. Isolates pattern recognition from implementation.
                </p>

                {stats && stats.totalAttempts > 0 && (
                    <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '20px 24px', marginBottom: 28, textAlign: 'left' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: stats.weakestPatterns.length > 0 ? 16 : 0 }}>
                            <span className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase', color: TEXT_DIM }}>Accuracy · last 30 days</span>
                            <span className={jetbrainsMono.className} style={{ fontSize: 22, fontWeight: 700, color: BLUE }}>{stats.overallAccuracy}%</span>
                        </div>
                        {stats.weakestPatterns.length > 0 && (
                            <div>
                                <p className={jetbrainsMono.className} style={{ fontSize: 9, color: TEXT_DIMMER, textTransform: 'uppercase', letterSpacing: '.16em', margin: '0 0 8px' }}>Weakest patterns</p>
                                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                    {stats.weakestPatterns.map(w => (
                                        <span key={w.category} className={jetbrainsMono.className} style={{ fontSize: 11, background: ORANGE_BG, color: ORANGE, padding: '5px 10px', border: `1px solid oklch(30% 0.06 55)` }}>
                                            {CATEGORY_LABELS[w.category] || w.category} · {w.accuracy}%
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {flashcardsLimitReached ? (
                    <UpgradeBanner hasHadTrial={me?.hasHadTrial} reason="flashcards" />
                ) : (
                    <>
                        {error && <div className={jetbrainsMono.className} style={{ color: ORANGE, fontSize: 12.5, marginBottom: 16 }}>&gt; {error}</div>}
                        <button
                            onClick={startSession}
                            disabled={phase === 'loading'}
                            className={`${jetbrainsMono.className} cd-btn-primary`}
                            style={{
                                border: 'none', background: BLUE, color: 'oklch(9% 0.02 260)', fontSize: 13, fontWeight: 700,
                                letterSpacing: '.14em', textTransform: 'uppercase', padding: '15px 30px', cursor: phase === 'loading' ? 'default' : 'pointer',
                                clipPath: 'polygon(0 0,100% 0,100% 70%,94% 100%,0 100%)'
                            }}
                        >
                            {phase === 'loading' ? 'Loading…' : `Start session · ${sessionSize} cards`}
                        </button>
                    </>
                )}
            </main>
        );
    }

    if (phase === 'summary') {
        const pct = Math.round((correctCount / cards.length) * 100);
        return pageWrap(
            <main style={{ maxWidth: 520, margin: '0 auto', padding: '90px 24px', textAlign: 'center' }}>
                <div className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 14 }}>Session complete</div>
                <div className={jetbrainsMono.className} style={{ fontSize: 56, fontWeight: 700, color: BLUE, marginBottom: 8 }}>{pct}%</div>
                <div className={jetbrainsMono.className} style={{ fontSize: 14, color: TEXT_DIM, marginBottom: 32 }}>{correctCount}/{cards.length} correct</div>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                    <button onClick={startSession} className={`${jetbrainsMono.className} cd-btn-primary`} style={{
                        border: 'none', background: BLUE, color: 'oklch(9% 0.02 260)', fontSize: 12, fontWeight: 700,
                        letterSpacing: '.1em', textTransform: 'uppercase', padding: '13px 22px', cursor: 'pointer'
                    }}>
                        Start another session
                    </button>
                    <Link href="/problems" className={`${jetbrainsMono.className} cd-btn-ghost`} style={{
                        color: TEXT_DIM, border: `1px solid ${BORDER}`, fontSize: 12, fontWeight: 700,
                        letterSpacing: '.1em', textTransform: 'uppercase', padding: '13px 22px', textDecoration: 'none'
                    }}>
                        Back to problems
                    </Link>
                </div>
            </main>
        );
    }

    // phase === 'quiz'
    const card = cards[index];

    return pageWrap(
        <>
            <section style={{ maxWidth: 1440, margin: '0 auto', padding: '36px 40px 22px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 32, flexWrap: 'wrap' }}>
                <div>
                    <div className={jetbrainsMono.className} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, fontSize: 11, letterSpacing: '.26em', textTransform: 'uppercase', color: BLUE }}>
                        <span style={{ width: 20, height: 1, background: BLUE }} />
                        <span>[ PATTERN RECOGNITION // NO COMPILER ]</span>
                    </div>
                    <h1 style={{ fontSize: 44, fontWeight: 700, margin: 0, lineHeight: 1, textTransform: 'uppercase' }}>
                        Recall Bank<span style={{ color: BLUE }}>_</span>
                    </h1>
                </div>
                <div style={{ display: 'flex', gap: 14 }}>
                    <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '12px 18px', textAlign: 'right' }}>
                        <div className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.16em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 5 }}>Card</div>
                        <div className={jetbrainsMono.className} style={{ fontSize: 20, color: 'oklch(93% 0.01 260)' }}>{String(index + 1).padStart(2, '0')}<span style={{ color: TEXT_DIMMER }}>/{String(cards.length).padStart(2, '0')}</span></div>
                    </div>
                    <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '12px 18px', textAlign: 'right' }}>
                        <div className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.16em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 5 }}>Hit rate</div>
                        <div className={jetbrainsMono.className} style={{ fontSize: 20, color: BLUE }}>{correctCount}/{index}</div>
                    </div>
                </div>
            </section>

            <section style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 20px', display: 'flex', gap: 4 }}>
                {cards.map((_, i) => {
                    const outcome = cardOutcomes[i];
                    const bg = outcome === 'correct' ? BLUE : outcome === 'incorrect' ? ORANGE : i === index ? ORANGE : BORDER_SOFT;
                    return <div key={i} style={{ flex: 1, height: 6, background: bg }} />;
                })}
            </section>

            <section className="cd-quiz-grid" style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 60px', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 360px', gap: 14, alignItems: 'start' }}>
                <div style={{ border: `1px solid ${BORDER}`, background: `linear-gradient(180deg,${CARD},${PANEL})`, position: 'relative', overflow: 'hidden' }}>
                    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 40, background: `linear-gradient(180deg,${BLUE_BG},transparent)`, animation: 'cdScanSweep 9s linear infinite', pointerEvents: 'none' }} />
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 26px', borderBottom: `1px solid ${BORDER_SOFT}`, flexWrap: 'wrap', gap: 8 }}>
                        <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER }}>Card {String(index + 1).padStart(2, '0')} · pattern query</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ width: 6, height: 6, background: BLUE, animation: answer ? 'none' : 'cdBlink 1.2s steps(1,end) infinite', opacity: answer ? 0.4 : 1 }} />
                            <span className={jetbrainsMono.className} style={{ fontSize: 11, color: BLUE }}>{formatElapsed(elapsed)} elapsed</span>
                        </div>
                    </div>

                    <div style={{ padding: '30px 26px 26px' }}>
                        <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.2em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 12 }}>Problem statement</div>
                        <h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 10px', textTransform: 'uppercase' }}>{card.title}</h2>
                        <p style={{ margin: '0 0 14px', fontSize: 14.5, lineHeight: 1.7, color: 'oklch(88% 0.01 260)', whiteSpace: 'pre-wrap' }}>{card.description}</p>
                        {card.examples[0] && (
                            <div className={jetbrainsMono.className} style={{ background: 'oklch(11% 0.02 260)', border: `1px solid ${BORDER_SOFT}`, padding: 14, marginBottom: 16, fontSize: 12 }}>
                                <div style={{ marginBottom: 4, color: TEXT_DIM, whiteSpace: 'pre-wrap' }}>Input: {card.examples[0].input}</div>
                                <div style={{ color: TEXT_DIM, whiteSpace: 'pre-wrap' }}>Output: {card.examples[0].output}</div>
                            </div>
                        )}
                        <p className={jetbrainsMono.className} style={{ margin: '0 0 26px', fontSize: 11, color: TEXT_DIMMER }}>
                            CONSTRAINTS: {card.constraints.length > 0 ? card.constraints.slice(0, 2).join(' · ') + ' · ' : ''}{DIFFICULTY_CLASS[card.difficulty] || 'CLASS-2'}
                        </p>

                        <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.2em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 12 }}>Select approach</div>
                        <div className="cd-options-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 10 }}>
                            {card.options.map((opt, i) => {
                                const isSelected = selected === opt;
                                const isCorrectOpt = answer && opt === answer.correctCategory;
                                let border = BORDER;
                                let bg = CARD;
                                let titleColor = 'oklch(93% 0.01 260)';
                                if (answer) {
                                    if (isCorrectOpt) { border = BLUE; bg = BLUE_BG; titleColor = BLUE; }
                                    else if (isSelected) { border = ORANGE; bg = ORANGE_BG; titleColor = ORANGE; }
                                } else if (isSelected) {
                                    border = BLUE; bg = BLUE_BG;
                                }
                                return (
                                    <button
                                        key={opt}
                                        onClick={() => submitAnswer(opt)}
                                        disabled={!!selected}
                                        className={`${jetbrainsMono.className} cd-option`}
                                        style={{
                                            textAlign: 'left', border: `1px solid ${border}`, background: bg, padding: 16,
                                            cursor: selected ? 'default' : 'pointer', display: 'flex', gap: 12, alignItems: 'flex-start',
                                            animation: 'cdBootIn .3s ease both'
                                        }}
                                    >
                                        <span style={{ fontSize: 11, color: TEXT_DIM, border: `1px solid ${border}`, padding: '3px 7px', flexShrink: 0 }}>{OPTION_KEYS[i]}</span>
                                        <span style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                                            <span style={{ fontFamily: chakraPetch.style.fontFamily, fontSize: 14.5, fontWeight: 600, color: titleColor, textTransform: 'uppercase', letterSpacing: '.02em' }}>{CATEGORY_LABELS[opt] || opt}</span>
                                            <span style={{ fontSize: 10.5, lineHeight: 1.6, color: TEXT_DIM }}>{PATTERN_DESCRIPTIONS[opt] || ''}</span>
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        {answering && !answer && (
                            <div className={jetbrainsMono.className} style={{ fontSize: 12, color: TEXT_DIMMER, marginTop: 16 }}>&gt; checking…</div>
                        )}

                        {answer && (
                            <div style={{ marginTop: 20, border: `1px solid ${answer.correct ? 'oklch(75% 0.15 220 / 0.4)' : 'oklch(30% 0.06 55)'}`, background: answer.correct ? BLUE_BG : ORANGE_BG, padding: '18px 20px' }}>
                                <div className={jetbrainsMono.className} style={{ fontWeight: 700, marginBottom: 8, fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase', color: answer.correct ? BLUE : ORANGE }}>
                                    {answer.correct ? '✓ Correct' : `✕ Not quite — it's ${CATEGORY_LABELS[answer.correctCategory] || answer.correctCategory}`}
                                </div>
                                <p style={{ fontSize: 13.5, lineHeight: 1.6, color: 'oklch(88% 0.01 260)', margin: '0 0 16px' }}>{answer.explanation}</p>
                                <button
                                    onClick={nextCard}
                                    className={`${jetbrainsMono.className} cd-btn-primary`}
                                    style={{
                                        border: 'none', background: BLUE, color: 'oklch(9% 0.02 260)', fontSize: 11.5, fontWeight: 700,
                                        letterSpacing: '.1em', textTransform: 'uppercase', padding: '10px 20px', cursor: 'pointer'
                                    }}
                                >
                                    {index + 1 >= cards.length ? 'See results →' : 'Next card →'}
                                </button>
                            </div>
                        )}
                        {error && <div className={jetbrainsMono.className} style={{ color: ORANGE, fontSize: 12, marginTop: 12 }}>&gt; {error}</div>}
                    </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '20px 22px' }}>
                        <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 16 }}>Session log</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {cards.slice(0, index + 1).map((c, i) => {
                                const outcome = cardOutcomes[i];
                                const correctCat = cardCorrectCategory[i];
                                const color = outcome === 'correct' ? BLUE : outcome === 'incorrect' ? ORANGE : ORANGE;
                                const mark = outcome === 'correct' ? '✓' : outcome === 'incorrect' ? '✕' : '·';
                                const label = outcome && correctCat
                                    ? `${c.title} → ${CATEGORY_LABELS[correctCat] || correctCat}`
                                    : `${c.title} → in progress`;
                                return (
                                    <div key={c._id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', background: CARD, borderLeft: `2px solid ${color}` }}>
                                        <span className={jetbrainsMono.className} style={{ fontSize: 10, color }}>{String(i + 1).padStart(2, '0')} {mark}</span>
                                        <span className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIM, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '20px 22px' }}>
                        <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 16 }}>Recognition by subsystem</div>
                        {stats && stats.patternsByVolume.length > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                {stats.patternsByVolume.slice(0, 4).map(r => {
                                    const color = r.accuracy >= 60 ? BLUE : ORANGE;
                                    return (
                                        <div key={r.category} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                            <div className={jetbrainsMono.className} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: TEXT_DIM }}>
                                                <span>{CATEGORY_LABELS[r.category] || r.category}</span><span style={{ color }}>{r.accuracy}%</span>
                                            </div>
                                            <div style={{ height: 5, background: 'oklch(11% 0.02 260)', border: `1px solid ${BORDER_SOFT}`, padding: 1 }}>
                                                <div style={{ height: '100%', width: `${r.accuracy}%`, background: `repeating-linear-gradient(90deg,${color} 0 4px,oklch(11% 0.02 260) 4px 6px)` }} />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className={jetbrainsMono.className} style={{ fontSize: 11.5, color: TEXT_DIMMER, textAlign: 'center', padding: '10px 0' }}>Not enough data yet.</div>
                        )}
                    </div>

                    <button onClick={startSession} className={`${jetbrainsMono.className} cd-btn-primary`} style={{
                        border: 'none', background: BLUE, color: 'oklch(9% 0.02 260)', fontSize: 11, fontWeight: 700,
                        letterSpacing: '.22em', textTransform: 'uppercase', padding: 16, cursor: 'pointer',
                        clipPath: 'polygon(0 0,100% 0,100% 74%,96% 100%,0 100%)'
                    }}>
                        New session · {sessionSize} cards
                    </button>
                </div>
            </section>
        </>
    );
}
