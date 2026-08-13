'use client';
import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { JetBrains_Mono, Chakra_Petch } from 'next/font/google';
import UpgradeBanner from '../../components/UpgradeBanner';
import { PRACTICE_SESSION_KEY, type PracticeSessionConfig } from '../page';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false });

const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });
const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });

const BLUE = 'oklch(75% 0.15 220)';
const ORANGE = 'oklch(75% 0.15 55)';
const BLUE_BG = 'oklch(75% 0.15 220 / 0.18)';
const ORANGE_BG = 'oklch(75% 0.15 55 / 0.18)';
const NEUTRAL_BG = 'oklch(40% 0.02 260 / 0.4)';

const BG = 'oklch(9% 0.02 260)';
const PANEL = 'oklch(13.5% 0.02 260)';
const CARD = 'oklch(16% 0.02 260)';
const BORDER = 'oklch(26% 0.02 260)';
const BORDER_SOFT = 'oklch(20% 0.02 260)';
const TEXT_DIM = 'oklch(62% 0.02 260)';
const TEXT_DIMMER = 'oklch(45% 0.02 260)';

const MAX_HINTS = 3;
const MAX_ATTEMPTS = 3;
const TIMER_SECONDS = 15 * 60;

interface Problem {
    _id: string; title: string; description: string; difficulty: 'easy' | 'medium' | 'hard'; category: string;
    examples: { input: string; output: string; explanation?: string }[]; constraints: string[]; starterCode: Record<string, string>;
}
interface TestCaseResult { input: unknown; expectedOutput: unknown; output: unknown; error: string | null; passed: boolean; isHidden: boolean; consoleOutput?: string | null; }
interface SubmitResult {
    testsPassed: number; totalTests: number; passed: boolean; testCaseResults: TestCaseResult[]; attemptNumber: number; solutionRevealed: boolean;
    hintsUsed?: number; correctnessScore?: number; hintScore?: number; totalScore?: number; solutionCode?: string; solutionExplanation?: string;
}
interface ChatMessage { role: 'user' | 'tutor'; text: string; at: string; }

const LANGUAGES = [
    { value: 'python', label: 'Python' }, { value: 'javascript', label: 'JavaScript' }, { value: 'typescript', label: 'TypeScript' },
    { value: 'java', label: 'Java' }, { value: 'cpp', label: 'C++' }, { value: 'c', label: 'C' },
    { value: 'csharp', label: 'C#' }, { value: 'rust', label: 'Rust' }, { value: 'go', label: 'Go' }
];

function diffColors(d: string) {
    if (d === 'easy') return { bg: BLUE_BG, color: BLUE };
    if (d === 'hard') return { bg: ORANGE_BG, color: ORANGE };
    return { bg: NEUTRAL_BG, color: 'oklch(85% 0.02 260)' };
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

const formatValue = (v: unknown): string => {
    if (v === undefined) return '—';
    if (Array.isArray(v) && v.length > 40) {
        const preview = v.slice(0, 25).map(x => JSON.stringify(x)).join(', ');
        return `[${preview}, … +${v.length - 25} more] (${v.length} items total)`;
    }
    const s = JSON.stringify(v);
    return s.length > 3000 ? `${s.slice(0, 3000)}… (truncated, ${s.length} chars total)` : s;
};

function ScoreBar({ label, value, max }: { label: string; value: number; max: number }) {
    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 5 }}>
                <span className={jetbrainsMono.className} style={{ color: TEXT_DIM }}>{label}</span>
                <span className={jetbrainsMono.className} style={{ color: BLUE }}>{value}/{max}</span>
            </div>
            <div style={{ height: 6, background: 'oklch(11% 0.02 260)', border: `1px solid ${BORDER_SOFT}` }}>
                <div style={{ height: '100%', width: `${Math.min(100, (value / max) * 100)}%`, background: BLUE }} />
            </div>
        </div>
    );
}

function formatClock(totalSeconds: number) {
    const m = Math.floor(Math.max(0, totalSeconds) / 60);
    const s = Math.max(0, totalSeconds) % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function PracticeSolvePage() {
    const { id } = useParams();
    const router = useRouter();
    const [problem, setProblem] = useState<Problem | null>(null);
    const [language, setLanguage] = useState('python');
    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [blocked, setBlocked] = useState<{ reason: 'requiresPro' | 'limitReached' | 'practiceLimitReached'; message?: string } | null>(null);
    const [hasHadTrial, setHasHadTrial] = useState(false);
    const [hints, setHints] = useState<string[]>([]);
    const [hintLoading, setHintLoading] = useState(false);
    const [result, setResult] = useState<SubmitResult | null>(null);
    const [attempts, setAttempts] = useState(0);
    const [revealing, setRevealing] = useState(false);
    const [activeTab, setActiveTab] = useState<'problem' | 'chat' | 'result'>('problem');

    const [sessionConfig, setSessionConfig] = useState<PracticeSessionConfig | null>(null);
    const [timerLeft, setTimerLeft] = useState(TIMER_SECONDS);
    const autoRevealedRef = useRef(false);

    const [chatLog, setChatLog] = useState<ChatMessage[]>([]);
    const [chatInput, setChatInput] = useState('');
    const [chatSending, setChatSending] = useState(false);
    const [chatError, setChatError] = useState('');
    const [expandedTests, setExpandedTests] = useState<Set<number>>(new Set());

    const toggleTest = (i: number) => {
        setExpandedTests(prev => {
            const next = new Set(prev);
            if (next.has(i)) next.delete(i); else next.add(i);
            return next;
        });
    };

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) { router.push('/login'); return; }

        // Session config is written by the Practice landing page right before
        // navigating here — if it doesn't match this problem (direct link,
        // refresh, or browser back), fall back to a plain single-problem
        // session with default settings instead of erroring.
        let cfg: PracticeSessionConfig | null = null;
        try {
            const raw = sessionStorage.getItem(PRACTICE_SESSION_KEY);
            if (raw) {
                const parsed = JSON.parse(raw) as PracticeSessionConfig;
                if (parsed.queueIds?.[parsed.position] === id) cfg = parsed;
            }
        } catch {}
        if (!cfg) cfg = { queueIds: [String(id)], position: 0, sessionLength: 1, hintMode: 'on-request', timerMode: 'off' };
        setSessionConfig(cfg);

        const loadData = async () => {
            try {
                const [problemRes, meRes, chatRes] = await Promise.all([
                    fetch(`/api/problems/${id}`, { headers: { authorization: `Bearer ${token}` } }),
                    fetch('/api/user/me', { headers: { authorization: `Bearer ${token}` } }),
                    fetch(`/api/practice/chat?problemId=${id}`, { headers: { authorization: `Bearer ${token}` } })
                ]);
                const problemData = await problemRes.json();
                const meData = await meRes.json();
                const chatData = await chatRes.json();

                if (problemData.error) {
                    if (problemData.error === 'Pro plan required') setBlocked({ reason: 'requiresPro' });
                    else setError(problemData.error);
                } else {
                    setProblem(problemData);
                    setCode(problemData.starterCode.python || '');
                }
                setHasHadTrial(meData.hasHadTrial ?? false);
                if (Array.isArray(chatData.chatLog)) setChatLog(chatData.chatLog);
                setLoading(false);
            } catch {
                setError('Failed to load problem');
                setLoading(false);
            }
        };
        loadData();
    }, [id, router]);

    // Countdown — starts once the problem is loaded, freezes once a terminal
    // result comes back. 'hard' mode force-submits at zero; 'soft' just
    // keeps counting into the negative-looking red without acting.
    useEffect(() => {
        if (!sessionConfig || sessionConfig.timerMode === 'off' || loading || result?.solutionRevealed) return;
        const t = setInterval(() => setTimerLeft(s => Math.max(0, s - 1)), 1000);
        return () => clearInterval(t);
    }, [sessionConfig, loading, result?.solutionRevealed]);

    const requestHint = async (hintNumber: number) => {
        setHintLoading(true);
        const token = localStorage.getItem('token');
        try {
            const res = await fetch('/api/practice/hint', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
                body: JSON.stringify({ problemId: id, hintNumber })
            });
            const data = await res.json();
            if (data.requiresPro) { setBlocked({ reason: 'requiresPro' }); return; }
            if (data.practiceLimitReached) { setBlocked({ reason: 'practiceLimitReached', message: data.error }); return; }
            if (data.limitReached) { setBlocked({ reason: 'limitReached', message: data.error }); return; }
            if (data.hint) setHints(h => [...h, data.hint]);
        } catch {
            // Silent — the initial hint is a convenience; the editor is still usable without it.
        } finally {
            setHintLoading(false);
        }
    };

    const handleLanguageChange = (lang: string) => {
        setLanguage(lang);
        if (problem) setCode(problem.starterCode[lang] || '');
    };

    const submitAttempt = async (forceReveal: boolean) => {
        if (!code.trim()) { setError('Please write your solution first'); return; }
        const nextAttempt = attempts + 1;
        if (forceReveal) setRevealing(true); else setSubmitting(true);
        setError('');

        const token = localStorage.getItem('token');
        try {
            const res = await fetch('/api/practice/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
                body: JSON.stringify({ problemId: id, language, userCode: code, hintsUsed: hints.length, attemptNumber: nextAttempt, forceReveal })
            });
            const data = await res.json();

            if (data.requiresPro) { setBlocked({ reason: 'requiresPro' }); return; }
            if (data.practiceLimitReached) { setBlocked({ reason: 'practiceLimitReached', message: data.error }); return; }
            if (data.limitReached) { setBlocked({ reason: 'limitReached', message: data.error }); return; }
            if (data.error) { setError(data.error); return; }

            setAttempts(nextAttempt);
            setResult(data);
            setActiveTab('result');

            // Proactive hint mode volunteers the next hint automatically once
            // an attempt comes back incomplete, instead of waiting to be asked.
            if (sessionConfig?.hintMode === 'proactive' && !data.passed && !data.solutionRevealed && hints.length < MAX_HINTS) {
                requestHint(hints.length + 1);
            }
        } catch {
            setError('Submission failed. Please try again.');
        } finally {
            setSubmitting(false);
            setRevealing(false);
        }
    };

    // Hard-cap timer auto-submits exactly once when it reaches zero.
    useEffect(() => {
        if (sessionConfig?.timerMode === 'hard' && timerLeft === 0 && !result && !submitting && !autoRevealedRef.current) {
            autoRevealedRef.current = true;
            submitAttempt(true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [timerLeft, sessionConfig, result, submitting]);

    const sendChat = async () => {
        if (!chatInput.trim() || chatSending) return;
        setChatSending(true);
        setChatError('');
        const token = localStorage.getItem('token');
        const outgoing = chatInput.trim();
        setChatLog(l => [...l, { role: 'user', text: outgoing, at: new Date().toISOString() }]);
        setChatInput('');
        try {
            const res = await fetch('/api/practice/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
                body: JSON.stringify({ problemId: id, language, message: outgoing, code })
            });
            const data = await res.json();
            if (data.requiresPro) { setBlocked({ reason: 'requiresPro' }); return; }
            if (data.practiceLimitReached || data.limitReached) { setChatError(data.error); return; }
            if (data.error) { setChatError(data.error); return; }
            setChatLog(l => [...l, { role: 'tutor', text: data.reply, at: new Date().toISOString() }]);
        } catch {
            setChatError('Failed to reach the tutor');
        } finally {
            setChatSending(false);
        }
    };

    const handleSubmit = () => submitAttempt(false);
    const handleRevealSolution = () => submitAttempt(true);

    const advanceSession = () => {
        if (!sessionConfig) { router.push('/practice'); return; }
        const passed = result?.passed ?? false;
        const prevResults = (sessionConfig as any).results || [];
        const nextResults = [...prevResults, { problemId: id, title: problem?.title, passed }];

        const withinLength = sessionConfig.sessionLength === 'endless' || sessionConfig.position + 1 < sessionConfig.sessionLength;
        const hasMore = sessionConfig.position + 1 < sessionConfig.queueIds.length && withinLength;

        if (hasMore) {
            const nextConfig = { ...sessionConfig, position: sessionConfig.position + 1, results: nextResults };
            sessionStorage.setItem(PRACTICE_SESSION_KEY, JSON.stringify(nextConfig));
            router.push(`/practice/${sessionConfig.queueIds[sessionConfig.position + 1]}`);
        } else if (sessionConfig.queueIds.length > 1 || prevResults.length > 0) {
            sessionStorage.setItem(PRACTICE_SESSION_KEY, JSON.stringify({ ...sessionConfig, results: nextResults, ended: true }));
            router.push('/practice/session-complete');
        } else {
            sessionStorage.removeItem(PRACTICE_SESSION_KEY);
            router.push('/practice');
        }
    };

    const cdStyles = `
        @keyframes cdBlink { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }
        .cd-btn-primary { transition: background .15s; }
        .cd-btn-primary:hover:not(:disabled) { background: oklch(82% 0.15 220) !important; }
        @media (max-width: 1024px) {
            .cd-practice-page .cd-columns { flex-direction: column !important; overflow-y: auto !important; }
            .cd-practice-page .cd-problem-panel { width: 100% !important; border-right: none !important; border-bottom: 1px solid ${BORDER_SOFT} !important; }
        }
    `;

    if (loading) return (
        <div className={`${chakraPetch.className}`} style={{ minHeight: '100vh', background: BG, color: 'oklch(96% 0.01 260)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className={jetbrainsMono.className} style={{ fontSize: 13, color: TEXT_DIM }}>&gt; loading problem…</span>
        </div>
    );

    if (blocked) return (
        <div className={`${chakraPetch.className}`} style={{ minHeight: '100vh', background: BG, color: 'oklch(96% 0.01 260)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
            {blocked.reason === 'requiresPro' ? (
                <UpgradeBanner hasHadTrial={hasHadTrial} reason="problem" />
            ) : (
                <div style={{ maxWidth: 440, textAlign: 'center' }}>
                    <div style={{ fontSize: 17, fontWeight: 600, marginBottom: 10 }}>{blocked.reason === 'practiceLimitReached' ? 'Guided Practice limit reached' : "You've hit your daily limit"}</div>
                    <p className={jetbrainsMono.className} style={{ color: TEXT_DIM, fontSize: 13, lineHeight: 1.6, marginBottom: 20 }}>{blocked.message}</p>
                    <UpgradeBanner hasHadTrial={hasHadTrial} reason={blocked.reason === 'practiceLimitReached' ? 'practiceLimit' : 'limit'} />
                </div>
            )}
        </div>
    );

    if (error && !problem) return (
        <div className={`${chakraPetch.className}`} style={{ minHeight: '100vh', background: BG, color: ORANGE, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className={jetbrainsMono.className} style={{ fontSize: 13 }}>&gt; {error}</span>
        </div>
    );

    if (!problem) return null;

    const diffBadge = diffColors(problem.difficulty);
    const solutionRevealed = result?.solutionRevealed === true;
    const timerActive = sessionConfig && sessionConfig.timerMode !== 'off';
    const timerWarn = timerActive && timerLeft < 120;

    return (
        <div className={`${chakraPetch.className} cd-practice-page`} style={{ background: BG, color: 'oklch(96% 0.01 260)', height: '100vh', display: 'flex', flexDirection: 'column', boxSizing: 'border-box' }}>
            <style>{cdStyles}</style>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 20px', borderBottom: `1px solid ${BORDER_SOFT}`, flexShrink: 0, flexWrap: 'wrap', gap: 8 }}>
                <Link href="/practice" style={{ color: TEXT_DIM, textDecoration: 'none', fontSize: 13 }}>← Back to Practice</Link>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    {sessionConfig && sessionConfig.queueIds.length > 1 && (
                        <span className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIMMER }}>Routine {sessionConfig.position + 1} of {sessionConfig.sessionLength === 'endless' ? sessionConfig.queueIds.length : sessionConfig.sessionLength}</span>
                    )}
                    {timerActive && (
                        <span className={jetbrainsMono.className} style={{ fontSize: 12, color: timerWarn ? ORANGE : BLUE, display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ width: 6, height: 6, background: timerWarn ? ORANGE : BLUE, animation: 'cdBlink 1.2s steps(1,end) infinite' }} />
                            {formatClock(timerLeft)}{sessionConfig?.timerMode === 'hard' ? ' hard cap' : ''}
                        </span>
                    )}
                    <span className={jetbrainsMono.className} style={{ fontSize: 12, color: BLUE }}>Guided Practice · tutor, not opponent · No ELO</span>
                </div>
            </div>

            <div className="cd-columns" style={{ flex: 1, display: 'flex', minHeight: 0 }}>
                <div className="cd-problem-panel" style={{ width: '42%', display: 'flex', flexDirection: 'column', minHeight: 0, borderRight: `1px solid ${BORDER_SOFT}` }}>
                    <div style={{ display: 'flex', gap: 4, padding: '10px 20px 0', borderBottom: `1px solid ${BORDER_SOFT}`, flexShrink: 0 }}>
                        {(['problem', 'chat', 'result'] as const).map(tab => (
                            <div key={tab} onClick={() => setActiveTab(tab)} className={jetbrainsMono.className} style={{
                                cursor: 'pointer', padding: '8px 16px', fontSize: 12.5, fontWeight: 600,
                                color: activeTab === tab ? BLUE : TEXT_DIMMER,
                                borderBottom: activeTab === tab ? `2px solid ${BLUE}` : '2px solid transparent', marginBottom: -1
                            }}>
                                {tab === 'problem' ? 'Problem' : tab === 'chat' ? `Tutor${chatLog.length ? ` (${chatLog.length})` : ''}` : `Results${result ? ` (${result.solutionRevealed ? `${result.totalScore}/100` : `${result.testsPassed}/${result.totalTests}`})` : ''}`}
                            </div>
                        ))}
                    </div>

                    <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
                        {activeTab === 'problem' && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                                <div>
                                    <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
                                        <span className={jetbrainsMono.className} style={{ fontSize: 11, padding: '4px 10px', background: diffBadge.bg, color: diffBadge.color, textTransform: 'capitalize' }}>{problem.difficulty}</span>
                                    </div>
                                    <h1 style={{ fontSize: 21, fontWeight: 700, margin: '0 0 16px', textTransform: 'uppercase' }}>{problem.title}</h1>
                                    <p style={{ fontSize: 14, lineHeight: 1.7, color: 'oklch(88% 0.01 260)', whiteSpace: 'pre-wrap' }}>{problem.description}</p>
                                </div>

                                {problem.examples.map((ex, i) => (
                                    <div key={i} style={{ background: 'oklch(11% 0.02 260)', border: `1px solid ${BORDER_SOFT}`, padding: 16 }}>
                                        <p className={jetbrainsMono.className} style={{ fontSize: 10, color: TEXT_DIMMER, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 8px' }}>Example {i + 1}</p>
                                        <pre className={jetbrainsMono.className} style={{ margin: '0 0 4px', fontSize: 12.5, whiteSpace: 'pre-wrap', color: TEXT_DIM }}>Input: {ex.input}</pre>
                                        <pre className={jetbrainsMono.className} style={{ margin: 0, fontSize: 12.5, whiteSpace: 'pre-wrap', color: TEXT_DIM }}>Output: {ex.output}</pre>
                                        {ex.explanation && <p style={{ fontSize: 12.5, color: TEXT_DIM, marginTop: 8 }}>{ex.explanation}</p>}
                                    </div>
                                ))}

                                {problem.constraints?.length > 0 && (
                                    <div>
                                        <p className={jetbrainsMono.className} style={{ fontSize: 10, color: TEXT_DIMMER, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 8px' }}>Constraints</p>
                                        <ul className={jetbrainsMono.className} style={{ margin: 0, paddingLeft: 20, fontSize: 12.5, color: TEXT_DIM, lineHeight: 1.8 }}>
                                            {problem.constraints.map((c, i) => <li key={i}>{c}</li>)}
                                        </ul>
                                    </div>
                                )}

                                {sessionConfig?.hintMode !== 'silent' && (
                                    <div style={{ borderTop: `1px solid ${BORDER_SOFT}`, paddingTop: 20 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                                            <p className={jetbrainsMono.className} style={{ fontSize: 10, color: TEXT_DIMMER, textTransform: 'uppercase', letterSpacing: '.06em', margin: 0 }}>Hints</p>
                                            {hints.length < MAX_HINTS && (
                                                <button onClick={() => requestHint(hints.length + 1)} disabled={hintLoading} className={jetbrainsMono.className} style={{
                                                    fontSize: 11, padding: '6px 12px', border: `1px solid ${BLUE}66`, background: 'transparent',
                                                    color: hintLoading ? TEXT_DIMMER : BLUE, cursor: hintLoading ? 'default' : 'pointer'
                                                }}>
                                                    {hintLoading ? 'Thinking…' : `Get hint ${hints.length + 1}/${MAX_HINTS}`}
                                                </button>
                                            )}
                                        </div>
                                        {hints.map((h, i) => (
                                            <div key={i} style={{ background: BLUE_BG, padding: '12px 14px', fontSize: 13, color: 'oklch(90% 0.01 260)', lineHeight: 1.6, marginBottom: 8 }}>
                                                <span className={jetbrainsMono.className} style={{ fontSize: 10, color: BLUE, textTransform: 'uppercase', letterSpacing: '.06em' }}>Hint {i + 1}</span>
                                                <div style={{ marginTop: 4 }}>{h}</div>
                                            </div>
                                        ))}
                                        {hints.length === 0 && !hintLoading && (
                                            <p className={jetbrainsMono.className} style={{ fontSize: 12, color: TEXT_DIMMER }}>
                                                {sessionConfig?.hintMode === 'proactive' ? "Proactive mode — the tutor will volunteer one after a failed attempt." : 'Stuck? Hints never affect anything but your score — ask away.'}
                                            </p>
                                        )}
                                        <p className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIMMER, marginTop: 10 }}>Fewer hints used means a higher score — but it never affects your ELO.</p>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'chat' && (
                            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 12 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <span style={{ width: 6, height: 6, background: BLUE, animation: 'cdBlink 1.4s steps(1,end) infinite' }} />
                                    <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.14em', textTransform: 'uppercase', color: TEXT_DIMMER }}>Tutor channel · live</span>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
                                    {chatLog.length === 0 && (
                                        <p className={jetbrainsMono.className} style={{ fontSize: 12, color: TEXT_DIMMER }}>Ask anything about the problem, your approach, or why your code isn't working — the tutor answers with a nudge, not the solution.</p>
                                    )}
                                    {chatLog.map((m, i) => (
                                        <div key={i} className={jetbrainsMono.className} style={{
                                            borderLeft: `2px solid ${m.role === 'tutor' ? BLUE : BORDER}`, padding: '8px 12px', fontSize: 12,
                                            lineHeight: 1.6, color: m.role === 'tutor' ? TEXT_DIM : 'oklch(88% 0.01 260)', background: m.role === 'tutor' ? 'oklch(11% 0.03 220 / 0.3)' : CARD
                                        }}>
                                            &gt; {m.role === 'tutor' ? 'TUTOR' : 'YOU'}: {m.text}
                                        </div>
                                    ))}
                                    {chatSending && <div className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIMMER }}>&gt; tutor is typing…</div>}
                                </div>
                                <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                                    <input
                                        value={chatInput}
                                        onChange={e => setChatInput(e.target.value)}
                                        onKeyDown={e => { if (e.key === 'Enter') sendChat(); }}
                                        placeholder="Ask the tutor…"
                                        className={jetbrainsMono.className}
                                        style={{ flex: 1, background: 'oklch(11% 0.02 260)', border: `1px solid ${BORDER}`, padding: '10px 12px', color: 'oklch(92% 0.01 260)', fontSize: 12.5 }}
                                    />
                                    <button onClick={sendChat} disabled={chatSending || !chatInput.trim()} className={`${jetbrainsMono.className} cd-btn-primary`} style={{
                                        border: 'none', background: BLUE, color: 'oklch(9% 0.02 260)', fontSize: 12, fontWeight: 700, padding: '10px 16px', cursor: 'pointer'
                                    }}>Send</button>
                                </div>
                                {chatError && <div className={jetbrainsMono.className} style={{ color: ORANGE, fontSize: 11 }}>&gt; {chatError}</div>}
                            </div>
                        )}

                        {activeTab === 'result' && (result ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                <div style={{ background: result.passed ? BLUE_BG : ORANGE_BG, padding: 16 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <span className={jetbrainsMono.className} style={{ fontSize: 13, fontWeight: 700, color: result.passed ? BLUE : ORANGE }}>
                                            {result.passed ? 'All tests passed' : `${result.testsPassed}/${result.totalTests} tests passed`}
                                        </span>
                                        {result.solutionRevealed && <span className={jetbrainsMono.className} style={{ fontSize: 15, fontWeight: 700, color: BLUE }}>{result.totalScore}/100</span>}
                                    </div>

                                    {result.solutionRevealed ? (
                                        <>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
                                                <ScoreBar label="Correctness" value={result.correctnessScore!} max={70} />
                                                <ScoreBar label={`Hint efficiency (${result.hintsUsed} used)`} value={result.hintScore!} max={30} />
                                            </div>
                                            <button onClick={advanceSession} className={`${jetbrainsMono.className} cd-btn-primary`} style={{
                                                background: BLUE, color: 'oklch(9% 0.02 260)', border: 'none', padding: '9px 16px', fontSize: 12, fontWeight: 700, cursor: 'pointer', marginTop: 14
                                            }}>
                                                Next routine →
                                            </button>
                                        </>
                                    ) : (
                                        <p className={jetbrainsMono.className} style={{ fontSize: 12.5, color: TEXT_DIM, margin: '10px 0 0', lineHeight: 1.6 }}>
                                            {MAX_ATTEMPTS - result.attemptNumber} attempt{MAX_ATTEMPTS - result.attemptNumber === 1 ? '' : 's'} left before the tutor shows the solution. Keep trying, or reveal it now from the editor.
                                        </p>
                                    )}
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                    {result.testCaseResults.map((tc, i) => {
                                        const open = expandedTests.has(i);
                                        return (
                                            <div key={i} style={{ background: PANEL, border: `1px solid ${BORDER}`, overflow: 'hidden' }}>
                                                <div onClick={() => toggleTest(i)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 14px', borderBottom: open ? `1px solid ${BORDER_SOFT}` : 'none', cursor: 'pointer', userSelect: 'none' }}>
                                                    <span style={{ fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                                                        <span className={jetbrainsMono.className} style={{ fontSize: 9, color: TEXT_DIMMER, transition: 'transform 0.15s', display: 'inline-block', transform: open ? 'rotate(90deg)' : 'rotate(0deg)' }}>▶</span>
                                                        Test {i + 1}{tc.isHidden && <span className={jetbrainsMono.className} style={{ marginLeft: 8, fontSize: 9, color: TEXT_DIMMER, textTransform: 'uppercase' }}>Hidden</span>}
                                                    </span>
                                                    <span className={jetbrainsMono.className} style={{ fontSize: 11, padding: '3px 8px', background: tc.passed ? BLUE_BG : ORANGE_BG, color: tc.passed ? BLUE : ORANGE }}>{tc.passed ? '✓' : '✗'}</span>
                                                </div>
                                                {open && (
                                                    <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                                                        <div><p className={jetbrainsMono.className} style={{ fontSize: 10, color: TEXT_DIMMER, textTransform: 'uppercase', margin: '0 0 4px' }}>Input</p><pre className={jetbrainsMono.className} style={{ margin: 0, fontSize: 11.5, whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: TEXT_DIM }}>{formatValue(tc.input)}</pre></div>
                                                        <div><p className={jetbrainsMono.className} style={{ fontSize: 10, color: TEXT_DIMMER, textTransform: 'uppercase', margin: '0 0 4px' }}>Expected</p><pre className={jetbrainsMono.className} style={{ margin: 0, fontSize: 11.5, whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: TEXT_DIM }}>{formatValue(tc.expectedOutput)}</pre></div>
                                                        <div><p className={jetbrainsMono.className} style={{ fontSize: 10, color: BLUE, textTransform: 'uppercase', margin: '0 0 4px' }}>Your output</p><pre className={jetbrainsMono.className} style={{ margin: 0, fontSize: 11.5, color: tc.error ? ORANGE : 'oklch(85% 0.01 260)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{tc.error || formatValue(tc.output)}</pre></div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>

                                {result.solutionRevealed && (
                                    <div style={{ background: PANEL, border: `1px solid ${BORDER}`, padding: 18 }}>
                                        <p className={jetbrainsMono.className} style={{ fontSize: 10, color: BLUE, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 10px' }}>Solution walkthrough</p>
                                        <p style={{ fontSize: 13, lineHeight: 1.7, color: 'oklch(85% 0.01 260)', margin: '0 0 14px' }}>{result.solutionExplanation}</p>
                                        <pre className={jetbrainsMono.className} style={{ margin: 0, fontSize: 12, lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-word', background: 'oklch(11% 0.02 260)', padding: 14, color: 'oklch(88% 0.01 260)', overflowX: 'auto' }}>{result.solutionCode}</pre>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className={jetbrainsMono.className} style={{ textAlign: 'center', padding: '60px 0', color: TEXT_DIMMER, fontSize: 13 }}>Submit your solution to see results here.</div>
                        ))}
                    </div>
                </div>

                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 20px', borderBottom: `1px solid ${BORDER_SOFT}`, flexShrink: 0, gap: 12 }}>
                        <select value={language} onChange={e => handleLanguageChange(e.target.value)} className={jetbrainsMono.className} style={{
                            background: 'oklch(11% 0.02 260)', border: `1px solid ${BORDER}`, padding: '8px 12px', color: BLUE, fontSize: 13, fontWeight: 600, cursor: 'pointer'
                        }}>
                            {LANGUAGES.map(lang => <option key={lang.value} value={lang.value}>{lang.label}</option>)}
                        </select>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            {!solutionRevealed && attempts > 0 && <span className={jetbrainsMono.className} style={{ fontSize: 12, color: TEXT_DIMMER }}>Attempt {attempts}/{MAX_ATTEMPTS}</span>}
                            {attempts > 0 && !solutionRevealed && (
                                <button onClick={handleRevealSolution} disabled={submitting || revealing} className={jetbrainsMono.className} style={{
                                    background: 'transparent', color: revealing ? TEXT_DIMMER : ORANGE, border: `1px solid ${ORANGE}66`, padding: '8px 16px', fontSize: 12.5, fontWeight: 700, cursor: submitting || revealing ? 'default' : 'pointer'
                                }}>{revealing ? 'Revealing…' : 'Solution'}</button>
                            )}
                            <button onClick={handleSubmit} disabled={submitting || revealing || solutionRevealed} className={`${jetbrainsMono.className} cd-btn-primary`} style={{
                                background: submitting || solutionRevealed ? BORDER : BLUE, color: 'oklch(9% 0.02 260)', border: 'none', padding: '8px 18px', fontSize: 12.5, fontWeight: 700, cursor: submitting || revealing || solutionRevealed ? 'default' : 'pointer'
                            }}>{submitting ? 'Running…' : 'Submit'}</button>
                        </div>
                    </div>

                    <div style={{ flex: 1, minHeight: 0 }}>
                        <MonacoEditor
                            height="100%" language={language} value={code} onChange={(v) => setCode(v || '')}
                            theme="codeduel-dark" beforeMount={defineMonacoTheme}
                            options={{ fontSize: 14, minimap: { enabled: false }, scrollBeyondLastLine: false, padding: { top: 16, bottom: 16 }, lineNumbers: 'on', renderLineHighlight: 'all', cursorBlinking: 'smooth', smoothScrolling: true, fontLigatures: true, fontFamily: 'JetBrains Mono, Fira Code, monospace' }}
                        />
                    </div>

                    {error && <div style={{ padding: '12px 16px', background: ORANGE_BG, borderTop: '1px solid oklch(75% 0.15 55 / 0.35)', color: ORANGE, fontSize: 13, flexShrink: 0 }}>{error}</div>}
                </div>
            </div>
        </div>
    );
}
