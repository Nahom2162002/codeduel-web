'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { JetBrains_Mono, Chakra_Petch } from 'next/font/google';
import UserMenu from '../components/UserMenu';
import UpgradeBanner from '../components/UpgradeBanner';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false });

const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });
const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });

const BLUE = 'oklch(75% 0.15 220)';
const ORANGE = 'oklch(75% 0.15 55)';
const BLUE_BG = 'oklch(75% 0.15 220 / 0.18)';
const ORANGE_BG = 'oklch(75% 0.15 55 / 0.18)';
const NEUTRAL_BG = 'oklch(40% 0.02 260 / 0.4)';
const NEUTRAL = 'oklch(85% 0.02 260)';

// Darker "control deck" surfaces on the same brand hue (260) — matches the dashboard/problems/rules redesign.
const BG = 'oklch(9% 0.02 260)';
const PANEL = 'oklch(13.5% 0.02 260)';
const CARD = 'oklch(16% 0.02 260)';
const BORDER = 'oklch(26% 0.02 260)';
const BORDER_SOFT = 'oklch(20% 0.02 260)';
const TEXT_DIM = 'oklch(62% 0.02 260)';
const TEXT_DIMMER = 'oklch(45% 0.02 260)';

const LANGUAGE_OPTIONS = ['Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'C', 'Go', 'Rust', 'C#', 'Other'];
const MONACO_LANG: Record<string, string> = {
    Python: 'python', JavaScript: 'javascript', TypeScript: 'typescript', Java: 'java',
    'C++': 'cpp', C: 'c', Go: 'go', Rust: 'rust', 'C#': 'csharp'
};

const DIAG_LANGUAGES = ['python', 'javascript', 'typescript', 'java', 'cpp', 'c', 'go', 'rust', 'csharp'] as const;
const DIAG_LANG_LABEL: Record<string, string> = {
    python: 'Python', javascript: 'JavaScript', typescript: 'TypeScript', java: 'Java',
    cpp: 'C++', c: 'C', go: 'Go', rust: 'Rust', csharp: 'C#'
};
const DIAG_LANG_EXT: Record<string, string> = {
    python: 'py', javascript: 'js', typescript: 'ts', java: 'java',
    cpp: 'cpp', c: 'c', go: 'go', rust: 'rs', csharp: 'cs'
};
const DIFFICULTY_CLASS: Record<string, string> = { easy: 'CLASS-1', medium: 'CLASS-2', hard: 'CLASS-3' };
const SEVERITY_META: Record<string, { label: string; color: string; bg: string }> = {
    critical: { label: 'Critical', color: ORANGE, bg: ORANGE_BG },
    warning: { label: 'Warning', color: 'oklch(75% 0.1 55)', bg: 'oklch(75% 0.1 55 / 0.14)' },
    style: { label: 'Style', color: TEXT_DIM, bg: NEUTRAL_BG }
};

function slugify(title: string) {
    return title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'submission';
}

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

interface Me { username: string; plan: string; hasHadTrial?: boolean; isTrialing?: boolean; diagnosticsStats?: { reviewsLogged: number; totalGroundTruth: number; totalMatched: number; totalFalseFlags: number }; }
interface ProblemSummary { _id: string; title: string; difficulty: string; category: string; }
interface SessionSummary { _id: string; problemTitle: string; language: string; roundCount: number; updatedAt: string; }
interface Round { code: string; review: string; submittedAt: string; }

interface DiagFinding { severity: 'critical' | 'warning' | 'style'; lineStart: number; lineEnd: number; text: string; matched?: boolean; }
interface DiagUserFinding { line: number; severity: 'critical' | 'warning' | 'style'; text: string; matched?: boolean; }
interface DiagStats { reviewsLogged: number; matchRate: number | null; falseFlagsPer10: number | null; }
interface DiagResult { analyzerFindings: DiagFinding[]; matchedCount: number; totalGroundTruth: number; falseFlagCount: number; userFindings: DiagUserFinding[]; stats: DiagStats; }

function computeDiagStats(raw?: Me['diagnosticsStats']): DiagStats {
    const reviewsLogged = raw?.reviewsLogged ?? 0;
    const totalGroundTruth = raw?.totalGroundTruth ?? 0;
    const totalMatched = raw?.totalMatched ?? 0;
    const totalFalseFlags = raw?.totalFalseFlags ?? 0;
    return {
        reviewsLogged,
        matchRate: totalGroundTruth > 0 ? Math.round((totalMatched / totalGroundTruth) * 100) : null,
        falseFlagsPer10: reviewsLogged > 0 ? Math.round((totalFalseFlags / reviewsLogged) * 100) / 10 : null
    };
}

function defineMonacoTheme(monaco: any) {
    monaco.editor.defineTheme('codeduel-dark', {
        base: 'vs-dark', inherit: true, rules: [],
        colors: {
            'editor.background': '#0e1516', 'editor.foreground': '#dfe7e5',
            'editorLineNumber.foreground': '#465451', 'editorLineNumber.activeForeground': '#9fb0ac',
            'editor.lineHighlightBackground': '#0f171840', 'editorCursor.foreground': '#4ee0c8',
            'editor.selectionBackground': '#4ee0c833', 'editorGutter.background': '#0e1516'
        }
    });
}

function DuelIcon({ size = 22 }: { size?: number }) {
    return (
        <svg width={size} height={size * (24 / 32)} viewBox="0 0 32 24" fill="none">
            <path d="M4 4L14 12L4 20" stroke={BLUE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M28 4L18 12L28 20" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

type Page = 'landing' | 'own' | 'diagnostics';
type Mode = 'own' | 'diagnostics';

export default function ReviewPage() {
    const router = useRouter();
    const [me, setMe] = useState<Me | null>(null);
    const [requiresPro, setRequiresPro] = useState(false);
    const [limitBlocked, setLimitBlocked] = useState<{ reason: 'reviewLimit' | 'diagnosticsLimit'; message: string } | null>(null);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState<Page>('landing');
    const [mode, setMode] = useState<Mode>('own');
    const [error, setError] = useState('');

    const [pastSessions, setPastSessions] = useState<SessionSummary[]>([]);
    const [problems, setProblems] = useState<ProblemSummary[]>([]);
    const [pickerMode, setPickerMode] = useState<'existing' | 'custom'>('existing');
    const [problemSearch, setProblemSearch] = useState('');
    const [selectedProblemId, setSelectedProblemId] = useState('');
    const [customTitle, setCustomTitle] = useState('');
    const [customDescription, setCustomDescription] = useState('');
    const [language, setLanguage] = useState('Python');
    const [customLanguage, setCustomLanguage] = useState('');
    const [starting, setStarting] = useState(false);
    const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

    const toggleCategory = (cat: string) => {
        setExpandedCategories(prev => {
            const next = new Set(prev);
            if (next.has(cat)) next.delete(cat);
            else next.add(cat);
            return next;
        });
    };

    const [sessionId, setSessionId] = useState('');
    const [problemTitle, setProblemTitle] = useState('');
    const [problemDescription, setProblemDescription] = useState('');
    const [sessionLanguage, setSessionLanguage] = useState('Python');
    const [code, setCode] = useState('');
    const [rounds, setRounds] = useState<Round[]>([]);
    const [reviewing, setReviewing] = useState(false);

    // --- Diagnostics Bay state ---
    const [diagLanguage, setDiagLanguage] = useState<string>('python');
    const [diagLoading, setDiagLoading] = useState(false);
    const [diagSession, setDiagSession] = useState<{ sessionId: string; problemTitle: string; difficulty: string; language: string; code: string; findingCount: number } | null>(null);
    const [diagUserFindings, setDiagUserFindings] = useState<DiagUserFinding[]>([]);
    const [diagPendingLine, setDiagPendingLine] = useState<number | null>(null);
    const [diagPendingSeverity, setDiagPendingSeverity] = useState<'critical' | 'warning' | 'style'>('warning');
    const [diagPendingText, setDiagPendingText] = useState('');
    const [diagResult, setDiagResult] = useState<DiagResult | null>(null);
    const [diagSubmitting, setDiagSubmitting] = useState(false);
    const [diagStats, setDiagStats] = useState<DiagStats | null>(null);
    const [diagError, setDiagError] = useState('');

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) { router.push('/login'); return; }

        Promise.all([
            fetch('/api/user/me', { headers: { authorization: `Bearer ${token}` } }).then(res => res.json()),
            fetch('/api/review/sessions', { headers: { authorization: `Bearer ${token}` } }).then(res => res.json()),
            fetch('/api/problems', { headers: { authorization: `Bearer ${token}` } }).then(res => res.json())
        ]).then(([userData, sessionsData, problemsData]) => {
            if (userData.username) { setMe(userData); setDiagStats(computeDiagStats(userData.diagnosticsStats)); }
            if (sessionsData.requiresPro) setRequiresPro(true);
            else if (Array.isArray(sessionsData.sessions)) setPastSessions(sessionsData.sessions);
            if (Array.isArray(problemsData)) setProblems(problemsData);
            setLoading(false);
        }).catch(() => {
            setError('Failed to load Code Review');
            setLoading(false);
        });
    }, []);

    const startSession = async () => {
        setStarting(true);
        setError('');
        const token = localStorage.getItem('token');
        const lang = language === 'Other' ? customLanguage.trim() : language;
        if (!lang) { setError('Please specify a language'); setStarting(false); return; }

        const body: any = { language: lang };
        if (pickerMode === 'existing') {
            if (!selectedProblemId) { setError('Please select a problem'); setStarting(false); return; }
            body.problemId = selectedProblemId;
        } else {
            if (!customTitle.trim() || !customDescription.trim()) { setError('Please fill in the problem title and description'); setStarting(false); return; }
            body.customTitle = customTitle;
            body.customDescription = customDescription;
        }

        try {
            const res = await fetch('/api/review/start', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
                body: JSON.stringify(body)
            });
            const data = await res.json();
            if (data.requiresPro) { setRequiresPro(true); setStarting(false); return; }
            if (data.reviewLimitReached) { setLimitBlocked({ reason: 'reviewLimit', message: data.error }); setStarting(false); return; }
            if (data.error) { setError(data.error); setStarting(false); return; }

            setSessionId(data.sessionId);
            setProblemTitle(data.problemTitle);
            setProblemDescription(data.problemDescription);
            setSessionLanguage(data.language);
            setCode('');
            setRounds([]);
            setPage('own');
        } catch {
            setError('Failed to start review session');
        } finally {
            setStarting(false);
        }
    };

    const resumeSession = async (id: string) => {
        setError('');
        const token = localStorage.getItem('token');
        try {
            const res = await fetch(`/api/review/${id}`, { headers: { authorization: `Bearer ${token}` } });
            const data = await res.json();
            if (data.error) { setError(data.error); return; }
            setSessionId(data.sessionId);
            setProblemTitle(data.problemTitle);
            setProblemDescription(data.problemDescription);
            setSessionLanguage(data.language);
            setRounds(data.rounds);
            setCode(data.rounds[data.rounds.length - 1]?.code || '');
            setPage('own');
        } catch {
            setError('Failed to resume session');
        }
    };

    const getReview = async () => {
        if (!code.trim()) { setError('Please paste or write your code first'); return; }
        setReviewing(true);
        setError('');
        const token = localStorage.getItem('token');
        try {
            const res = await fetch('/api/review/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
                body: JSON.stringify({ sessionId, code })
            });
            const data = await res.json();
            if (data.requiresPro) { setRequiresPro(true); setReviewing(false); return; }
            if (data.error) { setError(data.error); setReviewing(false); return; }

            setRounds(r => [...r, { code, review: data.review, submittedAt: new Date().toISOString() }]);
        } catch {
            setError('Failed to get review');
        } finally {
            setReviewing(false);
        }
    };

    const loadDiagnosticsSample = async () => {
        setDiagLoading(true);
        setDiagError('');
        setDiagResult(null);
        setDiagUserFindings([]);
        setDiagPendingLine(null);
        setDiagPendingText('');
        const token = localStorage.getItem('token');
        try {
            const res = await fetch('/api/diagnostics/start', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
                body: JSON.stringify({ language: diagLanguage })
            });
            const data = await res.json();
            if (data.requiresPro) { setRequiresPro(true); setDiagLoading(false); return; }
            if (data.diagnosticsLimitReached) { setLimitBlocked({ reason: 'diagnosticsLimit', message: data.error }); setDiagLoading(false); return; }
            if (data.error) { setDiagError(data.error); setDiagLoading(false); return; }
            setDiagSession(data);
            setPage('diagnostics');
        } catch {
            setDiagError('Failed to load a sample — please try again');
        } finally {
            setDiagLoading(false);
        }
    };

    const addFinding = () => {
        if (diagPendingLine == null || !diagPendingText.trim()) return;
        if (diagUserFindings.some(f => f.line === diagPendingLine)) return;
        if (diagSession && diagUserFindings.length >= diagSession.findingCount) return;
        setDiagUserFindings(f => [...f, { line: diagPendingLine, severity: diagPendingSeverity, text: diagPendingText.trim() }]);
        setDiagPendingLine(null);
        setDiagPendingText('');
        setDiagPendingSeverity('warning');
    };

    const removeFinding = (i: number) => setDiagUserFindings(f => f.filter((_, idx) => idx !== i));

    const submitFindings = async () => {
        if (!diagSession) return;
        setDiagSubmitting(true);
        setDiagError('');
        const token = localStorage.getItem('token');
        try {
            const res = await fetch('/api/diagnostics/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
                body: JSON.stringify({ sessionId: diagSession.sessionId, findings: diagUserFindings })
            });
            const data = await res.json();
            if (data.requiresPro) { setRequiresPro(true); setDiagSubmitting(false); return; }
            if (data.error) { setDiagError(data.error); setDiagSubmitting(false); return; }
            setDiagResult(data);
            setDiagStats(data.stats);
        } catch {
            setDiagError('Failed to submit findings');
        } finally {
            setDiagSubmitting(false);
        }
    };

    const filteredProblems = problems.filter(p => p.title.toLowerCase().includes(problemSearch.toLowerCase()));

    // Grouped by category rather than one flat (and previously 30-capped)
    // list — the cap used to hide entire categories from search results
    // once there were 260+ problems; grouping lets everything stay
    // reachable while still being easy to scan.
    const groupedProblems = filteredProblems.reduce((acc, p) => {
        (acc[p.category] ||= []).push(p);
        return acc;
    }, {} as Record<string, ProblemSummary[]>);
    const sortedCategories = Object.keys(groupedProblems).sort((a, b) =>
        (CATEGORY_LABELS[a] || a).localeCompare(CATEGORY_LABELS[b] || b)
    );

    const cdStyles = `
        @keyframes cdBlink { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }
        @keyframes cdBootIn { from { opacity: 0; transform: translateX(-6px); } to { opacity: 1; transform: none; } }
        .cd-nav-link { transition: color .15s; }
        .cd-nav-link:hover { color: oklch(92% 0.01 260) !important; }
        .cd-btn-primary { transition: background .15s; }
        .cd-btn-primary:hover:not(:disabled) { background: oklch(82% 0.15 220) !important; }
        .cd-btn-ghost { transition: border-color .15s, color .15s; }
        .cd-btn-ghost:hover:not(:disabled) { border-color: ${BLUE} !important; color: oklch(96% 0.01 260) !important; }
        .cd-mode-tile { transition: border-color .15s, background .15s; cursor: pointer; }
        .cd-code-line:hover { background: ${CARD} !important; }
        .cd-session-row:hover { background: ${CARD} !important; }
        .cd-inline-link { color: ${BLUE}; }
        .cd-inline-link:hover { color: oklch(82% 0.15 220); }
        @media (max-width: 1024px) {
            .cd-page .cd-review-columns, .cd-page .cd-diag-columns { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 768px) {
            .cd-page nav { padding: 16px 20px !important; flex-wrap: wrap !important; row-gap: 12px !important; }
            .cd-page .cd-nav-left { gap: 20px !important; row-gap: 10px !important; flex-wrap: wrap !important; }
            .cd-page .cd-nav-links { gap: 16px !important; font-size: 11px !important; }
            .cd-page main, .cd-page section { padding-left: 20px !important; padding-right: 20px !important; }
            .cd-page .cd-mode-grid { grid-template-columns: 1fr !important; }
            .cd-page .cd-diag-stats { grid-template-columns: 1fr !important; }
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
                    <Link href="/flashcards" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Flashcards</Link>
                    <Link href="/review" className="cd-nav-link" style={{ color: 'oklch(96% 0.01 260)', textDecoration: 'none', borderBottom: `2px solid ${BLUE}`, paddingBottom: 4 }}>Code Review</Link>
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

    if (loading) return pageWrap(
        <div className={jetbrainsMono.className} style={{ textAlign: 'center', padding: '120px 24px', color: TEXT_DIM, fontSize: 13 }}>&gt; loading diagnostics bay…</div>
    );

    if (requiresPro) return pageWrap(
        <main style={{ maxWidth: 1120, margin: '0 auto', padding: '80px 24px' }}>
            <UpgradeBanner hasHadTrial={me?.hasHadTrial} reason="review" />
        </main>
    );

    if (limitBlocked) return pageWrap(
        <main style={{ maxWidth: 1120, margin: '0 auto', padding: '80px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
            <div style={{ maxWidth: 440, textAlign: 'center' }}>
                <div style={{ fontSize: 17, fontWeight: 600, marginBottom: 10 }}>
                    {limitBlocked.reason === 'reviewLimit' ? 'Code Review limit reached' : 'Diagnostics Bay limit reached'}
                </div>
                <p className={jetbrainsMono.className} style={{ color: TEXT_DIM, fontSize: 13, lineHeight: 1.6, marginBottom: 20 }}>{limitBlocked.message}</p>
            </div>
            <UpgradeBanner hasHadTrial={me?.hasHadTrial} reason={limitBlocked.reason} />
        </main>
    );

    const inputStyle: React.CSSProperties = {
        width: '100%', boxSizing: 'border-box', background: 'oklch(11% 0.02 260)', border: `1px solid ${BORDER}`,
        padding: '10px 12px', color: 'oklch(92% 0.01 260)', fontSize: 13
    };

    if (page === 'landing') {
        return pageWrap(
            <section style={{ maxWidth: 1440, margin: '0 auto', padding: '44px 40px 80px' }}>
                <div className={jetbrainsMono.className} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, fontSize: 11, letterSpacing: '.26em', textTransform: 'uppercase', color: BLUE }}>
                    <span style={{ width: 20, height: 1, background: BLUE }} />
                    <span>[ INSPECTION MODE ]</span>
                </div>
                <h1 style={{ fontSize: 48, fontWeight: 700, margin: '0 0 12px', lineHeight: 1, textTransform: 'uppercase' }}>
                    Diagnostics Bay<span style={{ color: BLUE }}>_</span>
                </h1>
                <p className={jetbrainsMono.className} style={{ margin: '0 0 32px', fontSize: 13, lineHeight: 1.8, color: TEXT_DIM, maxWidth: '64ch' }}>
                    &gt; Two ways to sharpen up: get Claude's eyes on code you wrote, or find the defects in a planted submission before the analyzer does.
                </p>

                <div className="cd-mode-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 14, marginBottom: 30, maxWidth: 760 }}>
                    <div
                        onClick={() => setMode('own')}
                        className="cd-mode-tile"
                        style={{ border: `1px solid ${mode === 'own' ? BLUE : BORDER}`, background: mode === 'own' ? BLUE_BG : PANEL, padding: '18px 20px' }}
                    >
                        <div className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.2em', textTransform: 'uppercase', color: mode === 'own' ? BLUE : TEXT_DIMMER, marginBottom: 8 }}>Mode 01</div>
                        <div style={{ fontSize: 17, fontWeight: 600, textTransform: 'uppercase', marginBottom: 6 }}>Review my code</div>
                        <div className={jetbrainsMono.className} style={{ fontSize: 11.5, lineHeight: 1.6, color: TEXT_DIM }}>Paste your own solution, Claude reviews it. Revise and re-ask.</div>
                    </div>
                    <div
                        onClick={() => setMode('diagnostics')}
                        className="cd-mode-tile"
                        style={{ border: `1px solid ${mode === 'diagnostics' ? BLUE : BORDER}`, background: mode === 'diagnostics' ? BLUE_BG : PANEL, padding: '18px 20px' }}
                    >
                        <div className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.2em', textTransform: 'uppercase', color: mode === 'diagnostics' ? BLUE : TEXT_DIMMER, marginBottom: 8 }}>Mode 02</div>
                        <div style={{ fontSize: 17, fontWeight: 600, textTransform: 'uppercase', marginBottom: 6 }}>Diagnostics bay</div>
                        <div className={jetbrainsMono.className} style={{ fontSize: 11.5, lineHeight: 1.6, color: TEXT_DIM }}>A flawed submission is on the bench. Flag the defects, then compare to the analyzer.</div>
                    </div>
                </div>

                {mode === 'own' && (
                    <div style={{ maxWidth: 720 }}>
                        {pastSessions.length > 0 && (
                            <div style={{ marginBottom: 28 }}>
                                <p className={jetbrainsMono.className} style={{ fontSize: 10, color: TEXT_DIMMER, textTransform: 'uppercase', letterSpacing: '.2em', marginBottom: 10 }}>Recent sessions</p>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                    {pastSessions.map(s => (
                                        <div key={s._id} onClick={() => resumeSession(s._id)} className="cd-session-row" style={{
                                            display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer',
                                            background: PANEL, border: `1px solid ${BORDER}`, padding: '12px 16px'
                                        }}>
                                            <span style={{ fontSize: 13.5 }}>{s.problemTitle}</span>
                                            <span className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIMMER }}>{s.language} · {s.roundCount} round{s.roundCount === 1 ? '' : 's'}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div style={{ background: PANEL, border: `1px solid ${BORDER}`, padding: 24 }}>
                            <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
                                <button onClick={() => setPickerMode('existing')} className={jetbrainsMono.className} style={{
                                    flex: 1, padding: '9px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer', letterSpacing: '.06em', textTransform: 'uppercase',
                                    background: pickerMode === 'existing' ? BLUE_BG : 'transparent', color: pickerMode === 'existing' ? BLUE : TEXT_DIM,
                                    border: `1px solid ${pickerMode === 'existing' ? BLUE : BORDER}`
                                }}>
                                    Pick a problem
                                </button>
                                <button onClick={() => setPickerMode('custom')} className={jetbrainsMono.className} style={{
                                    flex: 1, padding: '9px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer', letterSpacing: '.06em', textTransform: 'uppercase',
                                    background: pickerMode === 'custom' ? BLUE_BG : 'transparent', color: pickerMode === 'custom' ? BLUE : TEXT_DIM,
                                    border: `1px solid ${pickerMode === 'custom' ? BLUE : BORDER}`
                                }}>
                                    Describe your own
                                </button>
                            </div>

                            {pickerMode === 'existing' ? (
                                <div>
                                    <input
                                        value={problemSearch}
                                        onChange={e => setProblemSearch(e.target.value)}
                                        placeholder="Search problems..."
                                        className={jetbrainsMono.className}
                                        style={{ ...inputStyle, marginBottom: 10 }}
                                    />
                                    <div style={{ maxHeight: 280, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
                                        {filteredProblems.length === 0 && (
                                            <div className={jetbrainsMono.className} style={{ padding: '12px 4px', textAlign: 'center', color: TEXT_DIMMER, fontSize: 12.5 }}>
                                                No problems match &quot;{problemSearch}&quot;
                                            </div>
                                        )}
                                        {sortedCategories.map(cat => {
                                            const isOpen = problemSearch.trim() !== '' || expandedCategories.has(cat);
                                            return (
                                                <div key={cat}>
                                                    <div
                                                        onClick={() => toggleCategory(cat)}
                                                        className={jetbrainsMono.className}
                                                        style={{
                                                            position: 'sticky', top: 0, zIndex: 1, background: PANEL,
                                                            padding: '6px 4px', fontSize: 10, fontWeight: 700, color: BLUE,
                                                            textTransform: 'uppercase', letterSpacing: '.06em',
                                                            cursor: 'pointer', userSelect: 'none', display: 'flex', alignItems: 'center', gap: 6
                                                        }}
                                                    >
                                                        <span style={{ display: 'inline-block', transition: 'transform 0.15s', transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)', fontSize: 8 }}>▶</span>
                                                        {CATEGORY_LABELS[cat] || cat} · {groupedProblems[cat].length}
                                                    </div>
                                                    {isOpen && groupedProblems[cat].map(p => (
                                                        <div
                                                            key={p._id}
                                                            onClick={() => setSelectedProblemId(p._id)}
                                                            className={jetbrainsMono.className}
                                                            style={{
                                                                padding: '9px 12px 9px 22px', cursor: 'pointer', fontSize: 12.5,
                                                                background: selectedProblemId === p._id ? BLUE_BG : 'transparent',
                                                                color: selectedProblemId === p._id ? BLUE : 'oklch(85% 0.01 260)'
                                                            }}
                                                        >
                                                            {p.title}
                                                        </div>
                                                    ))}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                    <input
                                        value={customTitle}
                                        onChange={e => setCustomTitle(e.target.value)}
                                        placeholder="Problem title (e.g. 'Merge Intervals')"
                                        className={jetbrainsMono.className}
                                        style={inputStyle}
                                    />
                                    <textarea
                                        value={customDescription}
                                        onChange={e => setCustomDescription(e.target.value)}
                                        placeholder="Paste the problem description..."
                                        rows={5}
                                        className={jetbrainsMono.className}
                                        style={{ ...inputStyle, resize: 'vertical' }}
                                    />
                                </div>
                            )}

                            <div style={{ display: 'flex', gap: 10, marginTop: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                                <select
                                    value={language}
                                    onChange={e => setLanguage(e.target.value)}
                                    className={jetbrainsMono.className}
                                    style={{ background: 'oklch(11% 0.02 260)', border: `1px solid ${BORDER}`, padding: '9px 10px', color: 'oklch(90% 0.01 260)', fontSize: 12.5 }}
                                >
                                    {LANGUAGE_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
                                </select>
                                {language === 'Other' && (
                                    <input
                                        value={customLanguage}
                                        onChange={e => setCustomLanguage(e.target.value)}
                                        placeholder="Language name"
                                        className={jetbrainsMono.className}
                                        style={{ background: 'oklch(11% 0.02 260)', border: `1px solid ${BORDER}`, padding: '9px 12px', color: 'oklch(90% 0.01 260)', fontSize: 12.5 }}
                                    />
                                )}
                                <button
                                    onClick={startSession}
                                    disabled={starting}
                                    className={`${jetbrainsMono.className} cd-btn-primary`}
                                    style={{
                                        marginLeft: 'auto', background: BLUE, color: 'oklch(9% 0.02 260)', border: 'none',
                                        padding: '10px 22px', fontSize: 12, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', cursor: starting ? 'default' : 'pointer'
                                    }}
                                >
                                    {starting ? 'Starting…' : 'Start review →'}
                                </button>
                            </div>
                            {error && <div className={jetbrainsMono.className} style={{ color: ORANGE, fontSize: 12, marginTop: 10 }}>&gt; {error}</div>}
                        </div>
                    </div>
                )}

                {mode === 'diagnostics' && (
                    <div style={{ maxWidth: 720 }}>
                        <div className="cd-diag-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginBottom: 20 }}>
                            {[
                                { value: diagStats?.matchRate != null ? `${diagStats.matchRate}%` : '—', label: 'Findings matched', color: BLUE },
                                { value: String(diagStats?.reviewsLogged ?? 0), label: 'Reviews logged', color: 'oklch(93% 0.01 260)' },
                                { value: diagStats?.falseFlagsPer10 != null ? diagStats.falseFlagsPer10.toFixed(1) : '—', label: 'False flags / 10', color: 'oklch(75% 0.1 55)' }
                            ].map(s => (
                                <div key={s.label} style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '16px 18px' }}>
                                    <div className={jetbrainsMono.className} style={{ fontSize: 20, color: s.color, marginBottom: 6 }}>{s.value}</div>
                                    <div className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.14em', textTransform: 'uppercase', color: TEXT_DIMMER }}>{s.label}</div>
                                </div>
                            ))}
                        </div>

                        <div style={{ background: PANEL, border: `1px solid ${BORDER}`, padding: 24 }}>
                            <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.2em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 12 }}>Sample language</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 20 }}>
                                {DIAG_LANGUAGES.map(l => (
                                    <button
                                        key={l}
                                        onClick={() => setDiagLanguage(l)}
                                        className={jetbrainsMono.className}
                                        style={{
                                            border: `1px solid ${diagLanguage === l ? BLUE : BORDER}`, background: diagLanguage === l ? BLUE_BG : 'transparent',
                                            color: diagLanguage === l ? 'oklch(96% 0.01 260)' : TEXT_DIM, fontSize: 11.5, padding: '8px 14px', cursor: 'pointer'
                                        }}
                                    >
                                        {DIAG_LANG_LABEL[l]}
                                    </button>
                                ))}
                            </div>
                            <button
                                onClick={loadDiagnosticsSample}
                                disabled={diagLoading}
                                className={`${jetbrainsMono.className} cd-btn-primary`}
                                style={{
                                    width: '100%', background: BLUE, color: 'oklch(9% 0.02 260)', border: 'none',
                                    padding: '13px', fontSize: 13, fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase', cursor: diagLoading ? 'default' : 'pointer',
                                    clipPath: 'polygon(0 0,100% 0,100% 68%,94% 100%,0 100%)'
                                }}
                            >
                                {diagLoading ? 'Compiling sample…' : 'Load submission →'}
                            </button>
                            {diagError && <div className={jetbrainsMono.className} style={{ color: ORANGE, fontSize: 12, marginTop: 10 }}>&gt; {diagError}</div>}
                        </div>
                    </div>
                )}
            </section>
        );
    }

    if (page === 'diagnostics' && diagSession) {
        const lines = diagSession.code.split('\n');
        const flaggedLineColor = (n: number): string | null => {
            if (diagResult) {
                for (const f of diagResult.analyzerFindings) {
                    if (n >= f.lineStart && n <= f.lineEnd) return f.matched ? BLUE : ORANGE;
                }
                return null;
            }
            const uf = diagUserFindings.find(f => f.line === n);
            return uf ? SEVERITY_META[uf.severity].color : null;
        };

        return pageWrap(
            <main style={{ maxWidth: 1440, margin: '0 auto', padding: '32px 40px 80px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 24, marginBottom: 20, flexWrap: 'wrap' }}>
                    <div>
                        <button onClick={() => setPage('landing')} className={jetbrainsMono.className} style={{ background: 'none', border: 'none', color: TEXT_DIM, fontSize: 12, cursor: 'pointer', padding: 0, marginBottom: 10, display: 'block' }}>
                            ← New review session
                        </button>
                        <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.2em', textTransform: 'uppercase', color: BLUE }}>Diagnostics bay</div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button onClick={loadDiagnosticsSample} disabled={diagLoading} className={`${jetbrainsMono.className} cd-btn-ghost`} style={{
                            border: `1px solid ${BORDER}`, background: 'transparent', color: TEXT_DIM, fontSize: 11, fontWeight: 700,
                            letterSpacing: '.14em', textTransform: 'uppercase', padding: '12px 18px', cursor: 'pointer'
                        }}>
                            {diagLoading ? 'Loading…' : diagResult ? 'Next sample →' : 'Skip sample'}
                        </button>
                        {!diagResult && (() => {
                            const readyToSubmit = diagUserFindings.length === diagSession.findingCount;
                            const submitDisabled = diagSubmitting || diagLoading || !readyToSubmit;
                            return (
                                <button
                                    onClick={submitFindings}
                                    disabled={submitDisabled}
                                    title={!readyToSubmit ? `Flag exactly ${diagSession.findingCount} line${diagSession.findingCount === 1 ? '' : 's'} to submit` : undefined}
                                    className={`${jetbrainsMono.className} cd-btn-primary`}
                                    style={{
                                        border: 'none', background: submitDisabled ? 'oklch(75% 0.15 220 / 0.4)' : BLUE, color: 'oklch(9% 0.02 260)', fontSize: 11, fontWeight: 700,
                                        letterSpacing: '.14em', textTransform: 'uppercase', padding: '12px 22px', cursor: submitDisabled ? 'default' : 'pointer',
                                        clipPath: 'polygon(0 0,100% 0,100% 68%,90% 100%,0 100%)'
                                    }}
                                >
                                    {diagSubmitting ? 'Analyzing…' : 'Submit findings'}
                                </button>
                            );
                        })()}
                    </div>
                </div>
                {diagError && <div className={jetbrainsMono.className} style={{ color: ORANGE, fontSize: 12, marginBottom: 14 }}>&gt; {diagError}</div>}

                <div className="cd-diag-columns" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr)', gap: 14, alignItems: 'start' }}>
                    <div style={{ border: `1px solid ${BORDER}`, background: 'oklch(7% 0.02 260)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderBottom: `1px solid ${BORDER_SOFT}`, background: CARD, flexWrap: 'wrap', gap: 8 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <span style={{ width: 6, height: 6, background: ORANGE, animation: 'cdBlink 1.3s steps(1,end) infinite' }} />
                                <span className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.08em', color: 'oklch(85% 0.01 260)' }}>
                                    {slugify(diagSession.problemTitle)}_submission.{DIAG_LANG_EXT[diagSession.language] || 'txt'}
                                </span>
                            </div>
                            <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.14em', textTransform: 'uppercase', color: TEXT_DIMMER }}>
                                Anonymous operator · {DIFFICULTY_CLASS[diagSession.difficulty] || 'CLASS-2'}
                            </span>
                        </div>
                        <div style={{ padding: '18px 0', overflowX: 'auto', opacity: diagLoading ? 0.4 : 1, pointerEvents: diagLoading ? 'none' : 'auto', transition: 'opacity .15s' }}>
                            {lines.map((t, i) => {
                                const n = i + 1;
                                const marker = flaggedLineColor(n);
                                const isPending = diagPendingLine === n;
                                const alreadyFlagged = diagUserFindings.some(f => f.line === n);
                                const atCap = diagUserFindings.length >= diagSession.findingCount;
                                const lineDisabled = !!diagResult || diagLoading || alreadyFlagged || atCap;
                                return (
                                    <div
                                        key={n}
                                        onClick={() => !lineDisabled && setDiagPendingLine(n)}
                                        className="cd-code-line"
                                        title={alreadyFlagged ? 'Already flagged — remove it from Your findings to re-flag' : atCap && !diagResult ? `All ${diagSession.findingCount} flags used — remove one to change it` : undefined}
                                        style={{
                                            display: 'grid', gridTemplateColumns: '52px 1fr', background: isPending ? CARD : 'transparent',
                                            borderLeft: `2px solid ${marker || 'transparent'}`, cursor: lineDisabled ? 'default' : 'pointer'
                                        }}
                                    >
                                        <span className={jetbrainsMono.className} style={{ fontSize: 12, lineHeight: 1.9, color: TEXT_DIMMER, textAlign: 'right', paddingRight: 14, userSelect: 'none' }}>{String(n).padStart(2, '0')}</span>
                                        <span className={jetbrainsMono.className} style={{ fontSize: 12.5, lineHeight: 1.9, color: 'oklch(85% 0.01 260)', whiteSpace: 'pre' }}>{t || ' '}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                        <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '20px 22px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                                <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER }}>Your findings</span>
                                <span className={jetbrainsMono.className} style={{ fontSize: 10, color: diagUserFindings.length === diagSession.findingCount ? BLUE : TEXT_DIMMER }}>{diagUserFindings.length} / {diagSession.findingCount} flagged</span>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                {diagUserFindings.map((f, i) => {
                                    const meta = SEVERITY_META[f.severity];
                                    const graded = diagResult?.userFindings[i];
                                    return (
                                        <div key={i} style={{ border: `1px solid ${BORDER_SOFT}`, background: CARD, padding: 14, display: 'flex', flexDirection: 'column', gap: 8, animation: 'cdBootIn .3s ease both' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                    <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.14em', textTransform: 'uppercase', padding: '3px 8px', background: meta.bg, color: meta.color }}>{meta.label}</span>
                                                    {graded && (
                                                        <span className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.1em', textTransform: 'uppercase', color: graded.matched ? BLUE : ORANGE }}>
                                                            {graded.matched ? '✓ Matched' : '✕ False flag'}
                                                        </span>
                                                    )}
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                                    <span className={jetbrainsMono.className} style={{ fontSize: 10, color: TEXT_DIMMER }}>LINE {String(f.line).padStart(2, '0')}</span>
                                                    {!diagResult && (
                                                        <button onClick={() => removeFinding(i)} style={{ background: 'none', border: 'none', color: TEXT_DIMMER, cursor: 'pointer', fontSize: 12, padding: 0 }}>✕</button>
                                                    )}
                                                </div>
                                            </div>
                                            {f.text && <span className={jetbrainsMono.className} style={{ fontSize: 11.5, lineHeight: 1.7, color: TEXT_DIM }}>{f.text}</span>}
                                        </div>
                                    );
                                })}
                                {diagUserFindings.length === 0 && (
                                    <div className={jetbrainsMono.className} style={{ fontSize: 12, color: TEXT_DIMMER, textAlign: 'center', padding: '10px 0' }}>
                                        Click a line in the code to flag it — this sample has {diagSession.findingCount} planted defect{diagSession.findingCount === 1 ? '' : 's'}.
                                    </div>
                                )}
                            </div>

                            {!diagResult && diagPendingLine != null && (
                                <div style={{ marginTop: 12, border: `1px solid ${BLUE}`, background: 'oklch(11% 0.02 260)', padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                                    <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.14em', textTransform: 'uppercase', color: BLUE }}>Flagging line {String(diagPendingLine).padStart(2, '0')}</div>
                                    <div style={{ display: 'flex', gap: 6 }}>
                                        {(['critical', 'warning', 'style'] as const).map(sev => (
                                            <button key={sev} onClick={() => setDiagPendingSeverity(sev)} className={jetbrainsMono.className} style={{
                                                flex: 1, fontSize: 10.5, letterSpacing: '.08em', textTransform: 'uppercase', padding: '7px 0', cursor: 'pointer',
                                                border: `1px solid ${diagPendingSeverity === sev ? SEVERITY_META[sev].color : BORDER}`,
                                                background: diagPendingSeverity === sev ? SEVERITY_META[sev].bg : 'transparent',
                                                color: diagPendingSeverity === sev ? SEVERITY_META[sev].color : TEXT_DIM
                                            }}>
                                                {SEVERITY_META[sev].label}
                                            </button>
                                        ))}
                                    </div>
                                    <textarea
                                        value={diagPendingText}
                                        onChange={e => setDiagPendingText(e.target.value)}
                                        placeholder="What's wrong with this line? (required)"
                                        rows={2}
                                        className={jetbrainsMono.className}
                                        style={{ ...inputStyle, fontSize: 12, resize: 'vertical' }}
                                    />
                                    <div style={{ display: 'flex', gap: 8 }}>
                                        <button onClick={() => setDiagPendingLine(null)} className={jetbrainsMono.className} style={{ flex: 1, border: `1px solid ${BORDER}`, background: 'transparent', color: TEXT_DIM, fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', padding: '9px 0', cursor: 'pointer' }}>Cancel</button>
                                        <button
                                            onClick={addFinding}
                                            disabled={!diagPendingText.trim()}
                                            className={jetbrainsMono.className}
                                            style={{
                                                flex: 1, border: 'none', background: diagPendingText.trim() ? BLUE : 'oklch(75% 0.15 220 / 0.4)', color: 'oklch(9% 0.02 260)',
                                                fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', padding: '9px 0',
                                                cursor: diagPendingText.trim() ? 'pointer' : 'default'
                                            }}
                                        >
                                            Add flag
                                        </button>
                                    </div>
                                </div>
                            )}

                        </div>

                        <div style={{ border: `1px solid ${diagResult ? BORDER : 'oklch(30% 0.06 55)'}`, background: diagResult ? PANEL : `linear-gradient(120deg,${ORANGE_BG},${PANEL})`, padding: '20px 22px' }}>
                            <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: diagResult ? TEXT_DIMMER : ORANGE, marginBottom: 14 }}>
                                {diagResult ? 'Analyzer report' : 'Analyzer report · locked until submit'}
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                {diagResult ? (
                                    diagResult.analyzerFindings.map((f, i) => {
                                        const meta = SEVERITY_META[f.severity];
                                        return (
                                            <div key={i} style={{ border: `1px solid ${BORDER_SOFT}`, background: CARD, padding: 14, display: 'flex', flexDirection: 'column', gap: 8, animation: 'cdBootIn .3s ease both' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                        <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.14em', textTransform: 'uppercase', padding: '3px 8px', background: meta.bg, color: meta.color }}>{meta.label}</span>
                                                        <span className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.1em', textTransform: 'uppercase', color: f.matched ? BLUE : ORANGE }}>
                                                            {f.matched ? '✓ Caught' : '✕ Missed'}
                                                        </span>
                                                    </div>
                                                    <span className={jetbrainsMono.className} style={{ fontSize: 10, color: TEXT_DIMMER }}>
                                                        LINE {f.lineStart === f.lineEnd ? String(f.lineStart).padStart(2, '0') : `${String(f.lineStart).padStart(2, '0')}–${String(f.lineEnd).padStart(2, '0')}`}
                                                    </span>
                                                </div>
                                                <span className={jetbrainsMono.className} style={{ fontSize: 11.5, lineHeight: 1.7, color: TEXT_DIM }}>{f.text}</span>
                                            </div>
                                        );
                                    })
                                ) : (
                                    Array.from({ length: diagSession.findingCount }).map((_, i) => (
                                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 12px', background: 'oklch(12% 0.03 55)', borderLeft: '2px solid oklch(30% 0.06 55)' }}>
                                            <span className={jetbrainsMono.className} style={{ fontSize: 10, color: 'oklch(55% 0.05 55)' }}>FINDING {i + 1}</span>
                                            <span style={{ flex: 1, height: 8, background: 'repeating-linear-gradient(90deg,oklch(20% 0.04 55) 0 6px,transparent 6px 10px)' }} />
                                            <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.14em', textTransform: 'uppercase', color: 'oklch(55% 0.05 55)' }}>Sealed</span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="cd-diag-stats" style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '20px 22px', display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16 }}>
                            {[
                                { value: diagStats?.matchRate != null ? `${diagStats.matchRate}%` : '—', label: 'Findings matched', color: BLUE },
                                { value: String(diagStats?.reviewsLogged ?? 0), label: 'Reviews logged', color: 'oklch(93% 0.01 260)' },
                                { value: diagStats?.falseFlagsPer10 != null ? diagStats.falseFlagsPer10.toFixed(1) : '—', label: 'False flags / 10', color: 'oklch(75% 0.1 55)' }
                            ].map(s => (
                                <div key={s.label} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                    <span className={jetbrainsMono.className} style={{ fontSize: 20, color: s.color }}>{s.value}</span>
                                    <span className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.14em', textTransform: 'uppercase', color: TEXT_DIMMER }}>{s.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </main>
        );
    }

    // page === 'own' — the paste-your-own-code workspace
    return pageWrap(
        <main style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 40px 80px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
                <button onClick={() => setPage('landing')} className={jetbrainsMono.className} style={{
                    background: 'transparent', border: 'none', color: TEXT_DIM, fontSize: 13, cursor: 'pointer', padding: 0
                }}>
                    ← New review session
                </button>
                <span className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase', color: BLUE }}>Code review · No ELO, no scoring</span>
            </div>

            <div className="cd-review-columns" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div>
                    <div style={{ background: PANEL, border: `1px solid ${BORDER}`, padding: 20, marginBottom: 14 }}>
                        <h2 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 10px', textTransform: 'uppercase' }}>{problemTitle}</h2>
                        <p className={jetbrainsMono.className} style={{ fontSize: 12.5, lineHeight: 1.7, color: TEXT_DIM, whiteSpace: 'pre-wrap', margin: 0 }}>{problemDescription}</p>
                    </div>

                    <div style={{ overflow: 'hidden', border: `1px solid ${BORDER}`, height: 320, marginBottom: 12 }}>
                        <MonacoEditor
                            height="100%"
                            language={MONACO_LANG[sessionLanguage] || 'plaintext'}
                            value={code}
                            onChange={v => setCode(v || '')}
                            theme="codeduel-dark"
                            beforeMount={defineMonacoTheme}
                            options={{
                                fontSize: 13.5, minimap: { enabled: false }, scrollBeyondLastLine: false,
                                padding: { top: 14, bottom: 14 }, lineNumbers: 'on', fontFamily: 'JetBrains Mono, Fira Code, monospace'
                            }}
                        />
                    </div>
                    <button
                        onClick={getReview}
                        disabled={reviewing}
                        className={`${jetbrainsMono.className} cd-btn-primary`}
                        style={{
                            width: '100%', background: reviewing ? BORDER : BLUE, color: 'oklch(9% 0.02 260)',
                            border: 'none', padding: '13px', fontSize: 13, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', cursor: reviewing ? 'default' : 'pointer'
                        }}
                    >
                        {reviewing ? 'Reviewing…' : rounds.length === 0 ? 'Get review' : 'Get review (revision)'}
                    </button>
                    {error && <div className={jetbrainsMono.className} style={{ color: ORANGE, fontSize: 12, marginTop: 10 }}>&gt; {error}</div>}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxHeight: 720, overflowY: 'auto' }}>
                    {rounds.length === 0 && (
                        <div className={jetbrainsMono.className} style={{ background: NEUTRAL_BG, padding: 24, textAlign: 'center', color: TEXT_DIMMER, fontSize: 12.5 }}>
                            Your review will appear here.
                        </div>
                    )}
                    {rounds.slice().reverse().map((r, i) => {
                        const roundNum = rounds.length - i;
                        return (
                            <div key={roundNum} style={{ background: PANEL, border: `1px solid ${BORDER}`, padding: 20 }}>
                                <p className={jetbrainsMono.className} style={{ fontSize: 10, color: BLUE, textTransform: 'uppercase', letterSpacing: '.1em', margin: '0 0 10px' }}>
                                    Round {roundNum}{roundNum === rounds.length ? ' (latest)' : ''}
                                </p>
                                <p style={{ fontSize: 13.5, lineHeight: 1.7, color: 'oklch(85% 0.01 260)', whiteSpace: 'pre-wrap', margin: 0 }}>{r.review}</p>
                            </div>
                        );
                    })}
                </div>
            </div>
        </main>
    );
}
