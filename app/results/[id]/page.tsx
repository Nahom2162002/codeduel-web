'use client';
import { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Chakra_Petch, JetBrains_Mono } from 'next/font/google';
import UserMenu from '../../components/UserMenu';
import posthog from 'posthog-js';
import { playWinSound, playLossSound, playDrawSound } from '../../../lib/sounds';

const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });

const BLUE = 'oklch(75% 0.15 220)';
const ORANGE = 'oklch(75% 0.15 55)';
const BLUE_BG = 'oklch(75% 0.15 220 / 0.18)';
const ORANGE_BG = 'oklch(75% 0.15 55 / 0.18)';
const NEUTRAL = 'var(--cd-text-soft)';
const NEUTRAL_BG = 'var(--cd-neutral-bg)';
const BG = 'var(--cd-bg)';
const PANEL = 'var(--cd-panel)';
const CARD = 'var(--cd-card)';
const BORDER = 'var(--cd-border)';
const BORDER_SOFT = 'var(--cd-border-soft)';
const TEXT_DIM = 'var(--cd-text-dim)';
const TEXT_DIMMER = 'var(--cd-text-dimmer)';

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
    aiBanter?: string;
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
    rivalName: string | null;
}

const RESULT_CONFIG = {
    win: { label: 'You Won', color: BLUE, bg: BLUE_BG },
    loss: { label: 'Rival Won', color: ORANGE, bg: ORANGE_BG },
    draw: { label: "It's a Draw", color: NEUTRAL, bg: NEUTRAL_BG }
};

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
    const words = text.split(' ');
    let line = '';
    let cursorY = y;
    for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && line) {
            ctx.fillText(line, x, cursorY);
            line = word;
            cursorY += lineHeight;
        } else {
            line = test;
        }
    }
    if (line) ctx.fillText(line, x, cursorY);
}

// A dependency-free, standalone shareable PNG of a duel result — drawn on a
// throwaway canvas, downloaded, never shown on-page. Uses fixed hex colors
// rather than the CSS theme variables used everywhere else, since a shared
// image should look the same regardless of the viewer's (or the sharer's
// current) light/dark preference.
function shareResultCard(duel: DuelResult, rivalLabel: string) {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const accent = duel.result === 'win' ? BLUE : duel.result === 'loss' ? ORANGE : '#9aa4b2';

    const bg = ctx.createLinearGradient(0, 0, 1200, 630);
    bg.addColorStop(0, '#141a26');
    bg.addColorStop(1, '#0a0d13');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1200, 630);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    ctx.strokeRect(3, 3, 1194, 624);

    ctx.fillStyle = '#6b7685';
    ctx.font = `600 20px ${jetbrainsMono.style.fontFamily}`;
    ctx.fillText('CODEDUEL', 60, 68);

    const label = duel.result === 'loss' ? `${rivalLabel} Won` : duel.result === 'win' ? 'You Won' : "It's a Draw";
    ctx.fillStyle = accent;
    ctx.font = `700 62px ${chakraPetch.style.fontFamily}`;
    ctx.fillText(label.toUpperCase(), 60, 175);

    ctx.fillStyle = '#9aa4b2';
    ctx.font = `500 22px ${jetbrainsMono.style.fontFamily}`;
    ctx.fillText(`${duel.problemId?.title || ''} — ${duel.problemId?.difficulty || ''}`, 60, 218);

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 46px ${jetbrainsMono.style.fontFamily}`;
    ctx.fillText(`${duel.userScore} — ${duel.aiScore}`, 60, 300);
    ctx.fillStyle = '#6b7685';
    ctx.font = `500 15px ${jetbrainsMono.style.fontFamily}`;
    ctx.fillText(`YOU vs ${rivalLabel.toUpperCase()}`, 60, 326);

    ctx.fillStyle = duel.eloChange >= 0 ? BLUE : ORANGE;
    ctx.font = `700 26px ${jetbrainsMono.style.fontFamily}`;
    ctx.fillText(`${duel.eloChange >= 0 ? '+' : ''}${duel.eloChange} ELO → ${duel.newElo}`, 60, 390);

    if (duel.aiBanter) {
        ctx.fillStyle = '#c3cad3';
        ctx.font = `italic 400 22px ${jetbrainsMono.style.fontFamily}`;
        wrapText(ctx, `"${duel.aiBanter}"`, 60, 460, 1080, 32);
    }

    ctx.fillStyle = '#4b5563';
    ctx.font = `500 16px ${jetbrainsMono.style.fontFamily}`;
    ctx.fillText('duelai.dev', 60, 580);

    canvas.toBlob(blob => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `codeduel-${duel.result}-${(duel.problemId?.title || 'result').toLowerCase().replace(/\s+/g, '-')}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }, 'image/png');
}

function DuelIcon({ size = 28 }: { size?: number }) {
    return (
        <svg width={size} height={size * (24 / 32)} viewBox="0 0 32 24" fill="none">
            <path d="M4 4L14 12L4 20" stroke={BLUE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M28 4L18 12L28 20" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

// A small, dependency-free confetti burst for a win — this only ever
// mounts client-side (results page fetches its data in useEffect, so the
// first render is always the loading state), so randomizing positions
// here can't cause a server/client hydration mismatch.
function Confetti({ color }: { color: string }) {
    const pieces = useMemo(() => Array.from({ length: 24 }, () => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.3,
        duration: 1.1 + Math.random() * 0.6,
        hue: Math.random() > 0.5 ? color : ORANGE,
        size: 5 + Math.random() * 4
    })), [color]);

    return (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
            {pieces.map((p, i) => (
                <span key={i} style={{
                    position: 'absolute', top: 0, left: `${p.left}%`, width: p.size, height: p.size * 0.5,
                    background: p.hue, opacity: 0.9,
                    animation: `cdConfettiFall ${p.duration}s ease-in ${p.delay}s 1`
                }} />
            ))}
        </div>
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
    const soundPlayedRef = useRef(false);

    useEffect(() => {
        if (!duel || soundPlayedRef.current) return;
        soundPlayedRef.current = true;
        if (duel.result === 'win') playWinSound();
        else if (duel.result === 'loss') playLossSound();
        else playDrawSound();
    }, [duel]);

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
        color: 'var(--cd-text)'
    };

    const nav = (
        <nav className="app-nav" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 40px', maxWidth: 1440, margin: '0 auto', borderBottom: `1px solid ${BORDER_SOFT}` }}>
            <div className="app-nav-left" style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
                <Link href="/problems" style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: 20, letterSpacing: '-0.02em', textDecoration: 'none', color: 'var(--cd-text)' }}>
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
            {me && <UserMenu username={me.username} plan={me.plan} />}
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
    const rivalLabel = me?.rivalName || 'Rival';
    const resultLabel = duel.result === 'loss' ? `${rivalLabel} Won` : config.label;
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
                @keyframes cdRivalPop { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
                @keyframes cdRivalShake {
                    0%, 100% { transform: translateX(0); }
                    20% { transform: translateX(-6px); }
                    40% { transform: translateX(5px); }
                    60% { transform: translateX(-3px); }
                    80% { transform: translateX(2px); }
                }
                @keyframes cdDrawPulse {
                    0%, 100% { box-shadow: 0 0 32px -10px ${NEUTRAL}; }
                    50% { box-shadow: 0 0 44px -6px ${NEUTRAL}; }
                }
                @keyframes cdConfettiFall {
                    0% { transform: translateY(-20px) rotate(0deg); opacity: 1; }
                    100% { transform: translateY(220px) rotate(360deg); opacity: 0; }
                }
                .cd-tab { transition: background .15s, color .15s; }
                .cd-rematch:hover { background: oklch(82% 0.15 220) !important; }
                .cd-back:hover { border-color: ${BLUE} !important; color: var(--cd-text) !important; }
                .cd-share:hover { border-color: ${BLUE} !important; color: var(--cd-text) !important; }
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
                    clipPath: 'polygon(0 0,100% 0,100% 94%,96% 100%,0 100%)', padding: '32px 28px', textAlign: 'center', marginBottom: 32,
                    animation: duel.result === 'loss' ? 'cdRivalShake .5s ease .1s' : duel.result === 'draw' ? 'cdDrawPulse 1.6s ease-in-out 1' : 'none'
                }}>
                    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 44, background: `linear-gradient(180deg,${config.bg},transparent)`, animation: 'cdScanSweep 6s linear infinite', pointerEvents: 'none' }} />
                    <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 10 }}>Duel result</div>
                    <h1 className={chakraPetch.className} style={{ fontSize: 30, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '-0.01em', color: config.color, margin: '0 0 12px' }}>
                        {resultLabel}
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

                    {duel.aiBanter && (
                        <p className={jetbrainsMono.className} style={{
                            margin: '18px 0 0', fontSize: 13, fontStyle: 'italic', color: 'var(--cd-text-soft)',
                            animation: 'cdRivalPop .4s ease .2s both'
                        }}>
                            &ldquo;{duel.aiBanter}&rdquo;<span style={{ color: TEXT_DIMMER, fontStyle: 'normal' }}> — {rivalLabel}</span>
                        </p>
                    )}

                    {duel.result === 'win' && <Confetti color={BLUE} />}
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
                        <p className={jetbrainsMono.className} style={{ color: TEXT_DIM, fontSize: 11, margin: '0 0 8px', textTransform: 'uppercase', letterSpacing: '.1em' }}>{rivalLabel}</p>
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
                                    { label: 'Code Quality', max: 40, user: duel.userQualityScore, ai: duel.aiQualityScore, note: `${duel.userQualityRaw}/100 vs ${duel.aiQualityRaw}/100 rated by your rival` },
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
                                                <span className={jetbrainsMono.className} style={{ fontSize: 10.5, color: 'var(--cd-text-soft)', width: 44, textAlign: 'right' }}>{row.user}/{row.max}</span>
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                <span className={jetbrainsMono.className} style={{ fontSize: 10.5, color: ORANGE, width: 56 }}>{rivalLabel}</span>
                                                <div style={{ flex: 1, height: 6, background: BORDER, overflow: 'hidden' }}>
                                                    <div style={{ width: `${Math.min(100, (row.ai / row.max) * 100)}%`, height: '100%', background: ORANGE }} />
                                                </div>
                                                <span className={jetbrainsMono.className} style={{ fontSize: 10.5, color: 'var(--cd-text-soft)', width: 44, textAlign: 'right' }}>{row.ai}/{row.max}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: 24 }}>
                            <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.2em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 12 }}>{`${rivalLabel}'s assessment`}</div>
                            <p style={{ color: 'var(--cd-text-soft)', fontSize: 14, lineHeight: 1.7, margin: 0 }}>{duel.aiExplanation}</p>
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
                                                {rivalLabel} {tc.aiPassed ? '✓' : '✗'}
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
                                                        <pre className={jetbrainsMono.className} style={{ margin: 0, fontSize: 12, color: 'var(--cd-text-soft)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{formatValue(tc.input)}</pre>
                                                    </div>
                                                    <div>
                                                        <p className={jetbrainsMono.className} style={{ fontSize: 10.5, color: TEXT_DIM, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 6px' }}>Expected Output</p>
                                                        <pre className={jetbrainsMono.className} style={{ margin: 0, fontSize: 12, color: 'var(--cd-text-soft)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{formatValue(tc.expectedOutput)}</pre>
                                                    </div>
                                                </>
                                            )}
                                            <div className="cd-io-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                                <div>
                                                    <p className={jetbrainsMono.className} style={{ fontSize: 10.5, color: BLUE, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 6px' }}>Your Output</p>
                                                    <pre className={jetbrainsMono.className} style={{ margin: 0, fontSize: 12, color: tc.userError ? ORANGE : 'var(--cd-text-soft)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                                                        {tc.userError || formatValue(tc.userOutput)}
                                                    </pre>
                                                </div>
                                                <div>
                                                    <p className={jetbrainsMono.className} style={{ fontSize: 10.5, color: ORANGE, textTransform: 'uppercase', letterSpacing: '.06em', margin: '0 0 6px' }}>{`${rivalLabel}'s Output`}</p>
                                                    <pre className={jetbrainsMono.className} style={{ margin: 0, fontSize: 12, color: tc.aiError ? ORANGE : 'var(--cd-text-soft)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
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
                            <pre className={jetbrainsMono.className} style={{ padding: 16, margin: 0, fontSize: 12.5, color: 'var(--cd-text-soft)', overflowX: 'auto', lineHeight: 1.6 }}>
                                {duel.userCode}
                            </pre>
                        </div>

                        <div style={{ border: `1px solid ${BORDER}`, background: PANEL, overflow: 'hidden' }}>
                            <div className={jetbrainsMono.className} style={{ padding: '12px 16px', borderBottom: `1px solid ${BORDER}`, fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: ORANGE }}>
                                {`${rivalLabel}'s Solution`}
                            </div>
                            <pre className={jetbrainsMono.className} style={{ padding: 16, margin: 0, fontSize: 12.5, color: 'var(--cd-text-soft)', overflowX: 'auto', lineHeight: 1.6 }}>
                                {duel.aiCode}
                            </pre>
                        </div>
                    </div>
                )}

                {activeTab === 'learn' && (
                    <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: 24 }}>
                        <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.2em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 12 }}>{`${rivalLabel}'s approach`}</div>
                        <p style={{ color: 'var(--cd-text-soft)', fontSize: 14, lineHeight: 1.7, margin: 0, whiteSpace: 'pre-wrap' }}>{duel.aiApproach}</p>
                    </div>
                )}

                <div className={jetbrainsMono.className} style={{ display: 'flex', gap: 12, marginTop: 24, fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', flexWrap: 'wrap' }}>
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
                        href={`/duel/${duel.problemId?._id}${duel.result === 'loss' ? '?revenge=1' : ''}`}
                        className="cd-rematch"
                        style={{
                            flex: 1, padding: '13px', border: 'none', background: BLUE,
                            color: BG, textAlign: 'center', textDecoration: 'none',
                            clipPath: 'polygon(0 0,100% 0,100% 68%,92% 100%,0 100%)'
                        }}
                    >
                        {duel.result === 'loss' ? 'Revenge Rematch' : 'Rematch'}
                    </Link>
                    <button
                        onClick={() => shareResultCard(duel, rivalLabel)}
                        className={`${jetbrainsMono.className} cd-share`}
                        style={{
                            flex: 1, padding: '13px', border: `1px solid ${BORDER}`, cursor: 'pointer',
                            background: 'transparent', color: TEXT_DIM, textAlign: 'center',
                            fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase'
                        }}
                    >
                        Share result ↓
                    </button>
                </div>
            </div>
        </div>
    );
}
