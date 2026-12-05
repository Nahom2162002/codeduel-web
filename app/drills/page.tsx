'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { JetBrains_Mono, Chakra_Petch } from 'next/font/google';
import UserMenu from '../components/UserMenu';
import UpgradeBanner from '../components/UpgradeBanner';
import { useTheme } from '../components/ThemeProvider';
import { defineMonacoThemes, MONACO_THEME_NAME } from '@/lib/monacoThemes';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false });

const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });
const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });

const BLUE = 'oklch(75% 0.15 220)';
const ORANGE = 'oklch(75% 0.15 55)';
const BLUE_BG = 'oklch(75% 0.15 220 / 0.18)';
const ORANGE_BG = 'oklch(75% 0.15 55 / 0.18)';

const BG = 'var(--cd-bg)';
const PANEL = 'var(--cd-panel)';
const CARD = 'var(--cd-card)';
const BORDER = 'var(--cd-border)';
const BORDER_SOFT = 'var(--cd-border-soft)';
const TEXT_DIM = 'var(--cd-text-dim)';
const TEXT_DIMMER = 'var(--cd-text-dimmer)';

const COMPLEXITY_OPTIONS = ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n²)', 'O(2^n)'];
const DRILL_LANGUAGES = ['python', 'javascript', 'typescript', 'java', 'cpp', 'c', 'go', 'rust', 'csharp'];
const DRILL_LANG_LABEL: Record<string, string> = { python: 'Python', javascript: 'JavaScript', typescript: 'TypeScript', java: 'Java', cpp: 'C++', c: 'C', go: 'Go', rust: 'Rust', csharp: 'C#' };

interface Me { username: string; plan: string; }
interface Slot {
    type: string; title: string; desc: string; timeLimitSeconds: number; subsystem: string; itemCount: number;
    status: 'locked' | 'ready' | 'done'; started: boolean;
    content: any; result: { correctCount: number; totalCount: number; elapsedSeconds: number; passed: boolean } | null;
}
interface Stats { racksCompleted: number; accuracy: number | null; medianReactionSeconds: number | null; }
interface SubmitResponse { result: Slot['result']; analyzer: any; rackComplete: boolean; nextSlot: { type: string; title: string } | null; }

function DuelIcon({ size = 22 }: { size?: number }) {
    return (
        <svg width={size} height={size * (24 / 32)} viewBox="0 0 32 24" fill="none">
            <path d="M4 4L14 12L4 20" stroke={BLUE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M28 4L18 12L28 20" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function formatClock(totalSeconds: number) {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = Math.floor(totalSeconds % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function CodeBlock({ code }: { code: string }) {
    return (
        <pre className={jetbrainsMono.className} style={{
            margin: 0, fontSize: 12.5, lineHeight: 1.7, color: 'var(--cd-text-secondary)', whiteSpace: 'pre-wrap',
            wordBreak: 'break-word', background: 'var(--cd-bg-input)', border: `1px solid ${BORDER_SOFT}`, padding: 14
        }}>{code}</pre>
    );
}

export default function DrillsPage() {
    const router = useRouter();
    const { theme } = useTheme();
    const [me, setMe] = useState<Me | null>(null);
    const [requiresPro, setRequiresPro] = useState(false);
    const [loading, setLoading] = useState(true);
    const [rack, setRack] = useState<{ slots: Slot[]; resetAt: string } | null>(null);
    const [stats, setStats] = useState<Stats | null>(null);
    const [error, setError] = useState('');
    const [now, setNow] = useState(Date.now());

    const [active, setActive] = useState<{ type: string; content: any; startedAt: string; meta: Slot; pausedDurationMs: number } | null>(null);
    const [startingType, setStartingType] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [submitResult, setSubmitResult] = useState<SubmitResponse | null>(null);
    const [reviewCache, setReviewCache] = useState<Record<string, SubmitResponse>>({});
    const [reviewing, setReviewing] = useState<string | null>(null);

    const [mcAnswers, setMcAnswers] = useState<any[]>([]);
    const [bigOLang, setBigOLang] = useState('python');
    const [bigOCode, setBigOCode] = useState('');

    // backToRack (below) already pauses on the explicit "Back to rack"
    // click, but the nav bar's own links (Dashboard, Problems, etc.) unmount
    // this page directly without going through it — this ref lets the
    // unmount effect further down see whichever drill was actually active
    // at that moment, since its own dependency array can't run on unmount.
    const activeRef = useRef(active);
    const submitResultRef = useRef(submitResult);
    useEffect(() => { activeRef.current = active; }, [active]);
    useEffect(() => { submitResultRef.current = submitResult; }, [submitResult]);
    const pauseActiveDrill = () => {
        const a = activeRef.current;
        if (a && !submitResultRef.current) {
            const token = localStorage.getItem('token');
            // keepalive lets this survive the tab closing/unloading — unlike
            // navigator.sendBeacon, fetch still lets us set the Authorization
            // header this API needs.
            fetch('/api/drills/pause', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
                body: JSON.stringify({ type: a.type }),
                keepalive: true
            }).catch(() => {});
        }
    };
    useEffect(() => {
        window.addEventListener('pagehide', pauseActiveDrill);
        return () => {
            window.removeEventListener('pagehide', pauseActiveDrill);
            pauseActiveDrill();
        };
    }, []);

    const load = useCallback(async () => {
        const token = localStorage.getItem('token');
        if (!token) { router.push('/login'); return; }
        try {
            const [rackRes, meRes, statsRes] = await Promise.all([
                fetch('/api/drills/rack', { headers: { authorization: `Bearer ${token}` } }).then(r => r.json()),
                fetch('/api/user/me', { headers: { authorization: `Bearer ${token}` } }).then(r => r.json()),
                fetch('/api/drills/stats', { headers: { authorization: `Bearer ${token}` } }).then(r => r.json())
            ]);
            if (rackRes.requiresPro) { setRequiresPro(true); setLoading(false); return; }
            if (rackRes.error) { setError(rackRes.error); setLoading(false); return; }
            setRack(rackRes);
            if (meRes.username) setMe(meRes);
            if (!statsRes.error) setStats(statsRes);
            setLoading(false);
        } catch {
            setError("Failed to load today's rack");
            setLoading(false);
        }
    }, [router]);

    useEffect(() => { load(); }, [load]);
    useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

    const startDrill = async (type: string, slot: Slot) => {
        setStartingType(type);
        setError('');
        const token = localStorage.getItem('token');
        try {
            const res = await fetch('/api/drills/start', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
                body: JSON.stringify({ type })
            });
            const data = await res.json();
            if (data.error) { setError(data.error); setStartingType(null); return; }
            setActive({ type, content: data.content, startedAt: data.startedAt, meta: slot, pausedDurationMs: data.pausedDurationMs || 0 });
            setSubmitResult(null);
            if (type === 'complexity-call' || type === 'off-by-one' || type === 'pattern-match' || type === 'recursion-trace') {
                setMcAnswers(Array(data.content.items.length).fill(null));
            } else {
                setBigOLang('python');
                setBigOCode('');
            }
        } catch {
            setError('Failed to start drill');
        } finally {
            setStartingType(null);
        }
    };

    const submitDrill = async (auto = false) => {
        if (!active) return;
        setSubmitting(true);
        setError('');
        const token = localStorage.getItem('token');
        const body: any = { type: active.type };
        if (active.type === 'big-o-budget') {
            if (!auto && !bigOCode.trim()) { setError('Write a solution first'); setSubmitting(false); return; }
            body.language = bigOLang;
            body.code = bigOCode;
        } else {
            body.answers = mcAnswers;
        }
        try {
            const res = await fetch('/api/drills/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
                body: JSON.stringify(body)
            });
            const data: SubmitResponse & { error?: string } = await res.json();
            if (data.error) { setError(data.error); setSubmitting(false); return; }
            setSubmitResult(data);
            setReviewCache(c => ({ ...c, [active.type]: data }));
            await load();
        } catch {
            setError(auto ? "Time's up, but the submission failed to go through" : 'Failed to submit drill');
        } finally {
            setSubmitting(false);
        }
    };

    // Cap enforcement — once the clock reaches the slot's time limit, force the
    // submission through automatically instead of letting the drill run forever.
    useEffect(() => {
        if (!active || submitResult || submitting) return;
        const elapsed = Math.max(0, Math.round((now - new Date(active.startedAt).getTime() - active.pausedDurationMs) / 1000));
        if (elapsed >= active.meta.timeLimitSeconds) submitDrill(true);
    }, [now, active, submitResult, submitting]);

    // Backing out of a drill that's still running (not yet submitted) pauses
    // its clock server-side — see app/api/drills/pause — so the time spent
    // away doesn't count once they resume it. Fire-and-forget: there's
    // nothing useful to do client-side if this fails, and the rack view
    // itself doesn't depend on it succeeding.
    const backToRack = () => {
        if (active && !submitResult) {
            const token = localStorage.getItem('token');
            fetch('/api/drills/pause', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', authorization: `Bearer ${token}` },
                body: JSON.stringify({ type: active.type })
            }).catch(() => {});
        }
        setActive(null);
        setSubmitResult(null);
        setReviewing(null);
    };

    const cdStyles = `
        @keyframes cdBlink { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }
        @keyframes cdBootIn { from { opacity: 0; transform: translateX(-6px); } to { opacity: 1; transform: none; } }
        .cd-nav-link { transition: color .15s; }
        .cd-nav-link:hover { color: var(--cd-text) !important; }
        .cd-btn-primary { transition: background .15s; }
        .cd-btn-primary:hover:not(:disabled) { background: oklch(82% 0.15 220) !important; }
        .cd-btn-ghost { transition: border-color .15s, color .15s; }
        .cd-btn-ghost:hover:not(:disabled) { border-color: ${BLUE} !important; color: var(--cd-text) !important; }
        .cd-drill-card:hover { border-color: ${BLUE} !important; }
        .cd-opt:hover:not(:disabled) { border-color: ${BLUE} !important; }
        @media (max-width: 768px) {
            .cd-page nav { padding: 16px 20px !important; flex-wrap: wrap !important; row-gap: 12px !important; }
            .cd-page .cd-nav-left { gap: 20px !important; row-gap: 10px !important; flex-wrap: wrap !important; }
            .cd-page .cd-nav-links { gap: 16px !important; font-size: 11px !important; }
            .cd-page section, .cd-page main { padding-left: 20px !important; padding-right: 20px !important; }
            .cd-page .cd-readouts { grid-template-columns: 1fr !important; }
        }
    `;

    const nav = (
        <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 40px', maxWidth: 1440, margin: '0 auto', borderBottom: `1px solid ${BORDER_SOFT}` }}>
            <div className="cd-nav-left" style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
                <Link href="/problems" style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: 20, letterSpacing: '-0.02em', textDecoration: 'none', color: 'var(--cd-text)' }}>
                    <DuelIcon /><span className={chakraPetch.className}>CodeDuel</span>
                </Link>
                <div className={`${jetbrainsMono.className} cd-nav-links`} style={{ display: 'flex', alignItems: 'center', gap: 26, fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase' }}>
                    <Link href="/problems" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Problems</Link>
                    <Link href="/dashboard" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Dashboard</Link>
                    <Link href="/practice" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Practice</Link>
                    <Link href="/drills" className="cd-nav-link" style={{ color: 'var(--cd-text)', textDecoration: 'none', borderBottom: `2px solid ${ORANGE}`, paddingBottom: 4 }}>Drills</Link>
                    <Link href="/flashcards" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Flashcards</Link>
                    <Link href="/review" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Code Review</Link>
                    <Link href="/rules" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Rules</Link>
                    <Link href="/leaderboard" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Leaderboard</Link>
                </div>
            </div>
            {me && <UserMenu username={me.username} plan={me.plan} />}
        </nav>
    );

    const pageWrap = (children: React.ReactNode) => (
        <div className={`${chakraPetch.className} cd-page`} style={{
            minHeight: '100vh', background: BG,
            color: 'var(--cd-text)'
        }}>
            <style>{cdStyles}</style>
            {nav}
            {children}
        </div>
    );

    if (loading) return pageWrap(<div className={jetbrainsMono.className} style={{ textAlign: 'center', padding: '120px 24px', color: TEXT_DIM, fontSize: 13 }}>&gt; loading drill rack…</div>);
    if (requiresPro) return pageWrap(<main style={{ maxWidth: 1120, margin: '0 auto', padding: '80px 24px' }}><UpgradeBanner reason="drills" /></main>);
    if (error && !rack) return pageWrap(<div className={jetbrainsMono.className} style={{ textAlign: 'center', padding: '120px 24px', color: ORANGE, fontSize: 13 }}>&gt; {error}</div>);
    if (!rack) return null;

    const doneCount = rack.slots.filter(s => s.status === 'done').length;
    const cyclePct = Math.round((doneCount / rack.slots.length) * 100);
    const resetSecondsLeft = Math.max(0, Math.round((new Date(rack.resetAt).getTime() - now) / 1000));

    // --- Active drill / review view ---
    if (active || reviewing) {
        const slot = active?.meta || rack.slots.find(s => s.type === reviewing)!;
        const displayResult = submitResult || (reviewing ? reviewCache[reviewing] : null);
        const elapsedNow = active && !submitResult ? Math.max(0, Math.round((now - new Date(active.startedAt).getTime() - active.pausedDurationMs) / 1000)) : (displayResult?.result?.elapsedSeconds ?? 0);
        const overCap = active ? elapsedNow > slot.timeLimitSeconds : false;

        return pageWrap(
            <main style={{ maxWidth: 900, margin: '0 auto', padding: '32px 40px 100px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
                    <button onClick={backToRack} className={jetbrainsMono.className} style={{ background: 'none', border: 'none', color: TEXT_DIM, fontSize: 12, cursor: 'pointer', padding: 0 }}>← Back to rack</button>
                    {active && !submitResult && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ width: 6, height: 6, background: overCap ? ORANGE : BLUE, animation: 'cdBlink 1.2s steps(1,end) infinite' }} />
                            <span className={jetbrainsMono.className} style={{ fontSize: 12, color: overCap ? ORANGE : BLUE }}>{formatClock(elapsedNow)} / {formatClock(slot.timeLimitSeconds)} cap</span>
                        </div>
                    )}
                </div>

                <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.2em', textTransform: 'uppercase', color: ORANGE, marginBottom: 8 }}>{slot.subsystem}</div>
                <h1 style={{ fontSize: 30, fontWeight: 700, margin: '0 0 20px', textTransform: 'uppercase' }}>{slot.title}</h1>

                {!displayResult && active && active.type === 'complexity-call' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                        {active.content.items.map((it: any, i: number) => (
                            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                <CodeBlock code={it.code} />
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                    {COMPLEXITY_OPTIONS.map((opt, oi) => (
                                        <button key={opt} onClick={() => setMcAnswers(a => a.map((v, ai) => ai === i ? oi : v))} className={`${jetbrainsMono.className} cd-opt`} style={{
                                            border: `1px solid ${mcAnswers[i] === oi ? BLUE : BORDER}`, background: mcAnswers[i] === oi ? BLUE_BG : PANEL,
                                            color: mcAnswers[i] === oi ? 'var(--cd-text)' : TEXT_DIM, fontSize: 12, padding: '8px 14px', cursor: 'pointer'
                                        }}>{opt}</button>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {!displayResult && active && active.type === 'off-by-one' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                        {active.content.items.map((it: any, i: number) => (
                            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                <CodeBlock code={it.code} />
                                <button onClick={() => setMcAnswers(a => a.map((v, ai) => ai === i ? !v : v))} className={jetbrainsMono.className} style={{
                                    alignSelf: 'flex-start', border: `1px solid ${mcAnswers[i] ? ORANGE : BORDER}`, background: mcAnswers[i] ? ORANGE_BG : PANEL,
                                    color: mcAnswers[i] ? ORANGE : TEXT_DIM, fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', padding: '9px 16px', cursor: 'pointer'
                                }}>{mcAnswers[i] ? '✕ Flagged as buggy' : 'Flag as buggy'}</button>
                            </div>
                        ))}
                    </div>
                )}

                {!displayResult && active && active.type === 'pattern-match' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                        {active.content.items.map((it: any, i: number) => (
                            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 10, border: `1px solid ${BORDER_SOFT}`, background: CARD, padding: 16 }}>
                                <div style={{ fontSize: 15, fontWeight: 600 }}>{it.title}</div>
                                <p className={jetbrainsMono.className} style={{ fontSize: 12, lineHeight: 1.6, color: TEXT_DIM, margin: 0, whiteSpace: 'pre-wrap' }}>{it.description}</p>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                                    {it.options.map((opt: string) => (
                                        <button key={opt} onClick={() => setMcAnswers(a => a.map((v, ai) => ai === i ? opt : v))} className={`${jetbrainsMono.className} cd-opt`} style={{
                                            border: `1px solid ${mcAnswers[i] === opt ? BLUE : BORDER}`, background: mcAnswers[i] === opt ? BLUE_BG : PANEL,
                                            color: mcAnswers[i] === opt ? 'var(--cd-text)' : TEXT_DIM, fontSize: 11.5, padding: '8px 14px', cursor: 'pointer', textTransform: 'capitalize'
                                        }}>{opt.replace(/-/g, ' ')}</button>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {!displayResult && active && active.type === 'recursion-trace' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                        {active.content.items.map((it: any, i: number) => (
                            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                <CodeBlock code={it.code} />
                                <div className={jetbrainsMono.className} style={{ fontSize: 12.5, color: TEXT_DIM }}>Call: <span style={{ color: BLUE }}>{it.callDescription}</span></div>
                                <input
                                    value={mcAnswers[i] || ''}
                                    onChange={e => setMcAnswers(a => a.map((v, ai) => ai === i ? e.target.value : v))}
                                    placeholder="Predicted return value"
                                    className={jetbrainsMono.className}
                                    style={{ background: 'var(--cd-bg-input)', border: `1px solid ${BORDER}`, padding: '10px 12px', color: 'var(--cd-text)', fontSize: 13 }}
                                />
                            </div>
                        ))}
                    </div>
                )}

                {!displayResult && active && active.type === 'big-o-budget' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <p className={jetbrainsMono.className} style={{ fontSize: 12.5, lineHeight: 1.8, color: TEXT_DIM, margin: 0 }}>{active.content.description}</p>
                        <div className={jetbrainsMono.className} style={{ fontSize: 11, color: ORANGE, letterSpacing: '.08em', textTransform: 'uppercase' }}>Target: {active.content.targetComplexity}</div>
                        <CodeBlock code={active.content.bruteForceCode} />
                        <div className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIMMER, letterSpacing: '.14em', textTransform: 'uppercase' }}>Example cases</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {active.content.testCases.slice(0, 2).map((tc: any, i: number) => (
                                <div key={i} className={jetbrainsMono.className} style={{ fontSize: 11.5, color: TEXT_DIM, background: 'var(--cd-bg-input)', border: `1px solid ${BORDER_SOFT}`, padding: '8px 12px' }}>
                                    solve({JSON.stringify(tc.input.nums)}) → {tc.expectedOutput}
                                </div>
                            ))}
                        </div>
                        <select value={bigOLang} onChange={e => setBigOLang(e.target.value)} className={jetbrainsMono.className} style={{ alignSelf: 'flex-start', background: 'var(--cd-bg-input)', border: `1px solid ${BORDER}`, padding: '8px 10px', color: BLUE, fontSize: 12.5 }}>
                            {DRILL_LANGUAGES.map(l => <option key={l} value={l}>{DRILL_LANG_LABEL[l]}</option>)}
                        </select>
                        <div style={{ height: 320, border: `1px solid ${BORDER}`, overflow: 'hidden' }}>
                            <MonacoEditor
                                height="100%" language={bigOLang === 'csharp' ? 'csharp' : bigOLang} value={bigOCode} onChange={v => setBigOCode(v || '')}
                                theme={MONACO_THEME_NAME[theme]} beforeMount={m => defineMonacoThemes(m, 'teal')}
                                options={{ fontSize: 13.5, minimap: { enabled: false }, scrollBeyondLastLine: false, padding: { top: 14, bottom: 14 }, lineNumbers: 'on', fontFamily: 'JetBrains Mono, Fira Code, monospace' }}
                            />
                        </div>
                    </div>
                )}

                {!displayResult && active && (
                    <button onClick={() => submitDrill()} disabled={submitting} className={`${jetbrainsMono.className} cd-btn-primary`} style={{
                        marginTop: 24, width: '100%', border: 'none', background: BLUE, color: 'var(--cd-bg)', fontSize: 13, fontWeight: 700,
                        letterSpacing: '.14em', textTransform: 'uppercase', padding: 15, cursor: submitting ? 'default' : 'pointer'
                    }}>
                        {submitting ? (active.type === 'big-o-budget' ? 'Running…' : 'Submitting…') : 'Submit'}
                    </button>
                )}
                {error && <div className={jetbrainsMono.className} style={{ color: ORANGE, fontSize: 12, marginTop: 12 }}>&gt; {error}</div>}

                {displayResult && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                        <div style={{ border: `1px solid ${displayResult.result?.passed ? 'oklch(75% 0.15 220 / 0.4)' : 'var(--cd-tint-orange-border)'}`, background: displayResult.result?.passed ? BLUE_BG : ORANGE_BG, padding: '18px 20px' }}>
                            <div className={jetbrainsMono.className} style={{ fontSize: 13, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: displayResult.result?.passed ? BLUE : ORANGE }}>
                                {displayResult.result?.passed ? '✓ Cleared' : `${displayResult.result?.correctCount}/${displayResult.result?.totalCount} correct`}
                            </div>
                            <div className={jetbrainsMono.className} style={{ fontSize: 11.5, color: TEXT_DIM, marginTop: 6 }}>{displayResult.result?.elapsedSeconds}s elapsed</div>
                        </div>

                        {slot.type === 'complexity-call' && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                {displayResult.analyzer.items.map((it: any, i: number) => (
                                    <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                        <CodeBlock code={it.code} />
                                        <span className={jetbrainsMono.className} style={{ fontSize: 12, color: it.picked === it.correctIndex ? BLUE : ORANGE }}>
                                            Correct: {COMPLEXITY_OPTIONS[it.correctIndex]}{it.picked !== it.correctIndex && it.picked != null ? ` · you picked ${COMPLEXITY_OPTIONS[it.picked]}` : ''}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                        {slot.type === 'off-by-one' && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                {displayResult.analyzer.items.map((it: any, i: number) => (
                                    <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                        <CodeBlock code={it.code} />
                                        <span className={jetbrainsMono.className} style={{ fontSize: 12, color: !!it.picked === it.buggy ? BLUE : ORANGE }}>{it.buggy ? 'Buggy' : 'Correct as written'} — {it.explanation}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                        {slot.type === 'pattern-match' && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                {displayResult.analyzer.items.map((it: any, i: number) => (
                                    <div key={i} className={jetbrainsMono.className} style={{ fontSize: 12.5, color: it.picked === it.correctCategory ? BLUE : ORANGE }}>
                                        {it.title} — correct: {it.correctCategory.replace(/-/g, ' ')}{it.picked !== it.correctCategory ? ` · you picked ${String(it.picked).replace(/-/g, ' ')}` : ''}
                                    </div>
                                ))}
                            </div>
                        )}
                        {slot.type === 'recursion-trace' && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                                {displayResult.analyzer.items.map((it: any, i: number) => (
                                    <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                        <CodeBlock code={it.code} />
                                        <span className={jetbrainsMono.className} style={{ fontSize: 12, color: TEXT_DIM }}>Call: {it.callDescription} → correct: <span style={{ color: BLUE }}>{it.correctAnswer}</span>{it.picked !== it.correctAnswer ? ` · you answered "${it.picked}"` : ''}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                        {slot.type === 'big-o-budget' && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                {displayResult.analyzer.testCaseResults.map((r: any, i: number) => (
                                    <div key={i} className={jetbrainsMono.className} style={{ fontSize: 12, color: r.passed ? BLUE : ORANGE }}>Test {i + 1}: {r.passed ? 'passed' : r.error || 'failed'}</div>
                                ))}
                                <div className={jetbrainsMono.className} style={{ fontSize: 12, color: displayResult.analyzer.stressResult.passed ? BLUE : ORANGE }}>
                                    Complexity budget: {displayResult.analyzer.stressResult.passed ? `met (${displayResult.analyzer.stressResult.time}s)` : displayResult.analyzer.stressResult.error || 'over budget'}
                                </div>
                            </div>
                        )}

                        {active && submitResult?.nextSlot && (
                            <button onClick={() => { backToRack(); }} className={`${jetbrainsMono.className} cd-btn-primary`} style={{
                                border: 'none', background: BLUE, color: 'var(--cd-bg)', fontSize: 12, fontWeight: 700,
                                letterSpacing: '.1em', textTransform: 'uppercase', padding: '13px 22px', cursor: 'pointer', alignSelf: 'flex-start'
                            }}>
                                Next drill: {submitResult.nextSlot.title} →
                            </button>
                        )}
                        {active && submitResult?.rackComplete && (
                            <div className={jetbrainsMono.className} style={{ fontSize: 13, color: ORANGE }}>Rack complete for today. Come back after reset for a new set.</div>
                        )}
                        {!active && reviewing && (
                            <button onClick={backToRack} className={`${jetbrainsMono.className} cd-btn-ghost`} style={{ border: `1px solid ${BORDER}`, background: 'transparent', color: TEXT_DIM, fontSize: 12, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', padding: '13px 22px', cursor: 'pointer', alignSelf: 'flex-start' }}>
                                Back to rack
                            </button>
                        )}
                    </div>
                )}
            </main>
        );
    }

    // --- Rack overview ---
    return pageWrap(
        <>
            <section style={{ maxWidth: 1440, margin: '0 auto', padding: '36px 40px 22px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 32, flexWrap: 'wrap' }}>
                <div>
                    <div className={jetbrainsMono.className} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, fontSize: 11, letterSpacing: '.26em', textTransform: 'uppercase', color: ORANGE }}>
                        <span style={{ width: 20, height: 1, background: ORANGE }} />
                        <span>[ DAILY CYCLE · {doneCount} OF {rack.slots.length} COMPLETE ]</span>
                    </div>
                    <h1 style={{ fontSize: 44, fontWeight: 700, margin: '0 0 12px', lineHeight: 1, textTransform: 'uppercase' }}>Drill Rack<span style={{ color: ORANGE }}>_</span></h1>
                    <p className={jetbrainsMono.className} style={{ margin: 0, fontSize: 13, lineHeight: 1.8, color: TEXT_DIM, maxWidth: '58ch' }}>
                        &gt; Five short-cycle drills, rebuilt every 24h. Timed, no opponent, no rating movement — pure reflex maintenance.
                    </p>
                </div>
                <div style={{ border: '1px solid var(--cd-tint-orange-border)', background: 'var(--cd-tint-orange-strong)', padding: '16px 22px', textAlign: 'right', clipPath: 'polygon(0 0,100% 0,100% 82%,90% 100%,0 100%)' }}>
                    <div className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.22em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 8 }}>Rack resets in</div>
                    <div className={jetbrainsMono.className} style={{ fontSize: 26, lineHeight: 1, color: ORANGE }}>{formatClock(resetSecondsLeft)}</div>
                </div>
            </section>

            <section style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 26px' }}>
                <div style={{ display: 'flex', gap: 4 }}>
                    {rack.slots.map((s, i) => (
                        <div key={i} style={{ flex: 1, height: 6, background: s.status === 'done' ? BLUE : s.status === 'ready' ? ORANGE : BORDER_SOFT }} />
                    ))}
                </div>
                <div className={jetbrainsMono.className} style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 9, letterSpacing: '.16em', textTransform: 'uppercase', color: TEXT_DIMMER }}>
                    <span>Cycle progress {cyclePct}%</span>
                    {stats && stats.racksCompleted > 0 && <span>Racks completed · {stats.racksCompleted}</span>}
                </div>
            </section>

            <section style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))', gap: 14 }}>
                {rack.slots.map((s, i) => {
                    const done = s.status === 'done';
                    const isActive = s.status === 'ready';
                    const locked = s.status === 'locked';
                    const isLoading = startingType === s.type;
                    const statusLabel = done ? 'Cleared' : isActive ? 'Ready' : 'Locked';
                    const statusColor = done ? BLUE : isActive ? ORANGE : TEXT_DIMMER;
                    const statusBg = done ? BLUE_BG : isActive ? ORANGE_BG : CARD;
                    const timeLine = done && s.result
                        ? `Cleared · ${s.result.elapsedSeconds}s · ${s.result.correctCount}/${s.result.totalCount}`
                        : isActive
                            ? (s.started ? 'In progress · resume below' : 'Loaded · awaiting start')
                            : `Locked · finish drill ${String(i).padStart(2, '0')}`;
                    return (
                        <div key={s.type} className="cd-drill-card" style={{
                            position: 'relative',
                            border: `1px solid ${isActive ? 'var(--cd-tint-orange-border)' : BORDER}`,
                            background: isActive ? 'linear-gradient(140deg,var(--cd-tint-orange-strong),' + PANEL + ')' : PANEL,
                            padding: 22, display: 'flex', flexDirection: 'column', gap: 16, opacity: locked ? 0.6 : isLoading ? 0.45 : 1,
                            transition: 'opacity .15s',
                            clipPath: 'polygon(0 0,100% 0,100% 90%,94% 100%,0 100%)', animation: 'cdBootIn .35s ease both'
                        }}>
                            {isLoading && (
                                <div style={{
                                    position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    gap: 10, background: 'var(--cd-overlay)', zIndex: 1
                                }}>
                                    <span style={{ width: 7, height: 7, background: ORANGE, borderRadius: '50%', animation: 'cdBlink 0.9s steps(1,end) infinite' }} />
                                    <span className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', color: ORANGE }}>Loading drill…</span>
                                </div>
                            )}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.2em', textTransform: 'uppercase', color: TEXT_DIMMER }}>DRILL {String(i + 1).padStart(2, '0')}</span>
                                <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.14em', textTransform: 'uppercase', padding: '4px 8px', background: statusBg, color: statusColor }}>{statusLabel}</span>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <span style={{ fontSize: 19, fontWeight: 700, textTransform: 'uppercase', lineHeight: 1.15 }}>{s.title}</span>
                                <span className={jetbrainsMono.className} style={{ fontSize: 11, lineHeight: 1.7, color: TEXT_DIM }}>{s.desc}</span>
                            </div>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                <span className={jetbrainsMono.className} style={{ fontSize: 10, color: TEXT_DIM, border: `1px solid ${BORDER_SOFT}`, padding: '3px 8px' }}>{s.timeLimitSeconds}s cap</span>
                                <span className={jetbrainsMono.className} style={{ fontSize: 10, color: TEXT_DIM, border: `1px solid ${BORDER_SOFT}`, padding: '3px 8px' }}>{s.subsystem}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 2 }}>
                                <span className={jetbrainsMono.className} style={{ fontSize: 11, color: done ? BLUE : isActive ? 'oklch(75% 0.1 55)' : TEXT_DIMMER }}>{timeLine}</span>
                                <button
                                    onClick={() => done ? setReviewing(s.type) : isActive ? startDrill(s.type, s) : undefined}
                                    disabled={locked || startingType !== null}
                                    className={jetbrainsMono.className}
                                    style={{
                                        border: `1px solid ${isActive ? ORANGE : locked ? BORDER : BLUE}`, background: 'transparent',
                                        color: isActive ? ORANGE : locked ? TEXT_DIMMER : BLUE, fontSize: 10, fontWeight: 700,
                                        letterSpacing: '.2em', textTransform: 'uppercase', padding: '11px 18px', cursor: locked ? 'default' : 'pointer',
                                        clipPath: 'polygon(0 0,100% 0,100% 68%,88% 100%,0 100%)'
                                    }}
                                >
                                    {isLoading ? 'Loading…' : done ? 'Review' : isActive ? (s.started ? 'Resume' : 'Start') : 'Locked'}
                                </button>
                            </div>
                        </div>
                    );
                })}
            </section>

            <section className="cd-readouts" style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 80px', display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 14 }}>
                {[
                    { label: 'Median reaction', value: stats?.medianReactionSeconds != null ? `${stats.medianReactionSeconds}s` : '—', color: BLUE },
                    { label: 'Drill accuracy · 30d', value: stats?.accuracy != null ? `${stats.accuracy}%` : '—', color: 'var(--cd-text)' },
                    { label: 'Racks completed', value: String(stats?.racksCompleted ?? 0), color: 'oklch(75% 0.1 55)' }
                ].map(r => (
                    <div key={r.label} style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '20px 22px', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16 }}>
                        <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.2em', textTransform: 'uppercase', color: TEXT_DIMMER }}>{r.label}</span>
                        <span className={jetbrainsMono.className} style={{ fontSize: 20, color: r.color }}>{r.value}</span>
                    </div>
                ))}
            </section>

            <footer style={{ borderTop: `1px solid ${BORDER_SOFT}`, padding: '26px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, maxWidth: 1440, margin: '0 auto', flexWrap: 'wrap' }}>
                <span className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', color: TEXT_DIMMER }}>CodeDuel — race your rival</span>
                <div className={jetbrainsMono.className} style={{ display: 'flex', gap: 20, fontSize: 11, color: TEXT_DIMMER }}>
                    <Link href="/privacy?from=drills" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy</Link>
                    <Link href="/terms?from=drills" style={{ color: 'inherit', textDecoration: 'none' }}>Terms</Link>
                </div>
            </footer>
        </>
    );
}
