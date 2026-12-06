'use client';
import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { Chakra_Petch, JetBrains_Mono } from 'next/font/google';
import UpgradeBanner from '../../components/UpgradeBanner';
import { ThemeToggle, useTheme } from '../../components/ThemeProvider';
import { defineMonacoThemes, MONACO_THEME_NAME } from '@/lib/monacoThemes';
import posthog from 'posthog-js';
import { AI_PACES, AI_PACE_ELO_MULTIPLIER, DEFAULT_AI_PACE, type AiPace } from '../../../lib/aiPaceHandicap';
import { pickRivalTaunt } from '../../../lib/rivalTaunts';
import { formatHeadToHead, getRivalConfidence } from '../../../lib/rivalryTitles';
import { playSubmitSound } from '../../../lib/sounds';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false });

const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });

const BLUE = 'oklch(75% 0.15 220)';
const ORANGE = 'oklch(75% 0.15 55)';
const BLUE_BG = 'oklch(75% 0.15 220 / 0.18)';
const ORANGE_BG = 'oklch(75% 0.15 55 / 0.18)';
const NEUTRAL_BG = 'var(--cd-neutral-bg)';
const NEUTRAL = 'var(--cd-text-soft)';
const BG = 'var(--cd-bg)';
const PANEL = 'var(--cd-panel)';
const CARD = 'var(--cd-card)';
const BORDER = 'var(--cd-border)';
const TEXT_DIM = 'var(--cd-text-dim)';
const TEXT_DIMMER = 'var(--cd-text-dimmer)';

const kbdStyle: React.CSSProperties = {
    display: 'inline-block',
    padding: '1px 5px',
    border: `1px solid ${BORDER}`,
    borderBottom: `2px solid ${BORDER}`,
    borderRadius: 3,
    background: PANEL,
    color: TEXT_DIM,
    fontSize: 10.5
};

interface Problem {
    _id: string;
    title: string;
    description: string;
    difficulty: 'easy' | 'medium' | 'hard';
    category: string;
    examples: { input: string; output: string; explanation?: string }[];
    constraints: string[];
    hints: string[];
    starterCode: Record<string, string>;
    isPremium: boolean;
}

interface ProblemSummary {
    _id: string;
    title: string;
    difficulty: 'easy' | 'medium' | 'hard';
}

interface Me {
    rivalName: string | null;
    recentResults: ('win' | 'loss' | 'draw')[];
    stats: { wins: number; losses: number; draws: number };
}

const LANGUAGES = [
    { value: 'python', label: 'Python' },
    { value: 'javascript', label: 'JavaScript' },
    { value: 'typescript', label: 'TypeScript' },
    { value: 'java', label: 'Java' },
    { value: 'cpp', label: 'C++' },
    { value: 'c', label: 'C' },
    { value: 'csharp', label: 'C#' },
    { value: 'rust', label: 'Rust' },
    { value: 'go', label: 'Go' }
];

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

// Purely decorative scaffold text revealed character-by-character in sync with
// AI's real typing pace (see startLiveSolve) — never the AI's actual
// solution, so there's nothing to read or copy mid-duel.
const AI_PLACEHOLDER: Record<string, string> = {
    python: `import json
import sys
from collections import defaultdict

def solve(data):
    seen = {}
    left = 0
    best = 0

    for right, value in enumerate(data):
        if value in seen and seen[value] >= left:
            left = seen[value] + 1
        seen[value] = right
        best = max(best, right - left + 1)

    stack = []
    for item in data:
        while stack and stack[-1] > item:
            stack.pop()
        stack.append(item)

    memo = {}
    def helper(i, j):
        if (i, j) in memo:
            return memo[(i, j)]
        if i >= j:
            return 0
        best_val = float('inf')
        for k in range(i, j):
            cost = helper(i, k) + helper(k + 1, j)
            best_val = min(best_val, cost)
        memo[(i, j)] = best_val
        return best_val

    return best
`,
    javascript: `function solve(data) {
    const seen = new Map();
    let left = 0;
    let best = 0;

    for (let right = 0; right < data.length; right++) {
        const value = data[right];
        if (seen.has(value) && seen.get(value) >= left) {
            left = seen.get(value) + 1;
        }
        seen.set(value, right);
        best = Math.max(best, right - left + 1);
    }

    const stack = [];
    for (const item of data) {
        while (stack.length && stack[stack.length - 1] > item) {
            stack.pop();
        }
        stack.push(item);
    }

    const memo = new Map();
    function helper(i, j) {
        const key = i + ',' + j;
        if (memo.has(key)) return memo.get(key);
        if (i >= j) return 0;
        let bestVal = Infinity;
        for (let k = i; k < j; k++) {
            bestVal = Math.min(bestVal, helper(i, k) + helper(k + 1, j));
        }
        memo.set(key, bestVal);
        return bestVal;
    }

    return best;
}
`,
    java: `import java.util.*;

class Solution {
    public int solve(int[] data) {
        Map<Integer, Integer> seen = new HashMap<>();
        int left = 0;
        int best = 0;

        for (int right = 0; right < data.length; right++) {
            int value = data[right];
            if (seen.containsKey(value) && seen.get(value) >= left) {
                left = seen.get(value) + 1;
            }
            seen.put(value, right);
            best = Math.max(best, right - left + 1);
        }

        Deque<Integer> stack = new ArrayDeque<>();
        for (int item : data) {
            while (!stack.isEmpty() && stack.peek() > item) {
                stack.pop();
            }
            stack.push(item);
        }

        int[][] memo = new int[data.length + 1][data.length + 1];
        for (int[] row : memo) Arrays.fill(row, -1);

        return best;
    }
}
`
};

// Turns the decorative placeholder into unreadable symbol-soup while keeping
// whitespace, punctuation and brackets intact — so it still reads as "code
// shaped" (indentation, line breaks) without ever showing real words.
const SYMBOL_POOL = ['#', '$', '%', '&', '*', '+', '=', '~', '^', '?', '!', '@'];

function obfuscateCode(template: string): string {
    let out = '';
    for (const ch of template) {
        out += /[A-Za-z0-9]/.test(ch) ? SYMBOL_POOL[Math.floor(Math.random() * SYMBOL_POOL.length)] : ch;
    }
    return out;
}

function diffColors(d: string) {
    if (d === 'easy') return { bg: BLUE_BG, color: BLUE };
    if (d === 'hard') return { bg: ORANGE_BG, color: ORANGE };
    return { bg: NEUTRAL_BG, color: NEUTRAL };
}

function DuelIcon({ size = 24 }: { size?: number }) {
    return (
        <svg width={size} height={size * (24 / 32)} viewBox="0 0 32 24" fill="none">
            <path d="M4 4L14 12L4 20" stroke={BLUE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M28 4L18 12L28 20" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

export default function DuelPage() {
    const { id } = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const isRevenge = searchParams.get('revenge') === '1';
    const { theme } = useTheme();
    const [problem, setProblem] = useState<Problem | null>(null);
    const [problemList, setProblemList] = useState<ProblemSummary[]>([]);
    const [me, setMe] = useState<Me | null>(null);
    const rivalLabel = me?.rivalName || 'Rival';
    const rivalConfidence = getRivalConfidence(me?.recentResults || []);
    const [menuOpen, setMenuOpen] = useState(false);
    const [language, setLanguage] = useState('python');
    const [pace, setPace] = useState<AiPace>(DEFAULT_AI_PACE);
    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [timer, setTimer] = useState(0);
    const [timerActive, setTimerActive] = useState(false);
    const [showHint, setShowHint] = useState(false);
    const [limitReached, setLimitReached] = useState(false);
    const [aiDots, setAiDots] = useState(1);
    const [aiChars, setAiChars] = useState(0);
    const [aiCipher, setAiCipher] = useState('');
    const [aiSolving, setAiSolving] = useState(false);
    const [aiDone, setAiDone] = useState(false);
    const [aiElapsed, setAiElapsed] = useState(0);
    const [pasteBlocked, setPasteBlocked] = useState(false);
    const pasteBlockedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const startTimeRef = useRef<number>(0);
    const aiTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const aiStartRef = useRef<number>(0);
    // Ties a live-solve stream to the specific duel attempt that kicked it
    // off (see startLiveSolve/handleSubmit) so /api/duels can look up the
    // exact matching LiveSolveSession instead of just "whatever's newest for
    // this problem+language" — the latter went stale whenever a problem was
    // retried or switched away from before its stream finished.
    const solveTokenRef = useRef<string>('');
    // Cancels the in-flight live-solve fetch/stream when the user switches
    // problems (see the menu below, which navigates to /duel/[id] without
    // unmounting this component) or leaves the page entirely, so a stale
    // stream from the PREVIOUS attempt can't keep calling setState and
    // clobber the next one's fresh "Waiting for you to start" state.
    const liveSolveAbortRef = useRef<AbortController | null>(null);
    // The Shift+Enter submit shortcut is wired up once, inside Monaco's
    // onMount (see handleEditorMount) — that callback doesn't re-run on
    // every render, so it can't close over fresh `submitting`/`handleSubmit`
    // values directly. These refs are kept current below and read from
    // inside that one-time closure instead.
    const submittingRef = useRef(false);
    const handleSubmitRef = useRef<() => void>(() => {});

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) { router.push('/login'); return; }

        // Switching problems via the in-duel menu (see problemList below)
        // navigates to /duel/[id] without unmounting this component — Next.js
        // reuses the same instance across same-route param changes — so
        // without an explicit reset here, a still-active timer/live-solve
        // stream from the PREVIOUS problem would bleed into this one instead
        // of the fresh state a real page load would have. This is also why
        // AI sometimes appeared to "finish in 0 seconds" with no code
        // shown: the new problem inherited timerActive=true from the old one,
        // so typing never re-triggered startLiveSolve at all.
        liveSolveAbortRef.current?.abort();
        if (timerRef.current) clearInterval(timerRef.current);
        if (aiTimerRef.current) clearInterval(aiTimerRef.current);
        solveTokenRef.current = '';
        setTimerActive(false);
        setTimer(0);
        setSubmitting(false);
        setError('');
        setAiChars(0);
        setAiCipher('');
        setAiSolving(false);
        setAiDone(false);
        setAiElapsed(0);
        setLimitReached(false);
        setPasteBlocked(false);

        const loadData = async () => {
            try {
                const [problemRes, meRes, listRes] = await Promise.all([
                    fetch(`/api/problems/${id}`, {
                        headers: { authorization: `Bearer ${token}` }
                    }),
                    fetch('/api/user/me', {
                        headers: { authorization: `Bearer ${token}` }
                    }),
                    fetch('/api/problems', {
                        headers: { authorization: `Bearer ${token}` }
                    })
                ]);

                const problemData = await problemRes.json();
                const meData = await meRes.json();
                const listData = await listRes.json();

                if (problemData.error) {
                    setError(problemData.error);
                } else {
                    setProblem(problemData);
                    setCode(problemData.starterCode.python || '');
                }

                if (Array.isArray(listData)) setProblemList(listData);
                if (meData?.stats) setMe(meData);
                setLoading(false);
            } catch {
                setError('Failed to load problem');
                setLoading(false);
            }
        };

        loadData();
    }, [id]);

    // Animate "AI is coding..." dots while a submission is in flight
    useEffect(() => {
        if (!submitting) return;
        const dotTimer = setInterval(() => {
            setAiDots(d => (d % 3) + 1);
        }, 500);
        return () => clearInterval(dotTimer);
    }, [submitting]);

    useEffect(() => {
        return () => {
            liveSolveAbortRef.current?.abort();
            if (timerRef.current) clearInterval(timerRef.current);
            if (aiTimerRef.current) clearInterval(aiTimerRef.current);
            if (pasteBlockedTimerRef.current) clearTimeout(pasteBlockedTimerRef.current);
        };
    }, []);

    // Kicks off AI solving the same problem live, in sync with the user's own
    // timer. Only ever receives how many characters landed per chunk — never the
    // actual text — so the pane can mirror AI's real pace without leaking
    // the solution before the user submits their own.
    const startLiveSolve = async (lang: string, chosenPace: AiPace, solveToken: string) => {
        const controller = new AbortController();
        liveSolveAbortRef.current = controller;

        setAiSolving(true);
        setAiCipher(obfuscateCode(AI_PLACEHOLDER[lang] || AI_PLACEHOLDER.python));
        aiStartRef.current = Date.now();
        aiTimerRef.current = setInterval(() => {
            setAiElapsed(Math.floor((Date.now() - aiStartRef.current) / 1000));
        }, 1000);

        const token = localStorage.getItem('token');

        try {
            const res = await fetch('/api/duels/live-solve', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ problemId: id, language: lang, pace: chosenPace, solveToken }),
                signal: controller.signal
            });

            if (!res.ok || !res.body) return;

            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';
                for (const line of lines) {
                    const n = parseInt(line, 10);
                    if (!Number.isNaN(n)) setAiChars(c => c + n);
                }
            }
        } catch {
            // Decorative only (including a deliberate abort from switching/leaving
            // the problem) — submission still works via the server-side fallback.
        } finally {
            if (aiTimerRef.current) clearInterval(aiTimerRef.current);
            // A stale/abandoned run reaching here (problem switched, or the page
            // left) must not announce "finished" over whatever the next attempt
            // has already started rendering.
            if (!controller.signal.aborted) {
                setAiSolving(false);
                setAiDone(true);
            }
        }
    };

    // Start timer when user first types
    const handleCodeChange = (value: string | undefined) => {
        setCode(value || '');
        if (!timerActive) {
            setTimerActive(true);
            startTimeRef.current = Date.now();
            timerRef.current = setInterval(() => {
                setTimer(Math.floor((Date.now() - startTimeRef.current) / 1000));
            }, 1000);
            if (problem) {
                posthog.capture('duel_started', {
                    problemId: id,
                    language,
                    difficulty: problem.difficulty,
                    category: problem.category
                });
            }
            solveTokenRef.current = crypto.randomUUID();
            startLiveSolve(language, pace, solveTokenRef.current);
        }
    };

    // Duels score on speed, so pasting in a pre-written solution defeats the
    // point. Copy/cut are blocked too so a solution can't be typed once and
    // pasted into another duel. Sandbox/Practice/Step/Drills are unaffected —
    // this only mounts on the duel editor.
    const notifyClipboardBlocked = () => {
        setPasteBlocked(true);
        if (pasteBlockedTimerRef.current) clearTimeout(pasteBlockedTimerRef.current);
        pasteBlockedTimerRef.current = setTimeout(() => setPasteBlocked(false), 2500);
    };

    const blockClipboard = (e: Event) => {
        e.preventDefault();
        e.stopPropagation();
        notifyClipboardBlocked();
    };

    const handleEditorMount = (editorInstance: any) => {
        const node = editorInstance.getDomNode();
        if (!node) return;

        // Catches the right-click menu and any native OS-level paste.
        node.addEventListener('paste', blockClipboard, true);
        node.addEventListener('copy', blockClipboard, true);
        node.addEventListener('cut', blockClipboard, true);

        // When the browser grants async Clipboard API access, Monaco's own
        // Ctrl/Cmd+V/C/X keybindings read/write the clipboard directly and
        // never fire a native paste/copy/cut DOM event at all — bypassing the
        // listeners above entirely. A capture-phase keydown listener on this
        // editor's own DOM node runs before Monaco's internal handler on its
        // inner textarea ever sees the event, so stopping it here pre-empts
        // that path too. This is scoped to this one DOM node/editor instance
        // only — unlike `editor.addCommand`, which registers against Monaco's
        // shared keybinding service and (confirmed the hard way) leaks to
        // every other editor on the site, since it isn't torn down when this
        // component unmounts.
        const onKeyDown = (e: KeyboardEvent) => {
            const key = e.key.toLowerCase();
            if ((e.ctrlKey || e.metaKey) && (key === 'v' || key === 'c' || key === 'x')) {
                blockClipboard(e);
                return;
            }
            // Shift+Enter submits straight from the editor — the click itself
            // costs a second or two of reach-for-the-mouse time that, in a
            // race against AI, is worth shaving off. Guarded on the same
            // ref handleSubmit itself checks, so this can't double-fire a
            // submission that's already in flight.
            if (e.shiftKey && e.key === 'Enter' && !submittingRef.current) {
                e.preventDefault();
                e.stopPropagation();
                handleSubmitRef.current();
            }
        };
        node.addEventListener('keydown', onKeyDown, true);

        editorInstance.onDidDispose(() => {
            node.removeEventListener('paste', blockClipboard, true);
            node.removeEventListener('copy', blockClipboard, true);
            node.removeEventListener('cut', blockClipboard, true);
            node.removeEventListener('keydown', onKeyDown, true);
        });
    };

    // Change language
    const handleLanguageChange = (lang: string) => {
        setLanguage(lang);
        if (problem) {
            setCode(problem.starterCode[lang] || '');
        }
    };

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    const handleSubmit = async () => {
        if (!code.trim()) { setError('Please write your solution first'); return; }

        // Stop timer
        if (timerRef.current) clearInterval(timerRef.current);
        setTimerActive(false);
        setSubmitting(true);
        setError('');
        playSubmitSound();

        const token = localStorage.getItem('token');
        const userTime = timerActive ? Math.floor((Date.now() - startTimeRef.current) / 1000) : timer;

        try {
            const res = await fetch('/api/duels', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    problemId: id,
                    language,
                    userCode: code,
                    userTime,
                    pace,
                    solveToken: solveTokenRef.current
                })
            });

            const data = await res.json();

            if (data.limitReached) {
                setLimitReached(true);
                setSubmitting(false);
                return;
            }

            if (data.error) {
                setError(data.error);
                setSubmitting(false);
                return;
            }

            posthog.capture('duel_submitted', {
                problemId: id,
                language,
                userTime: timer
            });

            // Navigate to results page
            router.push(`/results/${data.duelId}`);
        } catch {
            setError('Submission failed. Please try again.');
            setSubmitting(false);
        }
    };

    // Keep the Shift+Enter handler inside handleEditorMount (which only runs
    // once, at editor mount) reading the current submitting state and the
    // current handleSubmit closure instead of whatever they were at mount.
    useEffect(() => { submittingRef.current = submitting; }, [submitting]);
    useEffect(() => { handleSubmitRef.current = handleSubmit; });

    if (loading) return (
        <div className={chakraPetch.className} style={{ minHeight: '100vh', background: BG, color: 'var(--cd-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className={jetbrainsMono.className} style={{ fontSize: 12, letterSpacing: '.16em', textTransform: 'uppercase', color: TEXT_DIM }}>Loading problem…</span>
        </div>
    );

    if (error && !problem) return (
        <div className={chakraPetch.className} style={{ minHeight: '100vh', background: BG, color: ORANGE, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {error}
        </div>
    );

    if (!problem) return null;

    const diffBadge = diffColors(problem.difficulty);
    const aiDisplayCode = aiCipher.slice(0, aiChars);

    return (
        <div className={`${chakraPetch.className} duel-page`} style={{
            background: BG,
            color: 'var(--cd-text)',
            height: '100vh',
            display: 'flex',
            flexDirection: 'column',
            boxSizing: 'border-box'
        }}>
            <style>{`
                @keyframes cdBlink { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }
                .duel-submit:hover:not(:disabled) { background: oklch(82% 0.15 220) !important; }
                .duel-hint-btn:hover { border-color: ${BLUE} !important; color: var(--cd-text) !important; }
                .duel-menu-row:hover { background: ${CARD} !important; }
                @media (max-width: 1024px) {
                    .duel-page .duel-nav { flex-wrap: wrap !important; height: auto !important; padding: 10px 16px !important; row-gap: 8px !important; }
                    .duel-page .duel-nav-left { gap: 10px !important; flex-wrap: wrap !important; row-gap: 6px !important; }
                    .duel-page .duel-nav-right { gap: 10px !important; }
                    .duel-page .duel-divider { display: none !important; }
                    .duel-page .duel-category { display: none !important; }
                    .duel-page .duel-columns { flex-direction: column !important; overflow-y: auto !important; }
                    .duel-page .duel-problem-panel { width: 100% !important; border-right: none !important; border-bottom: 1px solid ${BORDER} !important; }
                    .duel-page .duel-editor-panel { width: 100% !important; flex: none !important; border-right: none !important; border-bottom: 1px solid ${BORDER} !important; }
                    .duel-page .duel-ai-panel { width: 100% !important; flex: none !important; }
                    .duel-page .duel-editor-mount { flex: none !important; height: 420px !important; min-height: 420px !important; }
                    .duel-page .duel-ai-mount { flex: none !important; height: 360px !important; min-height: 360px !important; }
                    .duel-page .duel-submit-hint { display: none !important; }
                }
            `}</style>
            <nav className="duel-nav" style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 32px',
                borderBottom: `1px solid ${BORDER}`,
                flexShrink: 0
            }}>
                <div className="duel-nav-left" style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                    <Link href="/problems" style={{ display: 'flex', alignItems: 'center', gap: 9, textDecoration: 'none', color: 'var(--cd-text)', fontWeight: 700, fontSize: 17 }}>
                        <DuelIcon />
                        <span className={chakraPetch.className}>CodeDuel</span>
                    </Link>
                    <div className="duel-divider" style={{ width: 1, height: 22, background: BORDER }} />

                    <div style={{ position: 'relative' }}>
                        <div
                            onClick={() => setMenuOpen(m => !m)}
                            style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 600, userSelect: 'none' }}
                        >
                            {problem.title}
                            <span style={{ fontSize: 11, color: TEXT_DIMMER, transform: menuOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.15s' }}>▾</span>
                        </div>

                        {menuOpen && (
                            <>
                                <div onClick={() => setMenuOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 99 }} />
                                <div style={{
                                    position: 'absolute', top: 32, left: 0, width: 280,
                                    background: PANEL, border: `1px solid ${BORDER}`,
                                    padding: 8, zIndex: 100,
                                    boxShadow: '0 12px 32px oklch(0% 0 0 / 0.5)', maxHeight: 340, overflowY: 'auto'
                                }}>
                                    {problemList.map(p => {
                                        const c = diffColors(p.difficulty);
                                        const active = p._id === id;
                                        return (
                                            <div
                                                key={p._id}
                                                onClick={() => { setMenuOpen(false); router.push(`/duel/${p._id}`); }}
                                                className="duel-menu-row"
                                                style={{
                                                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
                                                    padding: '10px 12px', cursor: 'pointer',
                                                    color: 'var(--cd-text-secondary)', background: active ? BLUE_BG : 'transparent', fontSize: 14
                                                }}
                                            >
                                                <span>{p.title}</span>
                                                <span className={jetbrainsMono.className} style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.04em', padding: '4px 8px', background: c.bg, color: c.color, textTransform: 'uppercase' }}>
                                                    {p.difficulty}
                                                </span>
                                            </div>
                                        );
                                    })}
                                    <Link
                                        href="/problems"
                                        style={{ display: 'block', textAlign: 'center', marginTop: 6, padding: 10, borderTop: `1px solid ${BORDER}`, textDecoration: 'none', color: BLUE, fontSize: 13, fontWeight: 600 }}
                                    >
                                        View all problems →
                                    </Link>
                                </div>
                            </>
                        )}
                    </div>

                    <span className={jetbrainsMono.className} style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.04em', padding: '5px 10px', background: diffBadge.bg, color: diffBadge.color, textTransform: 'uppercase' }}>
                        {problem.difficulty}
                    </span>
                    <span className={`${jetbrainsMono.className} duel-category`} style={{ fontSize: 12, color: TEXT_DIMMER }}>
                        {CATEGORY_LABELS[problem.category] || problem.category}
                    </span>
                </div>

                <div className="duel-nav-right" style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                    <ThemeToggle jetbrainsMono={jetbrainsMono.className} textDim={TEXT_DIM} border={BORDER} blue={BLUE} />
                    <div style={{
                        display: 'flex', alignItems: 'center', gap: 9,
                        background: PANEL, border: `1px solid ${timerActive ? BLUE : BORDER}`,
                        padding: '8px 14px', clipPath: 'polygon(0 0,100% 0,100% 70%,88% 100%,0 100%)'
                    }}>
                        <span style={{
                            width: 6, height: 6, background: timerActive ? BLUE : TEXT_DIMMER,
                            animation: timerActive ? 'cdBlink 1.2s steps(1,end) infinite' : 'none'
                        }} />
                        <span className={jetbrainsMono.className} style={{ fontSize: 15, fontWeight: 700, letterSpacing: '.04em', color: timerActive ? BLUE : TEXT_DIM }}>
                            {formatTime(timer)}
                        </span>
                    </div>
                    <button
                        onClick={handleSubmit}
                        disabled={submitting}
                        title="Submit (Shift + Enter)"
                        className={`${jetbrainsMono.className} duel-submit`}
                        style={{
                            background: submitting ? 'oklch(75% 0.15 220 / 0.5)' : BLUE,
                            color: BG, border: 'none',
                            padding: '10px 20px', fontWeight: 700, fontSize: 13,
                            letterSpacing: '.04em', textTransform: 'uppercase',
                            cursor: submitting ? 'not-allowed' : 'pointer',
                            clipPath: 'polygon(0 0,100% 0,100% 62%,88% 100%,0 100%)'
                        }}
                    >
                        {submitting ? `Dueling ${rivalLabel}...` : 'Submit ▸'}
                    </button>
                </div>
            </nav>

            <div className="duel-columns" style={{ display: 'flex', flex: 1, minHeight: 0 }}>
                <div className="duel-problem-panel" style={{ width: '28%', overflowY: 'auto', padding: '28px 28px', borderRight: `1px solid ${BORDER}`, boxSizing: 'border-box' }}>
                    <h1 style={{ fontSize: 22, margin: '0 0 16px', fontWeight: 700 }}>{problem.title}</h1>
                    <p style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--cd-text-soft)', margin: '0 0 24px', whiteSpace: 'pre-wrap' }}>
                        {problem.description}
                    </p>

                    {problem.examples.map((ex, i) => (
                        <div key={i} style={{ marginBottom: i === problem.examples.length - 1 ? 28 : 20 }}>
                            <div className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIM, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '.06em' }}>
                                Example {i + 1}
                            </div>
                            <pre className={jetbrainsMono.className} style={{
                                margin: 0, background: PANEL, border: `1px solid ${BORDER}`,
                                padding: 16, fontSize: 13, lineHeight: 1.6, color: 'var(--cd-text-secondary)', whiteSpace: 'pre-wrap'
                            }}>
                                {`Input: ${ex.input}\nOutput: ${ex.output}`}{ex.explanation ? `\nExplanation: ${ex.explanation}` : ''}
                            </pre>
                        </div>
                    ))}

                    <div style={{ marginBottom: 28 }}>
                        <div className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIM, marginBottom: 10, textTransform: 'uppercase', letterSpacing: '.06em' }}>
                            Constraints
                        </div>
                        <ul className={jetbrainsMono.className} style={{ fontSize: 13, lineHeight: 1.9, color: 'var(--cd-text-soft)', margin: 0, paddingLeft: 20 }}>
                            {problem.constraints.map((c, i) => <li key={i}>{c}</li>)}
                        </ul>
                    </div>

                    {problem.hints.length > 0 && (
                        <div style={{ marginBottom: 20 }}>
                            <button
                                onClick={() => setShowHint(!showHint)}
                                className={`${jetbrainsMono.className} duel-hint-btn`}
                                style={{
                                    padding: '7px 12px', border: `1px solid ${BORDER}`,
                                    background: 'transparent', color: TEXT_DIM, fontSize: 11.5,
                                    letterSpacing: '.02em', cursor: 'pointer', marginBottom: 8
                                }}
                            >
                                {showHint ? 'Hide hint' : 'Show hint'}
                            </button>
                            {showHint && (
                                <div style={{
                                    background: ORANGE_BG, border: `1px solid ${ORANGE}`,
                                    padding: 12, fontSize: 13, color: ORANGE
                                }}>
                                    {problem.hints[0]}
                                </div>
                            )}
                        </div>
                    )}

                    {submitting && (
                        <div style={{
                            background: ORANGE_BG, border: `1px solid ${ORANGE}`,
                            padding: '16px 18px', display: 'flex', alignItems: 'center', gap: 12
                        }}>
                            <div style={{ fontSize: 13.5, color: 'var(--cd-text-soft)' }}>
                                {rivalLabel} is coding<span className={jetbrainsMono.className}>{'.'.repeat(aiDots)}</span>
                            </div>
                        </div>
                    )}
                </div>

                <div className="duel-editor-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, borderRight: `1px solid ${BORDER}` }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 20px', borderBottom: `1px solid ${BORDER}`, flexShrink: 0, minWidth: 0 }}>
                        <select
                            value={language}
                            onChange={e => handleLanguageChange(e.target.value)}
                            disabled={submitting || timerActive}
                            className={jetbrainsMono.className}
                            style={{
                                background: PANEL, border: `1px solid ${BORDER}`,
                                padding: '8px 12px', color: BLUE, fontSize: 12.5, fontWeight: 700, cursor: (submitting || timerActive) ? 'default' : 'pointer'
                            }}
                        >
                            {LANGUAGES.map(lang => <option key={lang.value} value={lang.value}>{lang.label}</option>)}
                        </select>
                        <span className={`${jetbrainsMono.className} duel-submit-hint`} style={{ fontSize: 11, color: TEXT_DIMMER }}>
                            <kbd style={kbdStyle}>Shift</kbd> + <kbd style={kbdStyle}>Enter</kbd> to submit
                        </span>
                    </div>

                    <div className="duel-editor-mount" style={{ flex: 1, minHeight: 0, opacity: submitting ? 0.5 : 1, pointerEvents: submitting ? 'none' : 'auto', transition: 'opacity .15s' }}>
                        <MonacoEditor
                            height="100%"
                            language={language === 'cpp' ? 'cpp' : language}
                            value={code}
                            onChange={handleCodeChange}
                            onMount={handleEditorMount}
                            theme={MONACO_THEME_NAME[theme]}
                            beforeMount={m => defineMonacoThemes(m, 'blue')}
                            options={{
                                fontSize: 14,
                                minimap: { enabled: false },
                                scrollBeyondLastLine: false,
                                padding: { top: 16, bottom: 16 },
                                lineNumbers: 'on',
                                renderLineHighlight: 'all',
                                cursorBlinking: 'smooth',
                                smoothScrolling: true,
                                fontLigatures: true,
                                fontFamily: 'JetBrains Mono, Fira Code, monospace',
                                contextmenu: false,
                                dragAndDrop: false,
                                readOnly: submitting
                            }}
                        />
                    </div>

                    {pasteBlocked && (
                        <div className={jetbrainsMono.className} style={{
                            padding: '12px 16px', background: ORANGE_BG, borderTop: `1px solid ${ORANGE}`,
                            color: ORANGE, fontSize: 12.5, flexShrink: 0
                        }}>
                            Copy/paste is disabled during duels — speed is part of the score.
                        </div>
                    )}

                    {error && (
                        <div className={jetbrainsMono.className} style={{
                            padding: '12px 16px', background: ORANGE_BG, borderTop: `1px solid ${ORANGE}`,
                            color: ORANGE, fontSize: 12.5, flexShrink: 0
                        }}>
                            {error}
                        </div>
                    )}

                    {limitReached && (
                        <div style={{
                            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 24
                        }}>
                            <UpgradeBanner onClose={() => setLimitReached(false)} />
                        </div>
                    )}
                </div>

                <div className="duel-ai-panel" style={{ width: '28%', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 20px', borderBottom: `1px solid ${BORDER}`, flexShrink: 0 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <DuelIcon size={15} />
                                <span className={jetbrainsMono.className} style={{ fontSize: 12.5, color: 'var(--cd-text-soft)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.04em' }}>{rivalLabel}</span>
                                {isRevenge && (
                                    <span className={jetbrainsMono.className} style={{ fontSize: 8.5, letterSpacing: '.1em', textTransform: 'uppercase', padding: '2px 6px', background: ORANGE_BG, color: ORANGE }}>
                                        Revenge match
                                    </span>
                                )}
                            </div>
                            {me && (
                                <span className={jetbrainsMono.className} style={{ fontSize: 9.5, color: TEXT_DIMMER, paddingLeft: 23 }}>
                                    {formatHeadToHead(me.stats.wins, me.stats.losses, me.stats.draws, rivalLabel)}
                                </span>
                            )}
                        </div>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                            <span style={{
                                width: 6, height: 6, background: aiDone ? BLUE : aiSolving ? ORANGE : TEXT_DIMMER,
                                animation: aiSolving ? 'cdBlink 1.2s steps(1,end) infinite' : 'none'
                            }} />
                            <span className={jetbrainsMono.className} style={{
                                fontSize: 11,
                                color: aiDone ? BLUE : aiSolving ? ORANGE : TEXT_DIMMER
                            }}>
                                {aiDone ? `Finished · ${formatTime(aiElapsed)}` : aiSolving ? `Coding · ${formatTime(aiElapsed)}` : 'Waiting for you to start'}
                            </span>
                        </span>
                    </div>

                    {me && (
                        <div style={{ padding: '8px 20px 10px', borderBottom: `1px solid ${BORDER}`, display: 'flex', flexDirection: 'column', gap: 4, flexShrink: 0 }}>
                            <div className={jetbrainsMono.className} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, letterSpacing: '.08em', textTransform: 'uppercase', color: TEXT_DIMMER }}>
                                <span>{`${rivalLabel}'s confidence`}</span>
                                <span>{rivalConfidence}%</span>
                            </div>
                            <div style={{ height: 4, background: BORDER, overflow: 'hidden' }}>
                                <div style={{ width: `${rivalConfidence}%`, height: '100%', background: ORANGE, transition: 'width .3s ease' }} />
                            </div>
                        </div>
                    )}

                    {!timerActive && (
                        <div style={{ padding: '12px 20px', borderBottom: `1px solid ${BORDER}`, display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0 }}>
                            <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.1em', textTransform: 'uppercase', color: TEXT_DIMMER }}>
                                {`${rivalLabel}'s pace`}
                            </span>
                            <div style={{ display: 'flex', gap: 6 }}>
                                {AI_PACES.map(p => (
                                    <button
                                        key={p}
                                        onClick={() => setPace(p)}
                                        className={jetbrainsMono.className}
                                        style={{
                                            flex: 1, fontSize: 10.5, letterSpacing: '.04em', textTransform: 'capitalize', padding: '7px 0', cursor: 'pointer',
                                            border: `1px solid ${pace === p ? BLUE : BORDER}`,
                                            background: pace === p ? BLUE_BG : 'transparent',
                                            color: pace === p ? BLUE : TEXT_DIM
                                        }}
                                    >
                                        {p}
                                    </button>
                                ))}
                            </div>
                            <span className={jetbrainsMono.className} style={{ fontSize: 10, color: TEXT_DIMMER, lineHeight: 1.6 }}>
                                {pace === 'slow' && 'Biggest time handicap — standard ELO on a win or loss.'}
                                {pace === 'average' && `Smaller handicap — ELO swings ${AI_PACE_ELO_MULTIPLIER.average}x.`}
                                {pace === 'fast' && `No handicap — ELO swings ${AI_PACE_ELO_MULTIPLIER.fast}x.`}
                            </span>
                            {problem && (
                                <span className={jetbrainsMono.className} style={{ fontSize: 10.5, fontStyle: 'italic', color: 'var(--cd-text-soft)', lineHeight: 1.6 }}>
                                    &ldquo;{pickRivalTaunt(problem.difficulty, problem._id + pace, isRevenge)}&rdquo;
                                </span>
                            )}
                        </div>
                    )}

                    <div className="duel-ai-mount" style={{ flex: 1, minHeight: 0 }}>
                        <MonacoEditor
                            height="100%"
                            language={language === 'cpp' ? 'cpp' : language}
                            value={aiDisplayCode}
                            theme={MONACO_THEME_NAME[theme]}
                            beforeMount={m => defineMonacoThemes(m, 'blue')}
                            options={{
                                readOnly: true,
                                domReadOnly: true,
                                fontSize: 14,
                                minimap: { enabled: false },
                                scrollBeyondLastLine: false,
                                padding: { top: 16, bottom: 16 },
                                lineNumbers: 'on',
                                renderLineHighlight: 'none',
                                cursorBlinking: 'phase',
                                smoothScrolling: true,
                                fontLigatures: true,
                                fontFamily: 'JetBrains Mono, Fira Code, monospace'
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
