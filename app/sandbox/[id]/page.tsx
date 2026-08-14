'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { Chakra_Petch, JetBrains_Mono } from 'next/font/google';
import UpgradeBanner from '../../components/UpgradeBanner';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false });

const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });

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
const TEXT_DIM = 'oklch(62% 0.02 260)';
const TEXT_DIMMER = 'oklch(45% 0.02 260)';

interface Problem {
    _id: string;
    title: string;
    description: string;
    difficulty: 'easy' | 'medium' | 'hard';
    category: string;
    examples: { input: string; output: string; explanation?: string }[];
    constraints: string[];
    starterCode: Record<string, string>;
    isPremium: boolean;
}

interface TestCaseResult {
    input: unknown;
    expectedOutput: unknown;
    output: unknown;
    error: string | null;
    passed: boolean;
    isHidden: boolean;
    consoleOutput?: string | null;
}

interface RunResult {
    testsPassed: number;
    totalTests: number;
    testCaseResults: TestCaseResult[];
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

function diffColors(d: string) {
    if (d === 'easy') return { bg: BLUE_BG, color: BLUE };
    if (d === 'hard') return { bg: ORANGE_BG, color: ORANGE };
    return { bg: NEUTRAL_BG, color: NEUTRAL };
}

function defineMonacoTheme(monaco: any) {
    monaco.editor.defineTheme('codeduel-dark', {
        base: 'vs-dark',
        inherit: true,
        rules: [],
        colors: {
            'editor.background': '#0d0f13',
            'editor.foreground': '#e4e6ea',
            'editorLineNumber.foreground': '#4a4e58',
            'editorLineNumber.activeForeground': '#9aa0ac',
            'editor.lineHighlightBackground': '#16181f40',
            'editorCursor.foreground': '#7cd0f5',
            'editor.selectionBackground': '#7cd0f533',
            'editorGutter.background': '#0d0f13'
        }
    });
}

// Large-N stress-test cases can carry arrays with tens of thousands of
// elements — dumping those raw into a <pre> block is unreadable and makes
// the page sluggish, so anything past a modest length gets truncated with
// a count instead. Truncating loses no grading information; it's display-only.
const formatValue = (v: unknown): string => {
    if (v === undefined) return '—';
    if (Array.isArray(v) && v.length > 40) {
        const preview = v.slice(0, 25).map(x => JSON.stringify(x)).join(', ');
        return `[${preview}, … +${v.length - 25} more] (${v.length} items total)`;
    }
    const s = JSON.stringify(v);
    return s.length > 3000 ? `${s.slice(0, 3000)}… (truncated, ${s.length} chars total)` : s;
};

export default function SandboxPage() {
    const { id } = useParams();
    const router = useRouter();
    const [problem, setProblem] = useState<Problem | null>(null);
    const [language, setLanguage] = useState('python');
    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(true);
    const [running, setRunning] = useState(false);
    const [error, setError] = useState('');
    const [requiresPro, setRequiresPro] = useState(false);
    const [hasHadTrial, setHasHadTrial] = useState(false);
    const [result, setResult] = useState<RunResult | null>(null);
    const [runCount, setRunCount] = useState(0);
    const [activeTab, setActiveTab] = useState<'problem' | 'result'>('problem');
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

        const loadData = async () => {
            try {
                const [problemRes, meRes] = await Promise.all([
                    fetch(`/api/problems/${id}`, { headers: { authorization: `Bearer ${token}` } }),
                    fetch('/api/user/me', { headers: { authorization: `Bearer ${token}` } })
                ]);
                const problemData = await problemRes.json();
                const meData = await meRes.json();

                if (problemData.error) {
                    if (problemData.error === 'Pro plan required') setRequiresPro(true);
                    else setError(problemData.error);
                } else {
                    setProblem(problemData);
                    setCode(problemData.starterCode.python || '');
                }
                setHasHadTrial(meData.hasHadTrial ?? false);
                setLoading(false);
            } catch {
                setError('Failed to load problem');
                setLoading(false);
            }
        };

        loadData();
    }, [id]);

    const handleLanguageChange = (lang: string) => {
        setLanguage(lang);
        if (problem) setCode(problem.starterCode[lang] || '');
    };

    const handleRun = async () => {
        if (!code.trim()) { setError('Please write your solution first'); return; }
        setRunning(true);
        setError('');

        const token = localStorage.getItem('token');
        try {
            const res = await fetch('/api/sandbox/run', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
                body: JSON.stringify({ problemId: id, language, userCode: code })
            });
            const data = await res.json();

            if (data.requiresPro || data.error === 'Pro plan required') { setRequiresPro(true); return; }
            if (data.error) { setError(data.error); return; }

            setResult(data);
            setRunCount(c => c + 1);
            setActiveTab('result');
        } catch {
            setError('Run failed. Please try again.');
        } finally {
            setRunning(false);
        }
    };

    if (loading) return (
        <div className={chakraPetch.className} style={{ minHeight: '100vh', background: BG, color: 'oklch(96% 0.01 260)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className={jetbrainsMono.className} style={{ fontSize: 12, letterSpacing: '.16em', textTransform: 'uppercase', color: TEXT_DIM }}>Loading problem…</span>
        </div>
    );

    if (requiresPro) return (
        <div className={chakraPetch.className} style={{ minHeight: '100vh', background: BG, color: 'oklch(96% 0.01 260)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
            <UpgradeBanner hasHadTrial={hasHadTrial} reason="problem" />
        </div>
    );

    if (error && !problem) return (
        <div className={chakraPetch.className} style={{ minHeight: '100vh', background: BG, color: ORANGE, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {error}
        </div>
    );

    if (!problem) return null;

    const diffBadge = diffColors(problem.difficulty);

    return (
        <div className={`${chakraPetch.className} sandbox-page`} style={{
            background: BG, color: 'oklch(96% 0.01 260)',
            height: '100vh', display: 'flex', flexDirection: 'column', boxSizing: 'border-box'
        }}>
            <style>{`
                .sandbox-tab { transition: color .15s, border-color .15s; }
                .sandbox-run:hover:not(:disabled) { background: oklch(82% 0.15 55) !important; }
                @media (max-width: 1024px) {
                    .sandbox-page .sandbox-columns { flex-direction: column !important; overflow-y: auto !important; }
                    .sandbox-page .sandbox-problem-panel { width: 100% !important; border-right: none !important; border-bottom: 1px solid ${BORDER} !important; }
                }
            `}</style>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 20px', borderBottom: `1px solid ${BORDER}`, flexShrink: 0 }}>
                <Link href="/problems" className={jetbrainsMono.className} style={{ color: TEXT_DIM, textDecoration: 'none', fontSize: 12, letterSpacing: '.04em' }}>
                    ← Back to Problems
                </Link>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <span className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.06em', color: ORANGE, textTransform: 'uppercase' }}>Sandbox · No score, no time limit</span>
                    <Link href={`/duel/${id}`} className={jetbrainsMono.className} style={{
                        fontSize: 11.5, color: BG, background: BLUE, padding: '7px 16px', fontWeight: 700,
                        letterSpacing: '.06em', textTransform: 'uppercase', textDecoration: 'none',
                        clipPath: 'polygon(0 0,100% 0,100% 62%,88% 100%,0 100%)'
                    }}>
                        Ready to Duel? →
                    </Link>
                </div>
            </div>

            <div className="sandbox-columns" style={{ flex: 1, display: 'flex', minHeight: 0 }}>
                <div className="sandbox-problem-panel" style={{ width: '42%', display: 'flex', flexDirection: 'column', minHeight: 0, borderRight: `1px solid ${BORDER}` }}>
                    <div className={jetbrainsMono.className} style={{ display: 'flex', gap: 4, padding: '10px 20px 0', borderBottom: `1px solid ${BORDER}`, flexShrink: 0 }}>
                        {(['problem', 'result'] as const).map(tab => (
                            <div
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className="sandbox-tab"
                                style={{
                                    cursor: 'pointer', padding: '8px 16px', fontSize: 12, fontWeight: 700, letterSpacing: '.04em', textTransform: 'uppercase',
                                    color: activeTab === tab ? BLUE : TEXT_DIM,
                                    borderBottom: activeTab === tab ? `2px solid ${BLUE}` : '2px solid transparent',
                                    marginBottom: -1
                                }}
                            >
                                {tab === 'problem' ? 'Problem' : `Results${result ? ` (${result.testsPassed}/${result.totalTests})` : ''}`}
                            </div>
                        ))}
                    </div>

                    <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
                        {activeTab === 'problem' ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                                <div>
                                    <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
                                        <span className={jetbrainsMono.className} style={{ fontSize: 11, padding: '4px 10px', background: diffBadge.bg, color: diffBadge.color, textTransform: 'capitalize' }}>
                                            {problem.difficulty}
                                        </span>
                                    </div>
                                    <h1 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 16px' }}>{problem.title}</h1>
                                    <p style={{ fontSize: 14.5, lineHeight: 1.7, color: 'oklch(85% 0.02 260)', whiteSpace: 'pre-wrap' }}>{problem.description}</p>
                                </div>

                                {problem.examples.map((ex, i) => (
                                    <div key={i} style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: 16 }}>
                                        <p className={jetbrainsMono.className} style={{ fontSize: 10.5, color: TEXT_DIM, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 8px' }}>Example {i + 1}</p>
                                        <pre className={jetbrainsMono.className} style={{ margin: '0 0 4px', fontSize: 13, whiteSpace: 'pre-wrap' }}>Input: {ex.input}</pre>
                                        <pre className={jetbrainsMono.className} style={{ margin: 0, fontSize: 13, whiteSpace: 'pre-wrap' }}>Output: {ex.output}</pre>
                                        {ex.explanation && <p style={{ fontSize: 13, color: TEXT_DIM, marginTop: 8 }}>{ex.explanation}</p>}
                                    </div>
                                ))}

                                {problem.constraints?.length > 0 && (
                                    <div>
                                        <p className={jetbrainsMono.className} style={{ fontSize: 10.5, color: TEXT_DIM, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 8px' }}>Constraints</p>
                                        <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13.5, color: 'oklch(80% 0.02 260)', lineHeight: 1.8 }}>
                                            {problem.constraints.map((c, i) => <li key={i}>{c}</li>)}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        ) : result ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                                <div style={{
                                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                    background: result.testsPassed === result.totalTests ? BLUE_BG : ORANGE_BG, padding: '14px 16px'
                                }}>
                                    <span style={{ fontSize: 14, fontWeight: 700, color: result.testsPassed === result.totalTests ? BLUE : ORANGE }}>
                                        {result.testsPassed}/{result.totalTests} tests passed
                                    </span>
                                    <span className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIM }}>
                                        Run #{runCount}
                                    </span>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                    {result.testCaseResults.map((tc, i) => {
                                        const open = expandedTests.has(i);
                                        return (
                                            <div key={i} style={{ border: `1px solid ${BORDER}`, background: PANEL, overflow: 'hidden' }}>
                                                <div onClick={() => toggleTest(i)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 14px', borderBottom: open ? `1px solid ${BORDER}` : 'none', cursor: 'pointer', userSelect: 'none' }}>
                                                    <span style={{ fontSize: 12.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                                                        <span className={jetbrainsMono.className} style={{ fontSize: 9, color: TEXT_DIM, transition: 'transform 0.15s', display: 'inline-block', transform: open ? 'rotate(90deg)' : 'rotate(0deg)' }}>▶</span>
                                                        Test Case {i + 1}{tc.isHidden && (
                                                            <span className={jetbrainsMono.className} style={{ marginLeft: 8, fontSize: 9.5, color: TEXT_DIM, textTransform: 'uppercase', letterSpacing: '.06em' }}>Hidden</span>
                                                        )}
                                                    </span>
                                                    <span className={jetbrainsMono.className} style={{ fontSize: 10.5, padding: '3px 8px', background: tc.passed ? BLUE_BG : ORANGE_BG, color: tc.passed ? BLUE : ORANGE }}>
                                                        {tc.passed ? '✓' : '✗'}
                                                    </span>
                                                </div>
                                                {open && (
                                                    <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                                                        {tc.isHidden ? (
                                                            <p className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIM, lineHeight: 1.6, margin: 0, fontStyle: 'italic' }}>
                                                                This test case is too large to display — input and expected output are hidden, but it's still run and scored. Debug using the visible test cases instead.
                                                            </p>
                                                        ) : (
                                                            <>
                                                                <div>
                                                                    <p className={jetbrainsMono.className} style={{ fontSize: 10, color: TEXT_DIM, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 4px' }}>Input</p>
                                                                    <pre className={jetbrainsMono.className} style={{ margin: 0, fontSize: 12, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{formatValue(tc.input)}</pre>
                                                                </div>
                                                                <div>
                                                                    <p className={jetbrainsMono.className} style={{ fontSize: 10, color: TEXT_DIM, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 4px' }}>Expected</p>
                                                                    <pre className={jetbrainsMono.className} style={{ margin: 0, fontSize: 12, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{formatValue(tc.expectedOutput)}</pre>
                                                                </div>
                                                            </>
                                                        )}
                                                        <div>
                                                            <p className={jetbrainsMono.className} style={{ fontSize: 10, color: BLUE, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 4px' }}>Your Output</p>
                                                            <pre className={jetbrainsMono.className} style={{ margin: 0, fontSize: 12, color: tc.error ? ORANGE : 'oklch(85% 0.02 260)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                                                                {tc.error || formatValue(tc.output)}
                                                            </pre>
                                                        </div>
                                                        {tc.consoleOutput && (
                                                            <div>
                                                                <p className={jetbrainsMono.className} style={{ fontSize: 10, color: TEXT_DIM, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 4px' }}>Console Output</p>
                                                                <pre className={jetbrainsMono.className} style={{ margin: 0, fontSize: 12, color: TEXT_DIM, whiteSpace: 'pre-wrap', wordBreak: 'break-word', background: CARD, border: `1px solid ${BORDER}`, padding: '8px 10px' }}>
                                                                    {tc.consoleOutput}
                                                                </pre>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : (
                            <div className={jetbrainsMono.className} style={{ textAlign: 'center', padding: '60px 0', color: TEXT_DIMMER, fontSize: 12.5 }}>
                                Run your code to see results here.
                            </div>
                        )}
                    </div>
                </div>

                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 20px', borderBottom: `1px solid ${BORDER}`, flexShrink: 0, gap: 12 }}>
                        <select
                            value={language}
                            onChange={e => handleLanguageChange(e.target.value)}
                            className={jetbrainsMono.className}
                            style={{
                                background: PANEL, border: `1px solid ${BORDER}`,
                                padding: '8px 12px', color: BLUE, fontSize: 12.5, fontWeight: 700, cursor: 'pointer'
                            }}
                        >
                            {LANGUAGES.map(lang => <option key={lang.value} value={lang.value}>{lang.label}</option>)}
                        </select>
                        <button
                            onClick={handleRun}
                            disabled={running}
                            className={`${jetbrainsMono.className} sandbox-run`}
                            style={{
                                background: running ? BORDER : ORANGE, color: BG,
                                border: 'none', padding: '8px 18px', fontSize: 12.5, fontWeight: 700,
                                letterSpacing: '.04em', textTransform: 'uppercase',
                                cursor: running ? 'default' : 'pointer',
                                clipPath: 'polygon(0 0,100% 0,100% 62%,88% 100%,0 100%)'
                            }}
                        >
                            {running ? 'Running…' : 'Run Tests'}
                        </button>
                    </div>

                    <div style={{ flex: 1, minHeight: 0 }}>
                        <MonacoEditor
                            height="100%"
                            language={language}
                            value={code}
                            onChange={(v) => setCode(v || '')}
                            theme="codeduel-dark"
                            beforeMount={defineMonacoTheme}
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
                                fontFamily: 'JetBrains Mono, Fira Code, monospace'
                            }}
                        />
                    </div>

                    {error && (
                        <div className={jetbrainsMono.className} style={{ padding: '12px 16px', background: ORANGE_BG, borderTop: `1px solid ${ORANGE}`, color: ORANGE, fontSize: 12.5, flexShrink: 0 }}>
                            {error}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
