'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { JetBrains_Mono, Chakra_Petch, Press_Start_2P } from 'next/font/google';

const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });
const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });
const pressStart2P = Press_Start_2P({ subsets: ['latin'], weight: '400' });

const BLUE = 'oklch(75% 0.15 220)';
const ORANGE = 'oklch(75% 0.15 55)';
const BLUE_BG = 'oklch(75% 0.15 220 / 0.18)';
const ORANGE_BG = 'oklch(75% 0.15 55 / 0.18)';

const BG = 'oklch(9% 0.02 260)';
const PANEL = 'oklch(13.5% 0.02 260)';
const CARD = 'oklch(16% 0.02 260)';
const BORDER = 'oklch(26% 0.02 260)';
const BORDER_SOFT = 'oklch(20% 0.02 260)';
const TEXT_DIM = 'oklch(62% 0.02 260)';
const TEXT_DIMMER = 'oklch(45% 0.02 260)';

// Pixels of the demo video's top edge to crop off (video is 1920x1080), via
// object-fit: cover + object-position: bottom. There's a solid black
// recording-chrome bar measured at ~178px — this crops just past it.
const VIDEO_TOP_CROP_PX = 182;

const YOU_CODE = `def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        need = target - n
        if need in seen:
            return [seen[need], i]
        seen[n] = i
    return []`;

const CLAUDE_CODE = `def two_sum(nums, target):
    idx = {}
    for i, val in enumerate(nums):
        rem = target - val
        if rem in idx:
            return [idx[rem], i]
        idx[val] = i
    return []`;

const LEVELS = [
    { lv: 'LV01', title: 'Pick a problem', desc: 'Choose from 120+ problems across 36 categories and 3 difficulty levels. New problems added regularly.' },
    { lv: 'LV02', title: 'Write your solution', desc: 'Code in the browser with a full VS Code-style editor. 9 languages supported, including Python, JavaScript, TypeScript, Java, C++, and Go.' },
    { lv: 'LV03', title: 'Submit and duel', desc: 'Hit submit and Claude races to solve the same problem. Both solutions run against the same test cases.' },
    { lv: 'LV04', title: 'See who won', desc: 'Results show scores side by side. Claude explains its approach so you actually learn something every time.' }
];

const FEATURES = [
    { title: 'Real Competition', desc: 'You and Claude receive the same problem simultaneously. Both start coding. One wins.', pro: false },
    { title: 'Scored on 3 Dimensions', desc: 'Correctness, speed, and code quality — the same way a real code review works.', pro: false },
    { title: 'Learn From Claude', desc: 'After every duel Claude explains its approach and where your solution could improve.', pro: false },
    { title: 'ELO Rating System', desc: 'Your rating goes up when you win and down when you lose — just like chess.', pro: true },
    { title: 'Weak Spot Detection', desc: 'Your dashboard identifies which categories you consistently lose in and surfaces practice problems.', pro: true },
    { title: 'Progress Dashboard', desc: 'Track your win rate, streak, ELO over time, and performance by difficulty and category.', pro: true },
    { title: 'All Problem Categories', desc: 'All 36 categories — Arrays, Trees, Graphs, Dynamic Programming, Game Theory, Concurrency, Tries, and more.', pro: true },
    { title: 'Unlimited Duels', desc: 'Free tier is limited to 3 duels per day. Pro unlocks unlimited.', pro: true }
].map((f, i) => ({ ...f, code: 'MOD-' + String(i + 1).padStart(2, '0') }));

const FREE_FEATURES = ['3 duels per day', 'Full Monaco editor', 'Claude solution comparison', 'Learn from every duel'];
const PRO_FEATURES = ['Everything in Free', 'Unlimited duels', 'ELO rating system', 'Progress dashboard', 'Weak spot detection', 'Performance analytics', 'New problems added weekly'];

function DuelIcon({ size = 26 }: { size?: number }) {
    return (
        <svg width={size} height={size * (24 / 32)} viewBox="0 0 32 24" fill="none">
            <path d="M4 4L14 12L4 20" stroke={BLUE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M28 4L18 12L28 20" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function InstagramIcon({ size = 17 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" />
        </svg>
    );
}

function TikTokIcon({ size = 17 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
            <path d="M16.6 5.82s.51.5 0 0A4.278 4.278 0 0 1 15.54 3h-3.09v12.4a2.592 2.592 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z" />
        </svg>
    );
}

function XIcon({ size = 17 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
            <path d="M18.9 3H21.6l-5.85 6.69L22.6 21H17.3l-4.16-5.44L8.4 21H5.7l6.26-7.16L5.4 3h5.44l3.76 4.98L18.9 3zm-.93 16.3h1.48L8.1 4.62H6.5l11.47 14.68z" />
        </svg>
    );
}

export default function LandingPage() {
    const [youIdx, setYouIdx] = useState(0);
    const [claudeIdx, setClaudeIdx] = useState(0);
    const [cursorOn, setCursorOn] = useState(true);
    const [scoreYou, setScoreYou] = useState(0);
    const [scoreClaude, setScoreClaude] = useState(0);
    const [showWinner, setShowWinner] = useState(false);
    const [billing, setBilling] = useState<'month' | 'year'>('month');

    // Blinking cursor
    useEffect(() => {
        const t = setInterval(() => setCursorOn(c => !c), 500);
        return () => clearInterval(t);
    }, []);

    // Type-out / score / winner-banner demo loop — same animation as before,
    // just replayed inside the redesigned arena panel.
    useEffect(() => {
        let cancelled = false;
        let yIdx = 0, cIdx = 0, sYou = 0, sClaude = 0;

        function tick() {
            if (cancelled) return;
            const yDone = yIdx >= YOU_CODE.length;
            const cDone = cIdx >= CLAUDE_CODE.length;

            if (!yDone || !cDone) {
                yIdx = Math.min(YOU_CODE.length, yIdx + (yDone ? 0 : 2));
                cIdx = Math.min(CLAUDE_CODE.length, cIdx + (cDone ? 0 : 2));
                setYouIdx(yIdx);
                setClaudeIdx(cIdx);
                setTimeout(tick, 45);
                return;
            }

            if (sYou < 87 || sClaude < 82) {
                sYou = Math.min(87, sYou + 3);
                sClaude = Math.min(82, sClaude + 3);
                setScoreYou(sYou);
                setScoreClaude(sClaude);
                setTimeout(tick, 45);
                return;
            }

            setShowWinner(true);
            setTimeout(() => {
                if (cancelled) return;
                yIdx = 0; cIdx = 0; sYou = 0; sClaude = 0;
                setYouIdx(0); setClaudeIdx(0); setScoreYou(0); setScoreClaude(0); setShowWinner(false);
                setTimeout(tick, 45);
            }, 2500);
        }

        const start = setTimeout(tick, 45);
        return () => { cancelled = true; clearTimeout(start); };
    }, []);

    const youCodeShown = YOU_CODE.slice(0, youIdx);
    const claudeCodeShown = CLAUDE_CODE.slice(0, claudeIdx);
    const youCursorOpacity = youIdx < YOU_CODE.length ? (cursorOn ? 1 : 0) : 0;
    const claudeCursorOpacity = claudeIdx < CLAUDE_CODE.length ? (cursorOn ? 1 : 0) : 0;
    const youWon = scoreYou >= scoreClaude;
    const winnerColor = youWon ? BLUE : ORANGE;

    const cdStyles = `
        @keyframes cdBlink { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }
        @keyframes cdScanSweep { from { transform: translateY(-100%); } to { transform: translateY(1200%); } }
        @keyframes cdBootIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        @keyframes cdPulseVs {
            0%, 100% { transform: translate(-50%,-50%) scale(1); box-shadow: 0 0 0 0 ${BLUE_BG}; }
            50% { transform: translate(-50%,-50%) scale(1.16); box-shadow: 0 0 0 10px oklch(75% 0.15 220 / 0); }
        }
        @keyframes cdFloat { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        .cd-nav-link { transition: color .15s; }
        .cd-nav-link:hover { color: oklch(92% 0.01 260) !important; }
        .cd-btn-primary { transition: background .15s; }
        .cd-btn-primary:hover { background: oklch(82% 0.15 220) !important; }
        .cd-btn-ghost { transition: border-color .15s, color .15s; }
        .cd-btn-ghost:hover { border-color: ${BLUE} !important; color: oklch(96% 0.01 260) !important; }
        .cd-btn-orange:hover { background: oklch(82% 0.15 55) !important; }
        .cd-card:hover { border-color: ${BLUE} !important; background: ${CARD} !important; }
        .cd-pricing-cta:hover { background: ${BLUE} !important; color: oklch(9% 0.02 260) !important; border-color: ${BLUE} !important; }
        .cd-social:hover { color: oklch(92% 0.01 260) !important; }
        @media (max-width: 900px) {
            .cd-page .cd-hero-grid { grid-template-columns: 1fr !important; }
            .cd-page .cd-arena-grid { grid-template-columns: 1fr !important; }
            .cd-page .cd-vs-badge { display: none !important; }
            .cd-page .cd-compare-grid { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 768px) {
            .cd-page nav { padding: 12px 20px !important; }
            .cd-page .cd-nav-links { display: none !important; }
            .cd-page section, .cd-page footer { padding-left: 20px !important; padding-right: 20px !important; }
            .cd-page h1 { font-size: 40px !important; }
        }
    `;

    return (
        <div className={`${chakraPetch.className} cd-page`} style={{
            minHeight: '100vh', background: BG,
            backgroundImage: `linear-gradient(${BORDER_SOFT} 1px,transparent 1px),linear-gradient(90deg,${BORDER_SOFT} 1px,transparent 1px)`,
            backgroundSize: '56px 56px', color: 'oklch(96% 0.01 260)'
        }}>
            <style>{cdStyles}</style>

            <nav style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px 20px',
                padding: '14px 40px', borderBottom: `1px solid ${BORDER_SOFT}`, position: 'sticky', top: 0,
                background: 'oklch(9% 0.02 260 / 0.92)', backdropFilter: 'blur(10px)', zIndex: 50
            }}>
                <Link href="/" style={{
                    display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: 20,
                    letterSpacing: '-0.02em', textDecoration: 'none', color: 'oklch(96% 0.01 260)'
                }}>
                    <DuelIcon />
                    <span className={chakraPetch.className}>CodeDuel</span>
                </Link>
                <div className={`${jetbrainsMono.className} cd-nav-links`} style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px 22px', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: TEXT_DIM }}>
                    <a href="#how-it-works" className="cd-nav-link" style={{ color: 'inherit', textDecoration: 'none' }}>How it works</a>
                    <a href="#features" className="cd-nav-link" style={{ color: 'inherit', textDecoration: 'none' }}>Features</a>
                    <a href="#why-codeduel" className="cd-nav-link" style={{ color: 'inherit', textDecoration: 'none' }}>Why CodeDuel</a>
                    <a href="#pricing" className="cd-nav-link" style={{ color: 'inherit', textDecoration: 'none' }}>Pricing</a>
                    <Link href="/blog" className="cd-nav-link" style={{ color: 'inherit', textDecoration: 'none' }}>Blog</Link>
                    <Link href="/contact" className="cd-nav-link" style={{ color: 'inherit', textDecoration: 'none' }}>Contact</Link>
                </div>
                <Link href="/register" className={`${jetbrainsMono.className} cd-btn-primary`} style={{
                    background: BLUE, color: 'oklch(9% 0.02 260)', fontSize: 11, fontWeight: 700, letterSpacing: '.16em',
                    textTransform: 'uppercase', whiteSpace: 'nowrap', padding: '11px 20px', textDecoration: 'none',
                    clipPath: 'polygon(0 0,100% 0,100% 68%,92% 100%,0 100%)'
                }}>
                    Start dueling
                </Link>
            </nav>

            <section className="cd-hero-grid" style={{ maxWidth: 1440, margin: '0 auto', padding: '64px 40px 40px', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(420px,0.95fr)', gap: 48, alignItems: 'center' }}>
                <div>
                    <div className={jetbrainsMono.className} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18, fontSize: 11, letterSpacing: '.24em', textTransform: 'uppercase', color: BLUE }}>
                        <span style={{ width: 20, height: 1, background: BLUE }} />
                        <span>[ CODING PRACTICE // BUILT FOR THE AI ERA ]</span>
                    </div>
                    <h1 style={{ fontSize: 60, fontWeight: 700, margin: '0 0 20px', lineHeight: 1.02, textTransform: 'uppercase' }}>
                        Think you can out-code <span style={{ color: ORANGE }}>Claude</span>? Give it your best shot<span style={{ color: BLUE }}>_</span>
                    </h1>
                    <p className={jetbrainsMono.className} style={{ margin: '0 0 14px', fontSize: 14, lineHeight: 1.85, color: TEXT_DIM, maxWidth: '58ch' }}>
                        &gt; CodeDuel puts you head-to-head against Claude on real coding problems. Same problem. Same time. One winner.
                    </p>
                    <p className={jetbrainsMono.className} style={{ margin: '0 0 32px', fontSize: 13, lineHeight: 1.85, color: TEXT_DIMMER, maxWidth: '58ch' }}>
                        &gt; Because the best way to stay sharp in the age of AI is to compete with it.
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
                        <a href="#how-it-works" className={`${jetbrainsMono.className} cd-btn-ghost`} style={{
                            border: `1px solid ${BORDER}`, color: TEXT_DIM, fontSize: 12, fontWeight: 700, letterSpacing: '.2em',
                            textTransform: 'uppercase', whiteSpace: 'nowrap', padding: '17px 26px', textDecoration: 'none'
                        }}>
                            See how it works
                        </a>
                    </div>
                    <div className={jetbrainsMono.className} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, letterSpacing: '.06em', color: TEXT_DIMMER }}>
                        <span style={{ width: 6, height: 6, background: BLUE, animation: 'cdBlink 1.6s steps(1,end) infinite' }} />
                        <span>Free to start · No card required · 3 duels/day on free tier</span>
                    </div>
                </div>

                <div className="cd-arena-grid" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, position: 'relative' }}>
                        <div style={{ border: `1px solid oklch(75% 0.15 220 / 0.35)`, background: 'oklch(7% 0.02 260)', position: 'relative', overflow: 'hidden' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', borderBottom: `1px solid ${BORDER_SOFT}`, background: 'oklch(11% 0.03 220)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <span style={{ width: 6, height: 6, background: BLUE, animation: 'cdBlink 1.2s steps(1,end) infinite' }} />
                                    <span className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.16em', textTransform: 'uppercase', color: BLUE }}>You</span>
                                    <span className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIMMER }}>solution.py</span>
                                </div>
                                <span className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase', color: TEXT_DIMMER }}>
                                    Score <span style={{ color: BLUE, fontWeight: 700 }}>{scoreYou || '—'}</span>
                                </span>
                            </div>
                            <pre className={jetbrainsMono.className} style={{ margin: 0, padding: '18px 20px', fontSize: 12.5, lineHeight: 1.85, color: 'oklch(88% 0.01 260)', height: 232, overflow: 'hidden', whiteSpace: 'pre-wrap' }}>
                                {youCodeShown}<span style={{ opacity: youCursorOpacity }}>▍</span>
                            </pre>
                        </div>

                        <div style={{ border: `1px solid oklch(75% 0.15 55 / 0.35)`, background: 'oklch(7% 0.02 260)', position: 'relative', overflow: 'hidden' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 18px', borderBottom: `1px solid ${BORDER_SOFT}`, background: 'oklch(11% 0.03 55)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <span style={{ width: 6, height: 6, background: ORANGE, animation: 'cdBlink 1.2s steps(1,end) infinite' }} />
                                    <span className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.16em', textTransform: 'uppercase', color: ORANGE }}>Claude</span>
                                    <span className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIMMER }}>solution.py</span>
                                </div>
                                <span className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase', color: TEXT_DIMMER }}>
                                    Score <span style={{ color: ORANGE, fontWeight: 700 }}>{scoreClaude || '—'}</span>
                                </span>
                            </div>
                            <pre className={jetbrainsMono.className} style={{ margin: 0, padding: '18px 20px', fontSize: 12.5, lineHeight: 1.85, color: 'oklch(88% 0.01 260)', height: 232, overflow: 'hidden', whiteSpace: 'pre-wrap' }}>
                                {claudeCodeShown}<span style={{ opacity: claudeCursorOpacity }}>▍</span>
                            </pre>
                        </div>

                        <div className={`${jetbrainsMono.className} cd-vs-badge`} style={{
                            position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)',
                            background: BG, border: `1px solid ${BORDER}`, width: 52, height: 52, display: 'grid', placeItems: 'center',
                            fontSize: 13, fontWeight: 700, letterSpacing: '.06em', color: BLUE,
                            clipPath: 'polygon(0 0,100% 0,100% 72%,72% 100%,0 100%)', animation: 'cdPulseVs 2.4s ease-in-out infinite', zIndex: 5
                        }}>
                            VS
                        </div>
                    </div>

                    {/* Always mounted (visibility toggled, not conditionally rendered) so this
                        reserves its layout space at all times — otherwise the arena's height
                        changes when it appears, which shifts the hero grid row (alignItems:
                        center) and makes the copy on the left visibly jump. */}
                    <div style={{
                        border: `1px solid ${winnerColor}`, background: `linear-gradient(180deg,${CARD},${PANEL})`,
                        padding: '16px 20px', textAlign: 'center', position: 'relative', overflow: 'hidden',
                        clipPath: 'polygon(0 0,100% 0,100% 84%,94% 100%,0 100%)',
                        visibility: showWinner ? 'visible' : 'hidden',
                        opacity: showWinner ? 1 : 0,
                        transition: 'opacity .3s ease',
                        animation: showWinner ? 'cdFloat 2s ease-in-out infinite' : 'none'
                    }}>
                        <div className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.22em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 10 }}>Duel complete</div>
                        <div className={pressStart2P.className} style={{ fontSize: 15, color: winnerColor }}>
                            {youWon ? 'You Win' : 'Claude Wins'}
                        </div>
                        <div className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIM, marginTop: 10 }}>
                            {scoreYou} <span style={{ color: TEXT_DIMMER }}>—</span> {scoreClaude}
                        </div>
                    </div>
                </div>
            </section>

            <section style={{ maxWidth: 1440, margin: '0 auto', padding: '26px 40px 56px' }}>
                <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: 22 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
                        <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER }}>Recording · full duel, start to finish</span>
                        <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.14em', textTransform: 'uppercase', color: BLUE }}>See it in action</span>
                    </div>
                    {/* Video is 1920x1080. object-fit: cover + object-position: bottom crops
                        VIDEO_TOP_CROP_PX off the recording chrome bar at the top. */}
                    <div style={{
                        position: 'relative', overflow: 'hidden', border: `1px solid ${BORDER_SOFT}`,
                        aspectRatio: `1920 / ${1080 - VIDEO_TOP_CROP_PX}`
                    }}>
                        <div style={{ position: 'absolute', top: 6, left: 6, width: 14, height: 14, borderTop: `2px solid ${BLUE}`, borderLeft: `2px solid ${BLUE}`, zIndex: 2, pointerEvents: 'none' }} />
                        <div style={{ position: 'absolute', bottom: 6, right: 6, width: 14, height: 14, borderBottom: `2px solid ${BLUE}`, borderRight: `2px solid ${BLUE}`, zIndex: 2, pointerEvents: 'none' }} />
                        <video controls preload="metadata" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center bottom', background: '#000' }}>
                            <source src="/CodeDuelDemo.mp4" type="video/mp4" />
                            Your browser doesn&apos;t support embedded video.
                        </video>
                    </div>
                    <p className={jetbrainsMono.className} style={{ textAlign: 'center', fontSize: 12, color: TEXT_DIMMER, marginTop: 14, marginBottom: 0 }}>
                        A real duel against Claude — same problem, same time, scored side by side on correctness, speed, and code quality.
                    </p>
                </div>
            </section>

            <section id="how-it-works" style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 56px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 20, marginBottom: 26 }}>
                    <div>
                        <div className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.24em', textTransform: 'uppercase', color: BLUE, marginBottom: 12 }}>[ SEQUENCE // 4 STAGES ]</div>
                        <h2 style={{ fontSize: 40, fontWeight: 700, margin: 0, textTransform: 'uppercase', lineHeight: 1 }}>Select your level<span style={{ color: BLUE }}>_</span></h2>
                    </div>
                    <span className={jetbrainsMono.className} style={{ fontSize: 12, color: TEXT_DIM }}>&gt; A duel runs ~30 minutes. Results are instant.</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(250px,1fr))', gap: 12 }}>
                    {LEVELS.map((s, i) => (
                        <div key={i} className="cd-card" style={{
                            border: `1px solid ${BORDER}`, background: PANEL, padding: 24, display: 'flex', flexDirection: 'column', gap: 14,
                            animation: 'cdBootIn .35s ease both', clipPath: 'polygon(0 0,100% 0,100% 90%,94% 100%,0 100%)'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span className={jetbrainsMono.className} style={{ fontSize: 12, letterSpacing: '.2em', color: BLUE }}>{s.lv}</span>
                                <span style={{ width: 26, height: 2, background: BORDER_SOFT }} />
                            </div>
                            <span style={{ fontSize: 20, fontWeight: 700, textTransform: 'uppercase', lineHeight: 1.15, color: 'oklch(93% 0.01 260)' }}>{s.title}</span>
                            <span className={jetbrainsMono.className} style={{ fontSize: 11.5, lineHeight: 1.8, color: TEXT_DIM }}>{s.desc}</span>
                        </div>
                    ))}
                </div>
            </section>

            <section id="features" style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 56px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 20, marginBottom: 26 }}>
                    <div>
                        <div className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.24em', textTransform: 'uppercase', color: BLUE, marginBottom: 12 }}>[ MODULE MANIFEST ]</div>
                        <h2 style={{ fontSize: 40, fontWeight: 700, margin: 0, textTransform: 'uppercase', lineHeight: 1 }}>Everything you need to stay sharp<span style={{ color: BLUE }}>_</span></h2>
                    </div>
                    <span className={jetbrainsMono.className} style={{ fontSize: 12, color: TEXT_DIM }}>&gt; Free to start. Upgrade for the full competitive loop.</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: 12 }}>
                    {FEATURES.map((f, i) => (
                        <div key={i} className="cd-card" style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: 22, display: 'flex', flexDirection: 'column', gap: 12, animation: 'cdBootIn .35s ease both' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIMMER }}>{f.code}</span>
                                <span className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.18em', textTransform: 'uppercase', padding: '3px 8px', background: f.pro ? ORANGE_BG : CARD, color: f.pro ? ORANGE : TEXT_DIM }}>
                                    {f.pro ? 'Pro' : 'Free'}
                                </span>
                            </div>
                            <span style={{ fontSize: 17, fontWeight: 700, textTransform: 'uppercase', lineHeight: 1.2, color: 'oklch(93% 0.01 260)' }}>{f.title}</span>
                            <span className={jetbrainsMono.className} style={{ fontSize: 11.5, lineHeight: 1.8, color: TEXT_DIM }}>{f.desc}</span>
                        </div>
                    ))}
                </div>
            </section>

            <section id="why-codeduel" style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 56px' }}>
                <div className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.24em', textTransform: 'uppercase', color: BLUE, marginBottom: 12 }}>[ COMPARATIVE ANALYSIS ]</div>
                <h2 style={{ fontSize: 40, fontWeight: 700, margin: '0 0 26px', textTransform: 'uppercase', lineHeight: 1 }}>Why CodeDuel<span style={{ color: BLUE }}>_</span></h2>
                <div className="cd-compare-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 12 }}>
                    <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '26px 28px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.2em', textTransform: 'uppercase', color: TEXT_DIMMER }}>Legacy drill platforms</span>
                        <span style={{ fontSize: 24, fontWeight: 700, textTransform: 'uppercase', color: TEXT_DIM }}>LeetCode: you vs. a timer</span>
                        <span className={jetbrainsMono.className} style={{ fontSize: 12, lineHeight: 1.85, color: TEXT_DIMMER }}>Built for interview prep. No AI opponent. Nothing to compare your solution against once the tests go green.</span>
                    </div>
                    <div style={{ border: `1px solid oklch(75% 0.15 220 / 0.4)`, background: `linear-gradient(150deg,${CARD},${BG})`, padding: '26px 28px', display: 'flex', flexDirection: 'column', gap: 12, clipPath: 'polygon(0 0,100% 0,100% 92%,96% 100%,0 100%)' }}>
                        <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.2em', textTransform: 'uppercase', color: BLUE }}>This platform</span>
                        <span style={{ fontSize: 24, fontWeight: 700, textTransform: 'uppercase', color: 'oklch(96% 0.01 260)' }}>CodeDuel: you vs. the machine</span>
                        <span className={jetbrainsMono.className} style={{ fontSize: 12, lineHeight: 1.85, color: TEXT_DIM }}>Built for staying sharp. Real competition, a scored diff of both solutions, and an explanation of the approach you missed.</span>
                    </div>
                </div>
                <div className={jetbrainsMono.className} style={{ marginTop: 12, borderLeft: `2px solid ${ORANGE}`, background: 'oklch(14% 0.03 55)', padding: '18px 20px', fontSize: 13, lineHeight: 1.85, color: 'oklch(78% 0.06 55)' }}>
                    &gt; The way to not be replaced by the machine is to be better than it. This gives you a number for that — and a way to close the gap.
                </div>
            </section>

            <section id="pricing" style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 56px' }}>
                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 20, marginBottom: 26 }}>
                    <div>
                        <div className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.24em', textTransform: 'uppercase', color: BLUE, marginBottom: 12 }}>[ ACCESS TIERS ]</div>
                        <h2 style={{ fontSize: 40, fontWeight: 700, margin: 0, textTransform: 'uppercase', lineHeight: 1 }}>Simple pricing<span style={{ color: BLUE }}>_</span></h2>
                    </div>
                    <div className={jetbrainsMono.className} style={{ display: 'flex', gap: 4, border: `1px solid ${BORDER}`, padding: 4, background: PANEL }}>
                        <button onClick={() => setBilling('month')} style={{
                            border: 'none', cursor: 'pointer', fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', padding: '9px 16px',
                            background: billing === 'month' ? BLUE_BG : 'transparent', color: billing === 'month' ? BLUE : TEXT_DIM
                        }}>
                            Monthly
                        </button>
                        <button onClick={() => setBilling('year')} style={{
                            border: 'none', cursor: 'pointer', fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', padding: '9px 16px', display: 'flex', alignItems: 'center', gap: 8,
                            background: billing === 'year' ? BLUE_BG : 'transparent', color: billing === 'year' ? BLUE : TEXT_DIM
                        }}>
                            Annual · save $13
                        </button>
                    </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 12 }}>
                    <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '28px 30px', display: 'flex', flexDirection: 'column', gap: 16, position: 'relative' }}>
                        <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.22em', textTransform: 'uppercase', color: TEXT_DIMMER }}>Tier 0 · free</span>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                            <span style={{ fontSize: 40, fontWeight: 700, lineHeight: 1, color: 'oklch(93% 0.01 260)' }}>$0</span>
                            <span className={jetbrainsMono.className} style={{ fontSize: 12, color: TEXT_DIMMER }}>forever</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                            {FREE_FEATURES.map((l, i) => (
                                <div key={i} className={jetbrainsMono.className} style={{ display: 'flex', gap: 10, fontSize: 12, lineHeight: 1.65, color: TEXT_DIM }}>
                                    <span style={{ color: TEXT_DIMMER }}>›</span><span>{l}</span>
                                </div>
                            ))}
                        </div>
                        <Link href="/register" className={`${jetbrainsMono.className} cd-pricing-cta`} style={{
                            marginTop: 6, textAlign: 'center', background: 'transparent', border: `1px solid ${BORDER}`, color: TEXT_DIM,
                            fontSize: 11, fontWeight: 700, letterSpacing: '.2em', textTransform: 'uppercase', padding: 15, textDecoration: 'none',
                            clipPath: 'polygon(0 0,100% 0,100% 72%,96% 100%,0 100%)'
                        }}>
                            Start free
                        </Link>
                    </div>

                    <div style={{ border: `1px solid ${BLUE}`, background: `linear-gradient(150deg,${CARD},${BG})`, padding: '28px 30px', display: 'flex', flexDirection: 'column', gap: 16, position: 'relative', overflow: 'hidden' }}>
                        <span className={jetbrainsMono.className} style={{ position: 'absolute', top: 0, right: 0, fontSize: 9, letterSpacing: '.2em', textTransform: 'uppercase', background: BLUE, color: 'oklch(9% 0.02 260)', padding: '5px 12px' }}>Most popular</span>
                        <span className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.22em', textTransform: 'uppercase', color: BLUE }}>Tier 1 · pro</span>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                            <span style={{ fontSize: 40, fontWeight: 700, lineHeight: 1, color: 'oklch(96% 0.01 260)' }}>{billing === 'year' ? '$59' : '$6'}</span>
                            <span className={jetbrainsMono.className} style={{ fontSize: 12, color: TEXT_DIMMER }}>{billing === 'year' ? '/ year' : '/ month · 7-day trial'}</span>
                        </div>
                        {billing === 'year' && (
                            <div className={jetbrainsMono.className} style={{ fontSize: 12, color: BLUE, marginTop: -10 }}>That&apos;s $4.92/mo — save $13/year vs. paying monthly</div>
                        )}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                            {PRO_FEATURES.map((l, i) => (
                                <div key={i} className={jetbrainsMono.className} style={{ display: 'flex', gap: 10, fontSize: 12, lineHeight: 1.65, color: TEXT_DIM }}>
                                    <span style={{ color: BLUE }}>›</span><span>{l}</span>
                                </div>
                            ))}
                        </div>
                        <Link href="/register" className={`${jetbrainsMono.className} cd-btn-primary`} style={{
                            marginTop: 6, textAlign: 'center', background: BLUE, border: `1px solid ${BLUE}`, color: 'oklch(9% 0.02 260)',
                            fontSize: 11, fontWeight: 700, letterSpacing: '.2em', textTransform: 'uppercase', padding: 15, textDecoration: 'none',
                            clipPath: 'polygon(0 0,100% 0,100% 72%,96% 100%,0 100%)'
                        }}>
                            Start 7-day trial
                        </Link>
                    </div>
                </div>
            </section>

            <section style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 64px' }}>
                <div style={{ border: '1px solid oklch(30% 0.06 55)', background: `linear-gradient(120deg,oklch(11% 0.03 55),${BG})`, padding: '52px 44px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 60, background: `linear-gradient(180deg,${ORANGE_BG},transparent)`, animation: 'cdScanSweep 9s linear infinite', pointerEvents: 'none' }} />
                    <span className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.24em', textTransform: 'uppercase', color: ORANGE }}>[ FINAL DIAGNOSTIC ]</span>
                    <h2 style={{ fontSize: 44, fontWeight: 700, margin: 0, textTransform: 'uppercase', lineHeight: 1 }}>Ready to find out?<span style={{ color: ORANGE }}>_</span></h2>
                    <p className={jetbrainsMono.className} style={{ margin: 0, maxWidth: '62ch', fontSize: 13, lineHeight: 1.85, color: 'oklch(78% 0.04 55)' }}>
                        &gt; Every developer using AI tools wonders whether their raw skill is slipping. CodeDuel gives you an honest reading — and a way to move it.
                    </p>
                    <Link href="/register" className={`${jetbrainsMono.className} cd-btn-orange`} style={{
                        background: ORANGE, color: 'oklch(9% 0.02 260)', fontSize: 12, fontWeight: 700, letterSpacing: '.22em',
                        textTransform: 'uppercase', padding: '18px 34px', textDecoration: 'none',
                        clipPath: 'polygon(0 0,100% 0,100% 70%,94% 100%,0 100%)'
                    }}>
                        Start dueling
                    </Link>
                    <span className={jetbrainsMono.className} style={{ fontSize: 11, color: TEXT_DIMMER }}>7-day trial · No card required · 3 free duels per day</span>
                </div>
            </section>

            <footer style={{ borderTop: `1px solid ${BORDER_SOFT}`, padding: '26px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, maxWidth: 1440, margin: '0 auto' }}>
                <span className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.14em', textTransform: 'uppercase', color: TEXT_DIMMER }}>© {new Date().getFullYear()} CodeDuel. All rights reserved.</span>
                <div className={jetbrainsMono.className} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 20, fontSize: 11, color: TEXT_DIMMER }}>
                    <a href="https://x.com/Duel_with_AI" target="_blank" rel="noopener noreferrer" aria-label="CodeDuel on X" className="cd-social" style={{ color: 'inherit', display: 'flex' }}><XIcon /></a>
                    <a href="https://www.instagram.com/code.duel/" target="_blank" rel="noopener noreferrer" aria-label="CodeDuel on Instagram" className="cd-social" style={{ color: 'inherit', display: 'flex' }}><InstagramIcon /></a>
                    <a href="https://www.tiktok.com/@duel_ai" target="_blank" rel="noopener noreferrer" aria-label="CodeDuel on TikTok" className="cd-social" style={{ color: 'inherit', display: 'flex' }}><TikTokIcon /></a>
                    <Link href="/contact" className="cd-social" style={{ color: 'inherit', textDecoration: 'none' }}>Contact</Link>
                    <Link href="/privacy" className="cd-social" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy</Link>
                    <Link href="/terms" className="cd-social" style={{ color: 'inherit', textDecoration: 'none' }}>Terms</Link>
                </div>
            </footer>
        </div>
    );
}
