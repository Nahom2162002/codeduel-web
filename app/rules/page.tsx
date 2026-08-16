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

// Darker "control deck" surfaces on the same brand hue (260) — matches the dashboard/problems redesign.
const BG = 'oklch(9% 0.02 260)';
const PANEL = 'oklch(13.5% 0.02 260)';
const CARD = 'oklch(16% 0.02 260)';
const BORDER = 'oklch(26% 0.02 260)';
const BORDER_SOFT = 'oklch(20% 0.02 260)';
const TEXT_DIM = 'oklch(62% 0.02 260)';
const TEXT_DIMMER = 'oklch(45% 0.02 260)';

const kbdStyle: React.CSSProperties = {
    display: 'inline-block',
    padding: '2px 6px',
    border: `1px solid ${BORDER}`,
    borderBottom: `2px solid ${BORDER}`,
    borderRadius: 3,
    background: CARD,
    color: 'oklch(88% 0.01 260)',
    fontWeight: 700
};

interface Me {
    username: string;
    plan: string;
    hasHadTrial?: boolean;
    isTrialing?: boolean;
}

function DuelIcon({ size = 28 }: { size?: number }) {
    return (
        <svg width={size} height={size * (24 / 32)} viewBox="0 0 32 24" fill="none">
            <path d="M4 4L14 12L4 20" stroke={BLUE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M28 4L18 12L28 20" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

const TOC = [
    { n: '01', label: 'Duel protocol', href: '#duel' },
    { n: '02', label: 'Score matrix', href: '#scoring' },
    { n: '03', label: 'Daily limits', href: '#limits' },
    { n: '04', label: 'Auxiliary modes', href: '#modes' },
    { n: '05', label: 'Integrity clause', href: '#fairplay' },
    { n: '06', label: 'Runtime spec', href: '#specs' },
];

const STEPS = [
    { n: 'STEP 01', label: 'Identical problem issued to both parties' },
    { n: 'STEP 02', label: 'You write and submit in the browser editor' },
    { n: 'STEP 03', label: 'Claude compiles a fresh solution' },
    { n: 'STEP 04', label: 'Both run the same hidden tests, scored side by side' },
];

const SCORING = [
    { name: 'Correctness', pts: 50, w: '50%', color: BLUE, desc: 'The percentage of hidden test cases your code passes, scaled to 50 points.' },
    { name: 'Speed', pts: 10, w: '10%', color: ORANGE, desc: 'Not raw clock time — scored relative to how long Claude took, so beating a slow solve is worth more than beating a fast one.' },
    { name: 'Code quality', pts: 40, w: '40%', color: BLUE, desc: 'Claude reviews both solutions on time complexity, space complexity, readability, edge-case handling and overall elegance.' },
];

// Picked per duel, before you start typing — see lib/aiPaceHandicap.ts.
const PACE_OPTIONS = [
    { name: 'Slow', time: '2.5×', elo: '1.0×', desc: 'Biggest time handicap. Standard ELO — the safe default.' },
    { name: 'Average', time: '1.8×', elo: '1.15×', desc: 'Smaller handicap, bigger ELO swings either way.' },
    { name: 'Fast', time: '1.0×', elo: '1.3×', desc: 'No handicap, Claude at full speed. Biggest ELO swings either way.' },
];

const PLANS = [
    {
        tag: 'FREE TIER', name: 'Free', accent: TEXT_DIM, border: BORDER, bg: PANEL,
        lines: ['3 duels per day, reset at midnight', 'Premium problems visible but locked', 'Sandbox available on non-premium problems', '2 Guided Practice sessions per day', '1 Flashcards round per day', '1 Code Review + 1 Diagnostics sample per day']
    },
    {
        tag: 'PRO TIER', name: 'Pro', accent: BLUE, border: 'oklch(75% 0.15 220 / 0.35)', bg: `linear-gradient(150deg,${BLUE_BG},${PANEL})`,
        lines: ['Unlimited duels', 'Full problem archive unlocked', 'Unlimited Guided Practice + weak-spot queue', 'Daily Drills', 'Unlimited Code Review + Diagnostics']
    },
];

const MODES = ['Guided Practice', 'Daily Drills', 'Sandbox', 'Flashcards', 'Code Review'];

const PROHIBITED = [
    'Submit malicious code intended to compromise the execution sandbox',
    'Attempt to reverse engineer or hack the platform',
    'Share your account credentials with others',
    'Use automated tools or bots to submit solutions',
    'Attempt to artificially manipulate ELO ratings',
];

const SPECS = [
    { label: 'Languages', value: 'Python · JavaScript · TypeScript · Java · C++ · C · C# · Rust · Go' },
    { label: 'Sandbox limits', value: '5s CPU time and 128MB memory per test case' },
    { label: 'Opponent behaviour', value: "Claude writes a fresh solution every duel — never cached, never identical, even on the same problem" },
];

export default function RulesPage() {
    const [me, setMe] = useState<Me | null>(null);
    const router = useRouter();

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) { router.push('/login'); return; }

        fetch('/api/user/me', {
            headers: { authorization: `Bearer ${token}` }
        })
            .then(res => res.json())
            .then(data => { if (data.username) setMe(data); })
            .catch(() => {});
    }, []);

    const cdStyles = `
        @keyframes cdBlink { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }
        .cd-nav-link { transition: color .15s; }
        .cd-nav-link:hover { color: oklch(92% 0.01 260) !important; }
        .cd-toc-link { transition: color .15s, border-color .15s, background .15s; }
        .cd-toc-link:hover { color: ${BLUE} !important; border-color: ${BLUE} !important; background: ${CARD} !important; }
        a.cd-inline-link { color: ${BLUE}; }
        a.cd-inline-link:hover { color: oklch(82% 0.15 220); }
        @media (max-width: 900px) {
            .cd-page .cd-rules-grid { grid-template-columns: 1fr !important; }
            .cd-page .cd-toc { position: static !important; }
        }
        @media (max-width: 768px) {
            .cd-page nav { padding: 16px 20px !important; flex-wrap: wrap !important; row-gap: 12px !important; }
            .cd-page .cd-nav-left { gap: 20px !important; row-gap: 10px !important; flex-wrap: wrap !important; }
            .cd-page .cd-nav-links { gap: 16px !important; font-size: 11px !important; }
            .cd-page section, .cd-page footer { padding-left: 20px !important; padding-right: 20px !important; }
            .cd-page h1 { font-size: 36px !important; }
            .cd-page .cd-steps-grid { grid-template-columns: repeat(2,1fr) !important; }
            .cd-page .cd-plans-grid { grid-template-columns: 1fr !important; }
            .cd-page .cd-specs-grid { grid-template-columns: 1fr !important; }
        }
    `;

    return (
        <div className={`${chakraPetch.className} cd-page`} style={{
            minHeight: '100vh',
            background: BG,
            backgroundImage: `linear-gradient(${BORDER_SOFT} 1px,transparent 1px),linear-gradient(90deg,${BORDER_SOFT} 1px,transparent 1px)`,
            backgroundSize: '56px 56px',
            color: 'oklch(96% 0.01 260)'
        }}>
            <style>{cdStyles}</style>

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
                        <Link href="/review" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Code Review</Link>
                        <Link href="/rules" className="cd-nav-link" style={{ color: 'oklch(96% 0.01 260)', textDecoration: 'none', borderBottom: `2px solid ${BLUE}`, paddingBottom: 4 }}>Rules</Link>
                        <Link href="/leaderboard" className="cd-nav-link" style={{ color: TEXT_DIM, textDecoration: 'none' }}>Leaderboard</Link>
                    </div>
                </div>
                {me && <UserMenu username={me.username} plan={me.plan} hasHadTrial={me.hasHadTrial} isTrialing={me.isTrialing} />}
            </nav>

            <section style={{ maxWidth: 1440, margin: '0 auto', padding: '44px 40px 32px' }}>
                <div className={jetbrainsMono.className} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, fontSize: 11, letterSpacing: '.26em', textTransform: 'uppercase', color: BLUE }}>
                    <span style={{ width: 20, height: 1, background: BLUE }} />
                    <span>[ OPERATING MANUAL // REV 4.2 ]</span>
                </div>
                <h1 style={{ fontSize: 52, fontWeight: 700, margin: '0 0 12px', lineHeight: 1, textTransform: 'uppercase' }}>
                    Rules &amp; Scoring<span style={{ color: BLUE }}>_</span>
                </h1>
                <p className={jetbrainsMono.className} style={{ margin: 0, fontSize: 13, lineHeight: 1.8, color: TEXT_DIM, maxWidth: '66ch' }}>
                    &gt; How a duel runs, how the analyzer scores you against Claude, and what's expected of you as an operator.
                </p>
            </section>

            <section className="cd-rules-grid" style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 24px', display: 'grid', gridTemplateColumns: '260px minmax(0,1fr)', gap: 14, alignItems: 'start' }}>
                <div className="cd-toc" style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: 20, position: 'sticky', top: 20 }}>
                    <div className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 14 }}>Index</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {TOC.map(t => (
                            <a key={t.href} href={t.href} className={`${jetbrainsMono.className} cd-toc-link`} style={{ fontSize: 11, letterSpacing: '.08em', color: TEXT_DIM, padding: '9px 10px', borderLeft: `2px solid ${BORDER_SOFT}`, textDecoration: 'none' }}>
                                {t.n} · {t.label}
                            </a>
                        ))}
                    </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div id="duel" style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '28px 30px', scrollMarginTop: 20 }}>
                        <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: BLUE, marginBottom: 12 }}>01 · Duel protocol</div>
                        <h2 style={{ fontSize: 26, fontWeight: 700, margin: '0 0 14px', textTransform: 'uppercase' }}>How a duel works</h2>
                        <p className={jetbrainsMono.className} style={{ margin: 0, fontSize: 12.5, lineHeight: 1.9, color: TEXT_DIM, maxWidth: '78ch' }}>
                            You and Claude receive the identical problem at the identical moment. You write your solution in the browser editor and hit Submit; Claude compiles its own. Both run against the same hidden test cases, and results are scored side by side.
                        </p>
                        <div className="cd-steps-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10, marginTop: 24 }}>
                            {STEPS.map(s => (
                                <div key={s.n} style={{ border: `1px solid ${BORDER_SOFT}`, background: CARD, padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                                    <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.16em', color: TEXT_DIMMER }}>{s.n}</span>
                                    <span className={jetbrainsMono.className} style={{ fontSize: 11.5, lineHeight: 1.6, color: 'oklch(85% 0.01 260)' }}>{s.label}</span>
                                </div>
                            ))}
                        </div>
                        <div className={jetbrainsMono.className} style={{ marginTop: 16, borderLeft: `2px solid ${BLUE}`, background: BLUE_BG, padding: '14px 18px', fontSize: 12, lineHeight: 1.85, color: 'oklch(85% 0.05 220)' }}>
                            &gt; Reaching for the mouse costs a second or two you don't get back against the clock. Press <kbd style={kbdStyle}>Shift</kbd> + <kbd style={kbdStyle}>Enter</kbd> from inside the editor to submit instantly.
                        </div>
                    </div>

                    <div id="scoring" style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '28px 30px', scrollMarginTop: 20 }}>
                        <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: BLUE, marginBottom: 12 }}>02 · Score matrix</div>
                        <h2 style={{ fontSize: 26, fontWeight: 700, margin: '0 0 20px', textTransform: 'uppercase' }}>How scoring works</h2>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                            {SCORING.map(s => (
                                <div key={s.name} style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 16, flexWrap: 'wrap' }}>
                                        <span style={{ fontSize: 18, fontWeight: 700, textTransform: 'uppercase', color: 'oklch(93% 0.01 260)' }}>{s.name}</span>
                                        <span className={jetbrainsMono.className} style={{ fontSize: 12, letterSpacing: '.14em', textTransform: 'uppercase', color: s.color }}>Up to {s.pts} pts</span>
                                    </div>
                                    <div style={{ height: 10, background: 'oklch(11% 0.02 260)', border: `1px solid ${BORDER_SOFT}`, padding: 1 }}>
                                        <div style={{ height: '100%', width: s.w, background: `repeating-linear-gradient(90deg,${s.color} 0 5px,oklch(11% 0.02 260) 5px 7px)` }} />
                                    </div>
                                    <span className={jetbrainsMono.className} style={{ fontSize: 11.5, lineHeight: 1.8, color: TEXT_DIM, maxWidth: '80ch' }}>{s.desc}</span>
                                </div>
                            ))}
                        </div>
                        <div className={jetbrainsMono.className} style={{ marginTop: 24, borderLeft: `2px solid ${ORANGE}`, background: 'oklch(14% 0.03 55)', padding: '16px 18px', fontSize: 12, lineHeight: 1.85, color: 'oklch(78% 0.06 55)' }}>
                            &gt; Higher total takes the duel. A draw fires only on an exact tie — one point decides otherwise. ELO then moves with the result and the problem's difficulty: wide swings on Hard, narrow on Easy. Draws always return +5.
                        </div>

                        <h3 style={{ fontSize: 15, fontWeight: 700, textTransform: 'uppercase', margin: '28px 0 14px', color: 'oklch(93% 0.01 260)' }}>Claude's pace</h3>
                        <p className={jetbrainsMono.className} style={{ margin: '0 0 16px', fontSize: 12, lineHeight: 1.8, color: TEXT_DIM, maxWidth: '80ch' }}>
                            Picked before you start typing. A smaller handicap makes Claude a tougher opponent, so the ELO change from the result — win, loss, or draw — scales up to match. Always picking the biggest handicap keeps things safe, but caps how much a win is worth.
                        </p>
                        <div className="cd-specs-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 14 }}>
                            {PACE_OPTIONS.map(p => (
                                <div key={p.name} style={{ border: `1px solid ${BORDER_SOFT}`, background: CARD, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
                                        <span style={{ fontSize: 15, fontWeight: 700, textTransform: 'uppercase' }}>{p.name}</span>
                                        <span className={jetbrainsMono.className} style={{ fontSize: 11, color: BLUE }}>{p.elo} ELO</span>
                                    </div>
                                    <span className={jetbrainsMono.className} style={{ fontSize: 10.5, letterSpacing: '.1em', textTransform: 'uppercase', color: TEXT_DIMMER }}>{p.time} time handicap</span>
                                    <span className={jetbrainsMono.className} style={{ fontSize: 11.5, lineHeight: 1.7, color: 'oklch(85% 0.01 260)' }}>{p.desc}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div id="limits" className="cd-plans-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 14, scrollMarginTop: 20 }}>
                        {PLANS.map(p => (
                            <div key={p.name} style={{ border: `1px solid ${p.border}`, background: p.bg, padding: '26px 28px', display: 'flex', flexDirection: 'column', gap: 14, clipPath: 'polygon(0 0,100% 0,100% 92%,95% 100%,0 100%)' }}>
                                <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: p.accent }}>03 · Daily limits — {p.tag}</span>
                                <span style={{ fontSize: 24, fontWeight: 700, textTransform: 'uppercase' }}>{p.name}</span>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                                    {p.lines.map(l => (
                                        <div key={l} className={jetbrainsMono.className} style={{ display: 'flex', gap: 10, fontSize: 11.5, lineHeight: 1.6, color: TEXT_DIM }}>
                                            <span style={{ color: p.accent }}>›</span><span>{l}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div id="modes" style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '28px 30px', scrollMarginTop: 20 }}>
                        <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: BLUE, marginBottom: 12 }}>04 · Auxiliary modes</div>
                        <h2 style={{ fontSize: 26, fontWeight: 700, margin: '0 0 16px', textTransform: 'uppercase' }}>Training does not move ELO</h2>
                        <p className={jetbrainsMono.className} style={{ margin: '0 0 18px', fontSize: 12.5, lineHeight: 1.9, color: TEXT_DIM, maxWidth: '78ch' }}>
                            Guided Practice, Daily Drills, Sandbox, Flashcards and Code Review are calibration tools. None of them touch your rating or duel record — only Duels count.
                        </p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {MODES.map(m => (
                                <span key={m} className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: TEXT_DIM, border: `1px solid ${BORDER_SOFT}`, padding: '7px 12px' }}>{m}</span>
                            ))}
                        </div>
                    </div>

                    <div id="fairplay" style={{ border: '1px solid oklch(30% 0.06 55)', background: `linear-gradient(120deg,${ORANGE_BG},${PANEL})`, padding: '28px 30px', scrollMarginTop: 20 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                            <span style={{ width: 6, height: 6, background: ORANGE, animation: 'cdBlink 1.3s steps(1,end) infinite' }} />
                            <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: ORANGE }}>05 · Integrity clause</span>
                        </div>
                        <h2 style={{ fontSize: 26, fontWeight: 700, margin: '0 0 14px', textTransform: 'uppercase' }}>Fair play</h2>
                        <p className={jetbrainsMono.className} style={{ margin: '0 0 18px', fontSize: 12.5, lineHeight: 1.9, color: TEXT_DIM, maxWidth: '78ch' }}>
                            The rating only measures you if the code you submit is yours. Pasting a solution from another AI tool or the internet defeats the purpose — nothing detects it, so this runs on the honor system.
                        </p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {PROHIBITED.map(p => (
                                <div key={p} className={jetbrainsMono.className} style={{ display: 'flex', gap: 12, alignItems: 'baseline', fontSize: 12, lineHeight: 1.7, color: 'oklch(78% 0.03 55)' }}>
                                    <span style={{ color: ORANGE }}>✕</span><span>{p}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div id="specs" style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '28px 30px', scrollMarginTop: 20 }}>
                        <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: BLUE, marginBottom: 20 }}>06 · Runtime spec</div>
                        <div className="cd-specs-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 14 }}>
                            {SPECS.map(s => (
                                <div key={s.label} style={{ border: `1px solid ${BORDER_SOFT}`, background: CARD, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                                    <span className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.2em', textTransform: 'uppercase', color: TEXT_DIMMER }}>{s.label}</span>
                                    <span className={jetbrainsMono.className} style={{ fontSize: 12, lineHeight: 1.7, color: 'oklch(85% 0.01 260)' }}>{s.value}</span>
                                </div>
                            ))}
                        </div>
                        <p className={jetbrainsMono.className} style={{ margin: '22px 0 0', fontSize: 12, color: TEXT_DIMMER }}>
                            Full legal terms: <Link href="/terms?from=rules" className="cd-inline-link">Terms of Service</Link>
                        </p>
                    </div>
                </div>
            </section>

            <footer style={{ borderTop: `1px solid ${BORDER_SOFT}`, padding: '26px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, maxWidth: 1440, margin: '0 auto', flexWrap: 'wrap' }}>
                <span className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', color: TEXT_DIMMER }}>CodeDuel — stay sharp</span>
                <div className={jetbrainsMono.className} style={{ display: 'flex', gap: 20, fontSize: 11, color: TEXT_DIMMER }}>
                    <Link href="/privacy?from=rules" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy</Link>
                    <Link href="/terms?from=rules" style={{ color: 'inherit', textDecoration: 'none' }}>Terms</Link>
                </div>
            </footer>
        </div>
    );
}
