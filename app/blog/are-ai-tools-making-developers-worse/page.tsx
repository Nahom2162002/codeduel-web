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
    title: 'Are AI Coding Tools Making Developers Worse at Coding? — CodeDuel Blog',
    description: 'GitHub Copilot and Claude are making developers faster. But are they making developers better? An honest look at what AI tools are doing to raw coding skills.',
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
                        <span>[ OPINION · JULY 2026 ]</span>
                    </div>
                    <h1 style={{ fontSize: 38, fontWeight: 700, letterSpacing: '-0.01em', lineHeight: 1.15, margin: '0 0 18px', textTransform: 'uppercase' }}>
                        Are AI Coding Tools Making Developers Worse at Coding?
                    </h1>
                    <p className={jetbrainsMono.className} style={{ color: TEXT_DIM, fontSize: 14, lineHeight: 1.85, margin: 0 }}>
                        GitHub Copilot and Claude are making developers faster. But are they making developers better?
                        An honest look at what AI tools might be doing to raw coding skills.
                    </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>

                    <p style={prose}>
                        I noticed something uncomfortable a few months ago. I was shipping faster than ever.
                        Copilot was autocompleting my functions. Claude was helping me debug in minutes what used to take hours.
                        By any productivity metric I was performing at my best.
                    </p>

                    <p style={prose}>
                        Then I sat down to do a LeetCode problem without any AI assistance. Something felt off.
                        The muscle memory was slower. The instinct to reach for the answer before working through
                        the problem had gotten stronger. I wasn't sure if I was imagining it or if something real
                        was happening to my raw coding ability.
                    </p>

                    <p style={prose}>
                        I started asking other developers if they felt the same thing. Most of them did.
                        Nobody had a good answer for what to do about it.
                    </p>

                    <h2 style={h2}>The Productivity Trap</h2>

                    <p style={prose}>
                        AI coding tools are genuinely remarkable. GitHub Copilot has tens of millions of users.
                        Claude Code launched in 2026 and became one of the most discussed developer tools of the year
                        almost immediately. Every major IDE now has AI integration. The productivity gains are real
                        and well documented.
                    </p>

                    <p style={prose}>
                        But productivity and skill are not the same thing. You can be more productive with a calculator
                        without becoming better at mental arithmetic. You can navigate more efficiently with GPS without
                        becoming better at reading maps. The tool does the work so your brain doesn't have to —
                        and over time your brain gets out of practice.
                    </p>

                    <p style={prose}>
                        The question is whether the same thing is happening with AI coding tools. Are developers
                        becoming more productive while their underlying skills quietly atrophy?
                    </p>

                    <h2 style={h2}>What the Research Suggests</h2>

                    <p style={prose}>
                        A 2023 study from Stanford found that GitHub Copilot users wrote code 55% faster than those
                        without it. That number gets cited constantly. What gets cited less often is the follow-up
                        question nobody studied rigorously: what happens to the skills of those developers over time?
                    </p>

                    <p style={prose}>
                        We have some indirect evidence from adjacent fields. Research on GPS navigation has found
                        that heavy GPS users show reduced spatial memory and reduced ability to navigate without assistance.
                        Research on calculator use in education found that students who relied heavily on calculators
                        performed worse on mental arithmetic assessments than those who practiced without them.
                    </p>

                    <p style={prose}>
                        None of this proves that AI coding tools are degrading developer skills. But it suggests
                        the mechanism is plausible — when a tool removes the need to exercise a cognitive skill,
                        that skill may weaken over time without deliberate practice to maintain it.
                    </p>

                    <h2 style={h2}>The Interview Problem</h2>

                    <p style={prose}>
                        The most concrete place where this tension surfaces is technical interviews.
                        Most technical interviews still require whiteboard coding or live coding without AI assistance.
                        A developer who has spent two years coding primarily with Copilot may find themselves
                        less prepared for that environment than they would have been before AI tools existed —
                        even if their day-to-day productivity has significantly improved.
                    </p>

                    <p style={prose}>
                        This creates a strange situation where the tools that make you better at your job
                        might make you worse at getting your next job. Developers who want to stay hireable
                        need to maintain raw coding skills that their daily workflow no longer requires them to exercise.
                    </p>

                    <h2 style={h2}>The Honest Answer</h2>

                    <p style={prose}>
                        The honest answer is that we don't know yet. AI coding tools at scale have only existed
                        for a few years. The longitudinal research needed to definitively answer whether they
                        degrade underlying developer skills doesn't exist yet.
                    </p>

                    <p style={prose}>
                        What we do know is that the anxiety is real and widespread. Developers who use AI tools
                        daily report feeling less confident in their raw coding ability even as their productivity
                        improves. That gap between feeling productive and feeling skilled is worth paying attention to.
                    </p>

                    <p style={prose}>
                        The solution isn't to stop using AI tools — that ship has sailed and the productivity
                        gains are too real to ignore. The solution is deliberate practice that maintains raw skills
                        independently of AI assistance. The same way musicians who use music software still practice
                        scales. The same way athletes who use data analytics still do fundamentals drills.
                    </p>

                    <h2 style={h2}>How to Stay Sharp</h2>

                    <p style={prose}>
                        A few approaches that developers are using to maintain raw skills in the age of AI:
                    </p>

                    <p style={prose}>
                        <strong style={{ color: 'var(--cd-text)' }}>Regular no-AI coding sessions.</strong> Set aside time
                        each week to write code without any AI assistance. Even 30 minutes of deliberate
                        no-AI practice maintains the muscle memory that daily AI-assisted work doesn't exercise.
                    </p>

                    <p style={prose}>
                        <strong style={{ color: 'var(--cd-text)' }}>Competitive coding practice.</strong> Platforms like
                        LeetCode, HackerRank, and Codeforces provide problems that require raw problem-solving
                        ability. Regular practice keeps the underlying skills sharp regardless of what tools
                        you use in your day job.
                    </p>

                    <p style={prose}>
                        <strong style={{ color: 'var(--cd-text)' }}>Competing against AI directly.</strong> This is the
                        approach we built CodeDuel around. If you want to know honestly how your raw coding skills
                        compare to the AI you use every day, compete against it directly. Same problem,
                        same time, scored on correctness, speed, and code quality. Your ELO rating gives you
                        an honest picture of where you stand and your dashboard shows you exactly which
                        categories need the most work.
                    </p>

                    <p style={prose}>
                        <strong style={{ color: 'var(--cd-text)' }}>Code review without AI.</strong> When reviewing
                        other developers' code, resist the urge to run it through an AI first.
                        Form your own opinion about correctness, performance, and style before using AI
                        as a second opinion. This keeps the analytical skills that AI tends to replace
                        most directly.
                    </p>

                    <h2 style={h2}>The Bottom Line</h2>

                    <p style={prose}>
                        AI coding tools are not going away and they shouldn't. The productivity gains are
                        real and valuable. But developers who want to stay sharp — for interviews, for
                        situations where AI isn't available, and for their own confidence — need to
                        deliberately maintain the raw skills that AI tools no longer require them to exercise daily.
                    </p>

                    <p style={prose}>
                        The best developers of the next decade will be those who can use AI tools fluently
                        AND code effectively without them. Maintaining that second capability requires intentional practice.
                    </p>

                    <div style={{
                        border: `1px solid oklch(75% 0.15 220 / 0.4)`, background: `linear-gradient(150deg,${CARD},${BG})`,
                        padding: 32, textAlign: 'center', marginTop: 10,
                        clipPath: 'polygon(0 0,100% 0,100% 92%,96% 100%,0 100%)'
                    }}>
                        <p style={{ fontSize: 24, margin: '0 0 12px' }}>⚔️</p>
                        <h3 className={chakraPetch.className} style={{ fontSize: 20, fontWeight: 700, margin: '0 0 8px', textTransform: 'uppercase', letterSpacing: '-0.01em' }}>
                            Find out where you stand
                        </h3>
                        <p className={jetbrainsMono.className} style={{ color: TEXT_DIM, fontSize: 13, lineHeight: 1.75, margin: '0 0 22px' }}>
                            CodeDuel puts you head-to-head against Claude AI on real coding problems.
                            Your ELO rating gives you an honest answer to the question this article asks.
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
