import type { Metadata } from 'next';
import Link from 'next/link';
import { Chakra_Petch, JetBrains_Mono } from 'next/font/google';
import { ThemeToggle } from '../../components/ThemeProvider';

const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });

const BLUE = 'oklch(75% 0.15 220)';
const ORANGE = 'oklch(75% 0.15 55)';
const BG = 'var(--cd-bg)';
const PANEL = 'var(--cd-panel)';
const CARD = 'var(--cd-card)';
const BORDER = 'var(--cd-border)';
const BORDER_SOFT = 'var(--cd-border-soft)';
const TEXT_DIM = 'var(--cd-text-dim)';
const TEXT_DIMMER = 'var(--cd-text-dimmer)';

export const metadata: Metadata = {
    title: 'LeetCode Added an AI Assistant. We Built an AI Opponent. Here\'s Why That Matters. — CodeDuel Blog',
    description: 'LeetCode\'s Ask Leet helps you solve coding problems. CodeDuel makes you compete against AI instead. The difference is more important than it sounds.',
};

function DuelIcon({ size = 28 }: { size?: number }) {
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

const cdStyles = `
    @keyframes cdBlink { 0%, 100% { opacity: 1; } 50% { opacity: .25; } }
    .cd-nav-link { transition: color .15s; }
    .cd-nav-link:hover { color: var(--cd-text) !important; }
    .cd-btn-primary { transition: background .15s; }
    .cd-btn-primary:hover { background: oklch(82% 0.15 220) !important; }
    .cd-back-link { transition: color .15s; }
    .cd-back-link:hover { color: var(--cd-text) !important; }
    .cd-social:hover { color: var(--cd-text) !important; }
    @media (max-width: 768px) {
        .cd-page nav { padding: 12px 20px !important; }
        .cd-page .cd-nav-links { display: none !important; }
        .cd-page main, .cd-page footer { padding-left: 20px !important; padding-right: 20px !important; }
        .cd-page h1 { font-size: 30px !important; }
    }
`;

export default function BlogPost() {
    return (
        <div className={`${chakraPetch.className} cd-page`} style={{
            minHeight: '100vh', background: BG,
            backgroundImage: `linear-gradient(${BORDER_SOFT} 1px,transparent 1px),linear-gradient(90deg,${BORDER_SOFT} 1px,transparent 1px)`,
            backgroundSize: '56px 56px', color: 'var(--cd-text)'
        }}>
            <style>{cdStyles}</style>

            <nav style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px 20px',
                padding: '14px 40px', borderBottom: `1px solid ${BORDER_SOFT}`, position: 'sticky', top: 0,
                background: 'var(--cd-overlay)', backdropFilter: 'blur(10px)', zIndex: 50
            }}>
                <Link href="/" style={{
                    display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: 20,
                    letterSpacing: '-0.02em', textDecoration: 'none', color: 'var(--cd-text)'
                }}>
                    <DuelIcon />
                    <span className={chakraPetch.className}>CodeDuel</span>
                </Link>
                <div className={`${jetbrainsMono.className} cd-nav-links`} style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px 22px', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: TEXT_DIM }}>
                    <Link href="/#how-it-works" className="cd-nav-link" style={{ color: 'inherit', textDecoration: 'none' }}>How it works</Link>
                    <Link href="/#features" className="cd-nav-link" style={{ color: 'inherit', textDecoration: 'none' }}>Features</Link>
                    <Link href="/#pricing" className="cd-nav-link" style={{ color: 'inherit', textDecoration: 'none' }}>Pricing</Link>
                    <Link href="/blog" className="cd-nav-link" style={{ color: 'var(--cd-text)', textDecoration: 'none', borderBottom: `2px solid ${BLUE}`, paddingBottom: 4 }}>Blog</Link>
                    <Link href="/contact" className="cd-nav-link" style={{ color: 'inherit', textDecoration: 'none' }}>Contact</Link>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <ThemeToggle jetbrainsMono={jetbrainsMono.className} textDim={TEXT_DIM} border={BORDER} blue={BLUE} />
                    <Link href="/register" className={`${jetbrainsMono.className} cd-btn-primary`} style={{
                        background: BLUE, color: 'var(--cd-bg)', fontSize: 11, fontWeight: 700, letterSpacing: '.16em',
                        textTransform: 'uppercase', whiteSpace: 'nowrap', padding: '11px 20px', textDecoration: 'none',
                        clipPath: 'polygon(0 0,100% 0,100% 68%,92% 100%,0 100%)'
                    }}>
                        Start dueling
                    </Link>
                </div>
            </nav>

            <main style={{ maxWidth: 720, margin: '0 auto', padding: '48px 40px 90px' }}>
                <Link href="/blog" className={`${jetbrainsMono.className} cd-back-link`} style={{ color: BLUE, fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase', textDecoration: 'none' }}>
                    ← Back to Blog
                </Link>

                <div style={{ margin: '30px 0 40px' }}>
                    <div className={jetbrainsMono.className} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20, fontSize: 11, letterSpacing: '.24em', textTransform: 'uppercase', color: BLUE }}>
                        <span style={{ width: 20, height: 1, background: BLUE }} />
                        <span>[ OPINION · AUGUST 2026 ]</span>
                    </div>
                    <h1 style={{ fontSize: 38, fontWeight: 700, letterSpacing: '-0.01em', lineHeight: 1.15, margin: '0 0 18px', textTransform: 'uppercase' }}>
                        LeetCode Added an AI Assistant. We Built an AI Opponent. Here's Why That Matters.
                    </h1>
                    <p className={jetbrainsMono.className} style={{ color: TEXT_DIM, fontSize: 14, lineHeight: 1.85, margin: 0 }}>
                        Ask Leet helps you solve coding problems. CodeDuel makes you compete against AI instead.
                        The difference is more important than it sounds.
                    </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>

                    <p style={prose}>
                        LeetCode just launched Ask Leet — an AI assistant deeply integrated into their platform
                        that helps you brainstorm solutions, optimize code, generate test cases, and debug errors.
                        It supports GPT-5.2, Gemini, Claude, and other models. It's genuinely impressive and
                        LeetCode's largest product update in years.
                    </p>

                    <p style={prose}>
                        I think it's moving in the wrong direction.
                    </p>

                    <p style={prose}>
                        Not because AI assistance is bad. It isn't. But because the problem most developers
                        actually need to solve right now isn't "how do I get help solving coding problems faster."
                        It's "how do I make sure my raw problem-solving ability isn't quietly disappearing
                        while I use AI tools every day."
                    </p>

                    <p style={prose}>
                        Those are opposite problems. And they require opposite solutions.
                    </p>

                    <h2 style={h2}>What Ask Leet Does</h2>

                    <p style={prose}>
                        Ask Leet is an AI that sits alongside you while you practice on LeetCode. Stuck on
                        a problem? Ask Leet for a hint. Not sure why your solution is slow? Ask Leet to
                        analyze it. Want to understand a different approach? Ask Leet to explain it.
                    </p>

                    <p style={prose}>
                        It's essentially GitHub Copilot for LeetCode. The AI reduces friction, fills in gaps,
                        and helps you get unstuck faster. For someone learning to code for the first time
                        that's genuinely valuable. For someone preparing for interviews with AI assistance
                        that might be acceptable depending on whether their target companies allow AI in interviews.
                    </p>

                    <p style={prose}>
                        But for working developers who want to know honestly where their skills stand —
                        Ask Leet doesn't answer that question. It makes the question harder to answer
                        because every session has AI assistance baked in.
                    </p>

                    <h2 style={h2}>The Problem With AI Assistance During Practice</h2>

                    <p style={prose}>
                        There's an important distinction between AI that helps you learn and AI that
                        does the thinking for you.
                    </p>

                    <p style={prose}>
                        A tutor who gives you a hint when you're completely stuck is different from
                        one who just hands you the answer. The first develops your ability to solve
                        problems — the second develops your ability to recognize correct solutions
                        when you see them. Both have value but they produce different skills.
                    </p>

                    <p style={prose}>
                        CodeDuel actually offers both modes. In a competitive duel there's no AI
                        assistance — just you and Claude racing to solve the same problem. But in
                        practice modes like Step by Step, Claude acts as a tutor — giving you hints
                        one at a time without revealing the full solution, helping you develop the
                        approach yourself rather than copying it.
                    </p>

                    <p style={prose}>
                        The difference between CodeDuel's practice modes and Ask Leet isn't that
                        one uses AI and the other doesn't. It's that CodeDuel's AI assistance is
                        structured around developing your independent problem-solving ability —
                        hints that guide you toward the answer rather than tools that generate the
                        answer for you. And when you're ready to test what you've built you switch
                        to duel mode and find out honestly where you stand.
                    </p>

                    <p style={prose}>
                        Ask Leet sits at the other end of that spectrum. It's a full AI assistant
                        integrated directly into your practice session — capable of generating
                        solutions, optimizing your code, and explaining approaches on demand.
                        For learning new concepts that's genuinely useful. But for measuring
                        whether your unassisted skills are where you want them to be it makes
                        the answer harder to find, not easier.
                    </p>

                    <h2 style={h2}>What We Built Instead</h2>

                    <p style={prose}>
                        CodeDuel starts from a different premise. Instead of asking "how can AI help you
                        solve problems faster?" we asked "what happens when AI is your opponent instead
                        of your assistant?"
                    </p>

                    <p style={prose}>
                        Here's how a duel works. You and Claude receive the same coding problem simultaneously.
                        Both start working. You write your solution in a Monaco editor — the same editor
                        that powers VS Code — while Claude generates its solution via the Anthropic API
                        in real time. Both solutions run against the same hidden test cases in a sandboxed
                        execution environment. You're scored on three dimensions: correctness, code quality,
                        and speed. Claude explains its approach and gives you specific feedback on where
                        your solution differed.
                    </p>

                    <p style={prose}>
                        No AI assistance during the duel. Just you, the problem, and an extremely capable
                        opponent waiting to see what you come up with.
                    </p>

                    <p style={prose}>
                        Your ELO rating adjusts after every duel — up when you win, down when you lose,
                        with harder problems carrying more ELO stakes. After twenty duels you have an
                        honest number that tells you where your raw coding skills actually stand relative
                        to AI. Not where they stand with AI help. Where they stand on their own.
                    </p>

                    <h2 style={h2}>Why the Distinction Matters</h2>

                    <p style={prose}>
                        I'm not arguing that AI assistance is bad or that Ask Leet is a bad product.
                        It serves a real use case and LeetCode's team built it well.
                    </p>

                    <p style={prose}>
                        I'm arguing that there are two distinct developer needs right now and they require
                        different tools:
                    </p>

                    <p style={prose}>
                        The first need is learning to code faster and more productively with AI tools.
                        Ask Leet serves this. GitHub Copilot serves this. Claude Code serves this.
                        The entire industry is building for this need and doing it well.
                    </p>

                    <p style={prose}>
                        The second need is maintaining and measuring raw coding ability independently
                        of AI assistance. Almost nobody is building for this. CodeDuel is one of the
                        very few products that takes this need seriously.
                    </p>

                    <p style={prose}>
                        Why does the second need matter? Because technical interviews still largely
                        test unassisted problem-solving ability. Because there are situations where AI
                        tools aren't available — network outages, company restrictions, security
                        environments. Because the developers who understand what they're doing
                        at a fundamental level are better at directing AI tools than those who don't.
                        And because raw problem-solving ability is a skill that atrophies without practice,
                        regardless of how productive you are with AI assistance.
                    </p>

                    <h2 style={h2}>Two Tools for Two Different Goals</h2>

                    <p style={prose}>
                        The honest answer is that Ask Leet and CodeDuel aren't really competing.
                        They serve different goals and different moments in a developer's journey.
                    </p>

                    <p style={prose}>
                        Use Ask Leet when you're learning something new and want AI to help you
                        understand it. Use CodeDuel when you want to know honestly where your
                        unassisted skills stand and push yourself to improve them.
                    </p>

                    <p style={prose}>
                        Both are valuable. But in a world where every tool is adding AI assistance,
                        the tools that measure and develop what you can do without AI are
                        becoming more important, not less.
                    </p>

                    <p style={prose}>
                        The best developers of the next decade will be fluent with AI tools AND
                        capable without them. The first skill is being served by a wave of excellent
                        products. The second skill needs more attention.
                    </p>

                    <p style={prose}>
                        That's what CodeDuel is for.
                    </p>

                    <div style={{
                        border: `1px solid oklch(75% 0.15 220 / 0.4)`, background: `linear-gradient(150deg,${CARD},${BG})`,
                        padding: 32, textAlign: 'center', marginTop: 10,
                        clipPath: 'polygon(0 0,100% 0,100% 92%,96% 100%,0 100%)'
                    }}>
                        <p style={{ fontSize: 24, margin: '0 0 12px' }}>⚔️</p>
                        <h3 className={chakraPetch.className} style={{ fontSize: 20, fontWeight: 700, margin: '0 0 8px', textTransform: 'uppercase', letterSpacing: '-0.01em' }}>
                            Find out where your unassisted skills stand
                        </h3>
                        <p className={jetbrainsMono.className} style={{ color: TEXT_DIM, fontSize: 13, lineHeight: 1.75, margin: '0 0 22px' }}>
                            CodeDuel puts you head-to-head against Claude AI on real coding problems.
                            No hints. No assistance. Just your ELO rating at the end.
                        </p>
                        <Link
                            href="/register"
                            className={`${jetbrainsMono.className} cd-btn-primary`}
                            style={{
                                display: 'inline-block', background: BLUE, color: 'var(--cd-bg)',
                                fontSize: 12, fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase',
                                padding: '15px 28px', textDecoration: 'none',
                                clipPath: 'polygon(0 0,100% 0,100% 70%,94% 100%,0 100%)'
                            }}
                        >
                            Start for free — 3 duels per day
                        </Link>
                    </div>

                    <div style={{
                        borderTop: `1px solid ${BORDER_SOFT}`, paddingTop: 26,
                        display: 'flex', alignItems: 'center', gap: 16
                    }}>
                        <div style={{
                            width: 48, height: 48, background: BLUE,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontWeight: 700, color: 'var(--cd-bg)', fontSize: 16, flexShrink: 0,
                            clipPath: 'polygon(0 0,100% 0,100% 78%,78% 100%,0 100%)'
                        }}>
                            NA
                        </div>
                        <div>
                            <p style={{ color: 'var(--cd-text)', fontWeight: 700, fontSize: 14, margin: '0 0 2px' }}>
                                Nahom Ashagrea
                            </p>
                            <p className={jetbrainsMono.className} style={{ color: TEXT_DIMMER, fontSize: 12, margin: 0 }}>
                                Founder of CodeDuel · Full Stack Developer · B.S. Computational AI, RIT
                            </p>
                        </div>
                    </div>
                </div>
            </main>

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

const prose: React.CSSProperties = {
    color: 'var(--cd-text-soft)',
    fontSize: 16.5,
    lineHeight: 1.8,
    margin: 0
};

const h2: React.CSSProperties = {
    fontSize: 22,
    fontWeight: 700,
    margin: '10px 0 0',
    color: BLUE,
    textTransform: 'uppercase',
    letterSpacing: '-0.01em'
};
