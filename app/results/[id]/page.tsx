'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Chakra_Petch, JetBrains_Mono } from 'next/font/google';
import UserMenu from '../../components/UserMenu';
import posthog from 'posthog-js';

const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });

const BLUE = 'oklch(75% 0.15 220)';
const ORANGE = 'oklch(75% 0.15 55)';
const BLUE_BG = 'oklch(75% 0.15 220 / 0.18)';
const ORANGE_BG = 'oklch(75% 0.15 55 / 0.18)';
const NEUTRAL = 'oklch(85% 0.02 260)';
const NEUTRAL_BG = 'oklch(40% 0.02 260 / 0.4)';
const BG = 'oklch(9% 0.02 260)';
const PANEL = 'oklch(13.5% 0.02 260)';
const CARD = 'oklch(16% 0.02 260)';
const BORDER = 'oklch(26% 0.02 260)';
const BORDER_SOFT = 'oklch(20% 0.02 260)';
const TEXT_DIM = 'oklch(62% 0.02 260)';
const TEXT_DIMMER = 'oklch(45% 0.02 260)';

interface TestCaseResult {
    input: unknown;
    expectedOutput: unknown;
    userOutput: unknown;
    userError?: string;
    userPassed: boolean;
    aiOutput: unknown;
    aiError?: string;
    aiPassed: boolean;
    isHidden: boolean;
}

interface DuelResult {
    result: 'win' | 'loss' | 'draw';
    userScore: number;
    aiScore: number;
    userCorrectnessScore: number;
    aiCorrectnessScore: number;
    userSpeedScore: number;
    aiSpeedScore: number;
    userQualityScore: number;
    aiQualityScore: number;
    userQualityRaw: number;
    aiQualityRaw: number;
    testCaseResults: TestCaseResult[];
    userTestsPassed: number;
    aiTestsPassed: number;
    totalTests: number;
    userTime: number;
    aiTime: number;
    userCode: string;
    aiCode: string;
    aiExplanation: string;
    aiApproach: string;
    eloChange: number;
    newElo: number;
    problemId: {
        _id: string,
        title: string;
        difficulty: string;
        category: string;
    };
    language: string;
}

interface Me {
    username: string;
    plan: string;
    hasHadTrial?: boolean;
    isTrialing?: boolean;
}

const RESULT_CONFIG = {
    win: { label: 'You Won', color: BLUE, bg: BLUE_BG },
    loss: { label: 'Claude Won', color: ORANGE, bg: ORANGE_BG },
    draw: { label: "It's a Draw", color: NEUTRAL, bg: NEUTRAL_BG }
};

function DuelIcon({ size = 28 }: { size?: number }) {
    return (
        <svg width={size} height={size * (24 / 32)} viewBox="0 0 32 24" fill="none">
            <path d="M4 4L14 12L4 20" stroke={BLUE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M28 4L18 12L28 20" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

export default function ResultsPage() {
    const { id } = useParams();
    const router = useRouter();
    const [duel, setDuel] = useState<DuelResult | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'overview' | 'tests' | 'code' | 'learn'>('overview');
    const [expandedTests, setExpandedTests] = useState<Set<number>>(new Set());

    const toggleTest = (i: number) => {
        setExpandedTests(prev => {
            const next = new Set(prev);
            if (next.has(i)) next.delete(i); else next.add(i);
            return next;
        });
    };
    const [me, setMe] = useState<Me | null>(null);

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) { router.push('/login'); return; }

        fetch(`/api/duels/${id}`, {
            headers: { authorization: `Bearer ${token}` }
        })
            .then(async res => {
                if (res.status === 401) {
                    localStorage.removeItem('token');
                    router.push('/login');
                    return null;
                }
                const data = await res.json();
                if (!res.ok) {
                    throw new Error(data?.error || 'Failed to load results');
                }
                return data;
            })
            .then(data => {
                if (data) {
                    setDuel(data);
                    posthog.capture('duel_completed', {
                        result: data.result,
                        userScore: data.userScore,
                        aiScore: data.aiScore,
                        language: data.language,
                        eloChange: data.eloChange
                    });
                }
                setLoading(false);
            })
            .catch((err: Error) => {
                setError(err.message);
                setLoading(false);
            });

        fetch('/api/user/me', {
            headers: { authorization: `Bearer ${token}` }
        })
            .then(res => res.json())
            .then(data => { if (data.username) setMe(data); })
            .catch(() => {});
    }, [id]);

    const pageBg: React.CSSProperties = {
        minHeight: '100vh', background: BG,
        backgroundImage: `linear-gradient(${BORDER_SOFT} 1px,transparent 1px),linear-gradient(90deg,${BORDER_SOFT} 1px,transparent 1px)`,
        backgroundSize: '56px 56px', color: 'oklch(96% 0.01 260)'
    };

    const nav = (
        <nav className="app-nav" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 40px', maxWidth: 1440, margin: '0 auto', borderBottom: `1px solid ${BORDER_SOFT}` }}>
            <div className="app-nav-left" style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
                <Link href="/problems" style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: 20, letterSpacing: '-0.02em', textDecoration: 'none', color: 'oklch(96% 0.01 260)' }}>
                    <DuelIcon />
                    <span className={chakraPetch.className}>CodeDuel</span>
                </Link>
                <div className={`${jetbrainsMono.className} app-nav-links`} style={{ display: 'flex', alignItems: 'center', gap: 26, fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase' }}>
                    <Link href="/problems" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Problems</Link>
                    <Link href="/dashboard" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Dashboard</Link>
                    <Link href="/practice" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Practice</Link>
                    <Link href="/drills" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Drills</Link>
                    <Link href="/flashcards" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Flashcards</Link>
                    <Link href="/review" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Code Review</Link>
                    <Link href="/rules" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Rules</Link>
                    <Link href="/leaderboard" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Leaderboard</Link>
                </div>
            </div>
            {me && <UserMenu username={me.username} plan={me.plan} hasHadTrial={me.hasHadTrial} isTrialing={me.isTrialing} />}
        </nav>
    );

    if (loading) return (
        <div className={chakraPetch.className} style={{ ...pageBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className={jetbrainsMono.className} style={{ fontSize: 12, letterSpacing: '.16em', textTransform: 'uppercase', color: TEXT_DIM }}>Loading results…</span>
        </div>
    );

    if (error || !duel) return (
        <div className={chakraPetch.className} style={{ ...pageBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
            <div className={jetbrainsMono.className} style={{ color: TEXT_DIM, fontSize: 13 }}>{error || 'Results not found.'}</div>
            <Link href="/problems" style={{ color: BLUE, textDecoration: 'none' }}>← Back to Problems</Link>
        </div>
    );

    const config = RESULT_CONFIG[duel.result];
    const formatTime = (s: number) => s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
    const formatValue = (v: unknown): string => {
        if (v === undefined) return '—';
        if (Array.isArray(v) && v.length > 40) {
            const preview = v.slice(0, 25).map(x => JSON.stringify(x)).join(', ');
            return `[${preview}, … +${v.length - 25} more] (${v.length} items total)`;
        }
        const s = JSON.stringify(v);
        return s.length > 3000 ? `${s.slice(0, 3000)}… (truncated, ${s.length} chars total)` : s;
    };

    return (
        <div className={`${chakraPetch.className} app-page`} style={pageBg}>
            <style>{`
                @keyframes cdBootIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
                @keyframes cdScanSweep { from { transform: translateY(-100%); } to { transform: translateY(700%); } }
                .cd-tab { transition: background .15s, color .15s; }
                .cd-rematch:hover { background: oklch(82% 0.15 220) !important; }
                .cd-back:hover { border-color: ${BLUE} !important; color: oklch(96% 0.01 260) !important; }
                @media (max-width: 768px) {
                    .app-page nav { padding: 16px 20px !important; flex-wrap: wrap !important; row-gap: 12px !important; }
                    .app-page .app-nav-left { gap: 20px !important; row-gap: 10px !important; flex-wrap: wrap !important; }
                    .app-page .app-nav-links { gap: 16px !important; font-size: 11px !important; }
                    .app-page .score-grid { grid-template-columns: 1fr !important; }
                    .app-page .score-grid > div:nth-child(2) { padding: 4px 0 !important; }
                    .app-page .cd-io-grid { grid-template-columns: 1fr !important; }
                }
            `}</style>
            {nav}

            <div style={{ maxWidth: 900, margin: '0 auto', padding: '20px 24px 100px', animation: 'cdBootIn .35s ease' }}>

                <div style={{
                    background: `linear-gradient(180deg,${CARD},${PANEL})`, border: `1px solid ${config.color}`,
                    boxShadow: `0 0 32px -10px ${config.color}`, position: 'relative', overflow: 'hidden',
                    clipPath: 'polygon(0 0,100% 0,100% 94%,96% 100%,0 100%)', padding: '32px 28px', textAlign: 'center', marginBottom: 32
                }}>
                    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 44, background: `linear-gradient(180deg,${config.bg},transparent)`, animation: 'cdScanSweep 6s linear infinite', pointerEvents: 'none' }} />
                    <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 10 }}>Duel result</div>
                    <h1 className={chakraPetch.className} style={{ fontSize: 30, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '-0.01em', color: config.color, margin: '0 0 12px' }}>
                        {config.label}
                    </h1>
                    <p style={{ color: TEXT_DIM, fontSize: 14, margin: '0 0 16px' }}>
                        {duel.problemId?.title} — <span style={{ textTransform: 'capitalize' }}>{duel.problemId?.difficulty}</span>
                    </p>
                    <div className={jetbrainsMono.className} style={{ display: 'flex', gap: 8, justifyContent: 'center', alignItems: 'center' }}>
                        <span style={{ fontSize: 13, color: duel.eloChange >= 0 ? BLUE : ORANGE, fontWeight: 700 }}>
                            {duel.eloChange >= 0 ? '+' : ''}{duel.eloChange} ELO
                        </span>
                        <span style={{ color: TEXT_DIMMER, fontSize: 13 }}>
                            → {duel.newElo} ELO
                        </span>
                    </div>
                </div>

                <div className="score-grid" style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 16, marginBottom: 32, alignItems: 'center' }}>
                    <div style={{
                        border: `1px solid ${duel.result === 'win' ? BLUE : BORDER}`,
                        background: duel.result === 'win' ? `linear-gradient(180deg,${CARD},${PANEL})` : PANEL,
                        boxShadow: duel.result === 'win' ? `0 0 24px -10px ${BLUE}` : 'none',
                        clipPath: 'polygon(0 0,100% 0,100% 88%,90% 100%,0 100%)', padding: 20, textAlign: 'center'
                    }}>
                        <p className={jetbrainsMono.className} style={{ color: TEXT_DIM, fontSize: 11, margin: '0 0 8px', textTransform: 'uppercase', letterSpacing: '.1em' }}>You</p>
                        <p className={jetbrainsMono.className} style={{ fontSize: 34, fontWeight: 700, color: BLUE, margin: '0 0 12px' }}>{duel.userScore}</p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <div className={jetbrainsMono.className} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
                                <span style={{ color: TEXT_DIM }}>Tests passed</span>
                                <span>{duel.userTestsPassed}/{duel.totalTests}</span>
                            </div>
                            <div className={jetbrainsMono.className} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
                                <span style={{ color: TEXT_DIM }}>Time</span>
                                <span>{formatTime(duel.userTime)}</span>
                            </div>
                        </div>
                    </div>

                    <div className={jetbrainsMono.className} style={{ fontSize: 18, fontWeight: 700, color: TEXT_DIMMER, textAlign: 'center' }}>VS</div>

                    <div style={{
                        border: `1px solid ${duel.result === 'loss' ? ORANGE : BORDER}`,
                        background: duel.result === 'loss' ? `linear-gradient(180deg,${CARD},${PANEL})` : PANEL,
                        boxShadow: duel.result === 'loss' ? `0 0 24px -10px ${ORANGE}` : 'none',
                        clipPath: 'polygon(0 0,100% 0,100% 88%,90% 100%,0 100%)', padding: 20, textAlign: 'center'
                    }}>
                        <p className={jetbrainsMono.className} style={{ color: TEXT_DIM, fontSize: 11, margin: '0 0 8px', textTransform: 'uppercase', letterSpacing: '.1em' }}>Claude</p>
                        <p className={jetbrainsMono.className} style={{ fontSize: 34, fontWeight: 700, color: ORANGE, margin: '0 0 12px' }}>{duel.aiScore}</p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <div className={jetbrainsMono.className} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
                                <span style={{ color: TEXT_DIM }}>Tests passed</span>
                                <span>{duel.aiTestsPassed}/{duel.totalTests}</span>
                            </div>
                            <div className={jetbrainsMono.className} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
                                <span style={{ color: TEXT_DIM }}>Time</span>
                                <span>{formatTime(Math.round(duel.aiTime))}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className={jetbrainsMono.className} style={{ display: 'flex', gap: 2, marginBottom: 20, border: `1px solid ${BORDER}`, background: PANEL, padding: 4 }}>
                    {(['overview', 'tests', 'code', 'learn'] as const).map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className="cd-tab"
                            style={{
                                flex: 1, padding: 9, border: 'none', cursor: 'pointer',
                                background: activeTab === tab ? BLUE : 'transparent',
                                color: activeTab === tab ? BG : TEXT_DIM,
                                fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em'
                            }}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {activeTab === 'overview' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: 24 }}>
                            <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.2em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 16 }}>Score breakdown</div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                {([
                                    { label: 'Correctness', max: 50, user: duel.userCorrectnessScore, ai: duel.aiCorrectnessScore, note: `${duel.userTestsPassed}/${duel.totalTests} vs ${duel.aiTestsPassed}/${duel.totalTests} tests passed` },
                                    { label: 'Speed', max: 10, user: duel.userSpeedScore, ai: duel.aiSpeedScore, note: `${formatTime(duel.userTime)} vs ${formatTime(Math.round(duel.aiTime))}` },
                                    { label: 'Code Quality', max: 40, user: duel.userQualityScore, ai: duel.aiQualityScore, note: `${duel.userQualityRaw}/100 vs ${duel.aiQualityRaw}/100 rated by Claude` },
                                ] as const).map(row => (
                                    <div key={row.label}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
                                            <span style={{ fontSize: 13, fontWeight: 700 }}>{row.label}</span>
                                            <span className={jetbrainsMono.className} style={{ fontSize: 10.5, color: TEXT_DIM }}>{row.note}</span>
                                        </div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                <span className={jetbrainsMono.className} style={{ fontSize: 10.5, color: BLUE, width: 56 }}>You</span>
                                                <div style={{ flex: 1, height: 6, background: BORDER, overflow: 'hidden' }}>
                                                    <div style={{ width: `${Math.min(100, (row.user / row.max) * 100)}%`, height: '100%', background: BLUE }} />
                                                </div>
                                                <span className={jetbrainsMono.className} style={{ fontSize: 10.5, color: 'oklch(75% 0.02 260)', width: 44, textAlign: 'right' }}>{row.user}/{row.max}</span>
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                <span className={jetbrainsMono.className} style={{ fontSize: 10.5, color: ORANGE, width: 56 }}>Claude</span>
                                                <div style={{ flex: 1, height: 6, background: BORDER, overflow: 'hidden' }}>
                                                    <div style={{ width: `${Math.min(100, (row.ai / row.max) * 100)}%`, height: '100%', background: ORANGE }} />
                                                </div>
                                                <span className={jetbrainsMono.className} style={{ fontSize: 10.5, color: 'oklch(75% 0.02 260)', width: 44, textAlign: 'right' }}>{row.ai}/{row.max}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: 24 }}>
                            <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.2em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 12 }}>Claude's assessment</div>
                            <p style={{ color: 'oklch(85% 0.02 260)', fontSize: 14, lineHeight: 1.7, margin: 0 }}>{duel.aiExplanation}</p>
                        </div>
                    </div>
                )}

                {activeTab === 'tests' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {duel.testCaseResults?.map((tc, i) => {
                            const open = expandedTests.has(i);
                            return (
                                <div key={i} style={{ border: `1px solid ${BORDER}`, background: PANEL, overflow: 'hidden' }}>
                                    <div onClick={() => toggleTest(i)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', borderBottom: open ? `1px solid ${BORDER}` : 'none', cursor: 'pointer', userSelect: 'none' }}>
                                        <span style={{ fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                                            <span className={jetbrainsMono.className} style={{ fontSize: 9, color: TEXT_DIMMER, transition: 'transform 0.15s', display: 'inline-block', transform: open ? 'rotate(90deg)' : 'rotate(0deg)' }}>▶</span>
                                            Test Case {i + 1}{tc.isHidden && (
                                                <span className={jetbrainsMono.className} style={{ marginLeft: 8, fontSize: 9.5, color: TEXT_DIM, textTransform: 'uppercase', letterSpacing: '.08em' }}>Hidden</span>
                                            )}
                                        </span>
                                        <div style={{ display: 'flex', gap: 8 }}>
                                            <span className={jetbrainsMono.className} style={{ fontSize: 10.5, padding: '3px 8px', background: tc.userPassed ? BLUE_BG : ORANGE_BG, color: tc.userPassed ? BLUE : ORANGE }}>
                                                You {tc.userPassed ? '✓' : '✗'}
                                            </span>
                                            <span className={jetbrainsMono.className} style={{ fontSize: 10.5, padding: '3px 8px', background: tc.aiPassed ? BLUE_BG : ORANGE_BG, color: tc.aiPassed ? BLUE : ORANGE }}>
                                                Claude {tc.aiPassed ? '✓' : '✗'}
                                            </span>
                                        </div>
                                    </div>
                                    {open && (
                                        <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                                            {tc.isHidden ? (
                                                <p className={jetbrainsMono.className} style={{ fontSize: 11.5, color: TEXT_DIM, lineHeight: 1.6, margin: 0, fontStyle: 'italic' }}>
                                                    Input and expected output are hidden for this test case — debug using the visible test cases instead.
                                                </p>
                                            ) : (
                                                <>
                                                    <div>
                                                        <p className={jetbrainsMono.className} style={{ fontSize: 10.5, color: TEXT_DIM, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 6px' }}>Input</p>
                                                        <pre className={jetbrainsMono.className} style={{ margin: 0, fontSize: 12, color: 'oklch(85% 0.02 260)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{formatValue(tc.input)}</pre>
                                                    </div>
                                                    <div>
                                                        <p className={jetbrainsMono.className} style={{ fontSize: 10.5, color: TEXT_DIM, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 6px' }}>Expected Output</p>
                                                        <pre className={jetbrainsMono.className} style={{ margin: 0, fontSize: 12, color: 'oklch(85% 0.02 260)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{formatValue(tc.expectedOutput)}</pre>
                                                    </div>
                                                </>
                                            )}
                                            <div className="cd-io-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                                <div>
                                                    <p className={jetbrainsMono.className} style={{ fontSize: 10.5, color: BLUE, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 6px' }}>Your Output</p>
                                                    <pre className={jetbrainsMono.className} style={{ margin: 0, fontSize: 12, color: tc.userError ? ORANGE : 'oklch(85% 0.02 260)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                                                        {tc.userError || formatValue(tc.userOutput)}
                                                    </pre>
                                                </div>
                                                <div>
                                                    <p className={jetbrainsMono.className} style={{ fontSize: 10.5, color: ORANGE, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 6px' }}>Claude's Output</p>
                                                    <pre className={jetbrainsMono.className} style={{ margin: 0, fontSize: 12, color: tc.aiError ? ORANGE : 'oklch(85% 0.02 260)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                                                        {tc.aiError || formatValue(tc.aiOutput)}
                                                    </pre>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                        {(!duel.testCaseResults || duel.testCaseResults.length === 0) && (
                            <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: 24, textAlign: 'center', color: TEXT_DIM, fontSize: 13 }}>
                                No test case details available for this duel.
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'code' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <div style={{ border: `1px solid ${BORDER}`, background: PANEL, overflow: 'hidden' }}>
                            <div className={jetbrainsMono.className} style={{ padding: '12px 16px', borderBottom: `1px solid ${BORDER}`, fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: BLUE }}>
                                Your Solution
                            </div>
                            <pre className={jetbrainsMono.className} style={{ padding: 16, margin: 0, fontSize: 12.5, color: 'oklch(80% 0.02 260)', overflowX: 'auto', lineHeight: 1.6 }}>
                                {duel.userCode}
                            </pre>
                        </div>

                        <div style={{ border: `1px solid ${BORDER}`, background: PANEL, overflow: 'hidden' }}>
                            <div className={jetbrainsMono.className} style={{ padding: '12px 16px', borderBottom: `1px solid ${BORDER}`, fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: ORANGE }}>
                                Claude's Solution
                            </div>
                            <pre className={jetbrainsMono.className} style={{ padding: 16, margin: 0, fontSize: 12.5, color: 'oklch(80% 0.02 260)', overflowX: 'auto', lineHeight: 1.6 }}>
                                {duel.aiCode}
                            </pre>
                        </div>
                    </div>
                )}

                {activeTab === 'learn' && (
                    <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: 24 }}>
                        <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.2em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 12 }}>Claude's approach</div>
                        <p style={{ color: 'oklch(85% 0.02 260)', fontSize: 14, lineHeight: 1.7, margin: 0, whiteSpace: 'pre-wrap' }}>{duel.aiApproach}</p>
                    </div>
                )}

                <div className={jetbrainsMono.className} style={{ display: 'flex', gap: 12, marginTop: 24, fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase' }}>
                    <Link
                        href="/problems"
                        className="cd-back"
                        style={{
                            flex: 1, padding: '13px', border: `1px solid ${BORDER}`,
                            background: 'transparent', color: TEXT_DIM, textAlign: 'center', textDecoration: 'none'
                        }}
                    >
                        ← Back to Problems
                    </Link>
                    <Link
                        href={`/duel/${duel.problemId?._id}`}
                        className="cd-rematch"
                        style={{
                            flex: 1, padding: '13px', border: 'none', background: BLUE,
                            color: BG, textAlign: 'center', textDecoration: 'none',
                            clipPath: 'polygon(0 0,100% 0,100% 68%,92% 100%,0 100%)'
                        }}
                    >
                        Rematch
                    </Link>
                </div>
            </div>
        </div>
    );
}
