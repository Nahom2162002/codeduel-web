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
    title: 'Why CodeDuel Is Becoming a Rival, Not a Benchmark — CodeDuel Blog',
    description: 'We built CodeDuel to give developers an honest reading on their skills next to AI. That framing was making people feel worse, not better. Here\'s what we\'re changing, and why.',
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
            color: 'var(--cd-text)'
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
                        <span>[ ANNOUNCEMENT · DECEMBER 2026 ]</span>
                    </div>
                    <h1 style={{ fontSize: 38, fontWeight: 700, letterSpacing: '-0.01em', lineHeight: 1.15, margin: '0 0 18px', textTransform: 'uppercase' }}>
                        Why CodeDuel Is Becoming a Rival, Not a Benchmark
                    </h1>
                    <p className={jetbrainsMono.className} style={{ color: TEXT_DIM, fontSize: 14, lineHeight: 1.85, margin: 0 }}>
                        We built this to give you an honest reading on your skills next to AI. That framing was
                        making people feel worse, not better. Here's what we're changing, and why.
                    </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>

                    <p style={prose}>
                        If you've read the other two posts on this blog, you've already met the version of
                        CodeDuel I'm writing to change. I built this platform around a question that kept me
                        up at night: is AI quietly making me worse at the thing I do for a living? The duel
                        format, the ELO, the scoring — all of it was built to answer that question as honestly
                        as possible.
                    </p>

                    <p style={prose}>
                        It worked. It also made dueling feel like something you had to do, not something you
                        wanted to do.
                    </p>

                    <h2 style={h2}>What We Got Right</h2>

                    <p style={prose}>
                        The core mechanic was never the problem. Getting the same problem as AI, at the same
                        time, and finding out who finishes first with the better solution — that's genuinely
                        fun. It's the same reason pickup basketball is fun. Someone is trying to beat you,
                        in real time, and you get to find out if you're good enough to stop them.
                    </p>

                    <h2 style={h2}>What We Got Wrong</h2>

                    <p style={prose}>
                        The framing around that mechanic was the problem. "Stay sharp." "Find out honestly
                        where you stand." "Your ELO is a verdict on your raw skill." Every piece of copy on
                        this site was quietly telling you that a duel was a test, and that losing it meant
                        something was wrong with you — that AI really was coming for your job and now you
                        had the score to prove it.
                    </p>

                    <p style={prose}>
                        That's a terrible way to get someone to open their laptop and write code for fun.
                        Nobody plays a game they're afraid of losing more than they enjoy playing it. I heard
                        this from users directly — people skipping duels after a losing streak, not because
                        they were busy, but because they didn't want another data point confirming a fear
                        they already had. That's the opposite of what I wanted to build.
                    </p>

                    <h2 style={h2}>The Shift</h2>

                    <p style={prose}>
                        So we're changing what a duel means, without changing how a duel works. Same editor,
                        same ELO, same pace handicap, same scoring on correctness, speed, and code quality.
                        But AI isn't a standard you're measured against anymore — it's your rival. Something
                        you get to race because it's fun to race it, not something you're graded against
                        because the industry is scary right now.
                    </p>

                    <p style={prose}>
                        A rival you lose to once in a while is more fun than a benchmark you're always falling
                        short of. That's the whole shift.
                    </p>

                    <h2 style={h2}>What's Actually Changing, Starting Now</h2>

                    <p style={prose}>
                        This isn't just a tone change in a blog post — you'll see it across the site starting
                        today. The landing page no longer asks whether you can "out-code AI"; it asks if you
                        remember when coding was fun. In a duel, the panel across from your editor now says
                        "Rival" instead of "AI," and the status line reads "Your rival is coding..." instead
                        of a sterile progress indicator. On the results page, you'll see "Rival Won" instead
                        of "AI Won," and a rival's assessment instead of a verdict. Even the footer tagline
                        changed, from "stay sharp" to "race your rival."
                    </p>

                    <p style={prose}>
                        Small changes individually. Together they're meant to make every duel feel like a
                        match against an opponent you respect, not a diagnostic test you're hoping to pass.
                    </p>

                    <h2 style={h2}>What's Not Changing</h2>

                    <p style={prose}>
                        Everything underneath stays the same. ELO still moves the way it always has. The
                        pace handicap still trades a slower AI for a smaller rating swing. Scoring is still
                        50 points for correctness, 10 for speed, 40 for code quality. The free tier is still
                        free, Pro is still a one-time purchase. If you've been dueling with us, nothing about
                        how the app works is different tomorrow — only what it's asking of you.
                    </p>

                    <p style={prose}>
                        The two earlier posts on this blog are staying up as-is. They're an honest record of
                        where my head was when I built this, and I'd rather you see the shift than have me
                        quietly rewrite the past. This is where it's going instead.
                    </p>

                    <div style={{
                        border: `1px solid oklch(75% 0.15 220 / 0.4)`, background: `linear-gradient(150deg,${CARD},${BG})`,
                        padding: 32, textAlign: 'center', marginTop: 10,
                        clipPath: 'polygon(0 0,100% 0,100% 92%,96% 100%,0 100%)'
                    }}>
                        <p style={{ fontSize: 24, margin: '0 0 12px' }}>⚔️</p>
                        <h3 className={chakraPetch.className} style={{ fontSize: 20, fontWeight: 700, margin: '0 0 8px', textTransform: 'uppercase', letterSpacing: '-0.01em' }}>
                            Go meet your rival
                        </h3>
                        <p className={jetbrainsMono.className} style={{ color: TEXT_DIM, fontSize: 13, lineHeight: 1.75, margin: '0 0 22px' }}>
                            Same duel, same ELO, same scoring. Just a lot less like a test you're afraid to fail.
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
