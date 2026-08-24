'use client';
import { Suspense } from 'react';
import { JetBrains_Mono, Chakra_Petch } from 'next/font/google';
import { BackLink, FooterLegalLinks } from '../components/LegalPageLinks';
import { ThemeToggle } from '../components/ThemeProvider';

const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });
const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });

const BLUE = 'oklch(75% 0.15 220)';
const ORANGE = 'oklch(75% 0.15 55)';

const BG = 'var(--cd-bg)';
const PANEL = 'var(--cd-panel)';
const BORDER = 'var(--cd-border)';
const BORDER_SOFT = 'var(--cd-border-soft)';
const TEXT_DIM = 'var(--cd-text-dim)';
const TEXT_DIMMER = 'var(--cd-text-dimmer)';

const P: React.CSSProperties = { fontSize: 15, lineHeight: 1.8, color: TEXT_DIM, margin: 0 };
const P_MB: React.CSSProperties = { ...P, marginBottom: 12 };
const UL: React.CSSProperties = { fontSize: 15, lineHeight: 1.85, color: TEXT_DIM, margin: '0 0 12px', paddingLeft: 22 };
const UL_LAST: React.CSSProperties = { ...UL, margin: 0 };

function DuelIcon({ size = 22 }: { size?: number }) {
    return (
        <svg width={size} height={size * (24 / 32)} viewBox="0 0 32 24" fill="none">
            <path d="M4 4L14 12L4 20" stroke={BLUE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M28 4L18 12L28 20" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

const SECTIONS = [
    { n: '01', id: 'who', title: 'Who We Are' },
    { n: '02', id: 'data', title: 'What Data We Collect' },
    { n: '03', id: 'use', title: 'How We Use Your Data' },
    { n: '04', id: 'code', title: 'How Your Code Is Used' },
    { n: '05', id: 'storage', title: 'Data Storage' },
    { n: '06', id: 'third-party', title: 'Third Party Services' },
    { n: '07', id: 'retention', title: 'Data Retention' },
    { n: '08', id: 'rights', title: 'Your Rights' },
    { n: '09', id: 'children', title: "Children's Privacy" },
    { n: '10', id: 'changes', title: 'Changes to This Policy' },
    { n: '11', id: 'contact', title: 'Contact' }
];

function Section({ n, id, title, children }: { n: string; id: string; title: string; children: React.ReactNode }) {
    return (
        <div id={id} style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '26px 28px', scrollMarginTop: 20 }}>
            <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: BLUE, marginBottom: 12 }}>{n} · {title}</div>
            {children}
        </div>
    );
}

export default function PrivacyPolicy() {
    const cdStyles = `
        .cd-toc-link { transition: color .15s, border-color .15s, background .15s; }
        .cd-toc-link:hover { color: ${BLUE} !important; border-color: ${BLUE} !important; background: ${PANEL} !important; }
        a.cd-inline-link { color: ${BLUE}; }
        a.cd-inline-link:hover { color: oklch(82% 0.15 220); }
        @media (max-width: 900px) {
            .cd-legal-grid { grid-template-columns: 1fr !important; }
            .cd-toc { position: static !important; }
        }
        @media (max-width: 768px) {
            .cd-legal-page nav, .cd-legal-page section, .cd-legal-page footer { padding-left: 20px !important; padding-right: 20px !important; }
            .cd-legal-page h1 { font-size: 36px !important; }
        }
    `;

    return (
        <div className={`${chakraPetch.className} cd-legal-page`} style={{
            minHeight: '100vh', background: BG,
            backgroundImage: `linear-gradient(${BORDER_SOFT} 1px,transparent 1px),linear-gradient(90deg,${BORDER_SOFT} 1px,transparent 1px)`,
            backgroundSize: '56px 56px', color: 'var(--cd-text)'
        }}>
            <style>{cdStyles}</style>

            <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 40px', maxWidth: 1440, margin: '0 auto', borderBottom: `1px solid ${BORDER_SOFT}` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: 18, letterSpacing: '-0.02em' }}>
                    <DuelIcon /><span>CodeDuel</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <ThemeToggle jetbrainsMono={jetbrainsMono.className} textDim={TEXT_DIM} border={BORDER} blue={BLUE} />
                    <Suspense fallback={<span className={jetbrainsMono.className} style={{ color: TEXT_DIM, fontSize: 12 }}>← Back to CodeDuel</span>}>
                        <BackLink className={jetbrainsMono.className} style={{ color: TEXT_DIM, textDecoration: 'none', fontSize: 12, letterSpacing: '.06em', textTransform: 'uppercase' }} />
                    </Suspense>
                </div>
            </nav>

            <section style={{ maxWidth: 1440, margin: '0 auto', padding: '44px 40px 30px' }}>
                <div className={jetbrainsMono.className} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, fontSize: 11, letterSpacing: '.26em', textTransform: 'uppercase', color: BLUE }}>
                    <span style={{ width: 20, height: 1, background: BLUE }} />
                    <span>[ LEGAL // DATA HANDLING ]</span>
                </div>
                <h1 style={{ fontSize: 52, fontWeight: 700, margin: '0 0 10px', lineHeight: 1, textTransform: 'uppercase' }}>
                    Privacy Policy<span style={{ color: BLUE }}>_</span>
                </h1>
                <div className={jetbrainsMono.className} style={{ fontSize: 12, color: TEXT_DIMMER }}>Last updated: August 6, 2026</div>
            </section>

            <section className="cd-legal-grid" style={{ maxWidth: 1440, margin: '0 auto', padding: '0 40px 24px', display: 'grid', gridTemplateColumns: '260px minmax(0,1fr)', gap: 14, alignItems: 'start' }}>
                <div className="cd-toc" style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: 20, position: 'sticky', top: 20 }}>
                    <div className={jetbrainsMono.className} style={{ fontSize: 9, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 14 }}>Index</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {SECTIONS.map(s => (
                            <a key={s.id} href={`#${s.id}`} className={`${jetbrainsMono.className} cd-toc-link`} style={{ fontSize: 10.5, letterSpacing: '.06em', color: TEXT_DIM, padding: '8px 10px', borderLeft: `2px solid ${BORDER_SOFT}`, textDecoration: 'none' }}>
                                {s.n} · {s.title}
                            </a>
                        ))}
                    </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <Section n="01" id="who" title="Who We Are">
                        <p style={P}>CodeDuel is a web-based platform operated by Nahom Ashagrea that allows developers to practice coding by competing against Claude AI. You can contact us at <a href="mailto:support@duelai.dev" className="cd-inline-link">support@duelai.dev</a>.</p>
                    </Section>

                    <Section n="02" id="data" title="What Data We Collect">
                        <p style={P_MB}>We collect the following information when you use CodeDuel:</p>
                        <ul style={UL_LAST}>
                            <li>Account information: your username and email address when you create an account</li>
                            <li>Coding submissions: the code you write and submit during duels, guided practice, drills, and sandbox sessions</li>
                            <li>Code Review submissions: the code, problem titles, and descriptions you submit for AI review, which may include code originally written outside of CodeDuel</li>
                            <li>Duel results: scores, times, languages used, and problem history</li>
                            <li>Performance data: ELO rating, win/loss record, streak, and category statistics</li>
                            <li>Subscription data: your plan status (free or pro) and Stripe customer ID for billing</li>
                            <li>Technical data: standard server logs including IP address and browser type</li>
                        </ul>
                    </Section>

                    <Section n="03" id="use" title="How We Use Your Data">
                        <p style={P_MB}>We use your data to:</p>
                        <ul style={UL}>
                            <li>Provide and operate the CodeDuel platform</li>
                            <li>Calculate your ELO rating and track your performance over time</li>
                            <li>Show you your dashboard statistics and weak spot analysis</li>
                            <li>Process payments via Stripe</li>
                            <li>Send password reset emails when requested</li>
                            <li>Improve the platform based on usage patterns</li>
                        </ul>
                        <p style={P}>We do not sell your data to third parties. We do not use your data for advertising.</p>
                    </Section>

                    <Section n="04" id="code" title="How Your Code Is Used">
                        <p style={P_MB}>When you submit a solution in a Duel, Guided Practice session, Daily Drill, or Sandbox run, your code is sent to Judge0 (a sandboxed code execution service) to run against test cases, and is also sent to Anthropic's Claude API for quality evaluation, comparison, or hints.</p>
                        <p style={P_MB}>In Code Review mode, your submitted code is sent only to Anthropic's Claude API for feedback — it is not executed. Code Review is designed for code you've already written elsewhere (LeetCode, an interview, your job), so submissions there may not have originated on CodeDuel.</p>
                        <p style={P}>We store your submitted code in our database as part of your activity history. We do not use your code submissions to train AI models.</p>
                    </Section>

                    <Section n="05" id="storage" title="Data Storage">
                        <p style={P}>Your data is stored securely in MongoDB Atlas hosted in the United States. Passwords are hashed using bcrypt and are never stored in plain text. Payment information is handled entirely by Stripe and never stored on our servers.</p>
                    </Section>

                    <Section n="06" id="third-party" title="Third Party Services">
                        <p style={P_MB}>We use the following third party services:</p>
                        <ul style={UL}>
                            <li>Stripe — payment processing (stripe.com/privacy)</li>
                            <li>MongoDB Atlas — database hosting (mongodb.com/legal/privacy-policy)</li>
                            <li>Vercel — hosting and infrastructure (vercel.com/legal/privacy-policy)</li>
                            <li>Anthropic — Claude AI for solution generation and evaluation (anthropic.com/privacy)</li>
                            <li>Judge0 — sandboxed code execution (judge0.com)</li>
                            <li>Google / Gmail — transactional email (policies.google.com/privacy)</li>
                        </ul>
                        <p style={P}>Each of these services has their own privacy policy governing how they handle data.</p>
                    </Section>

                    <Section n="07" id="retention" title="Data Retention">
                        <p style={P}>We retain your account and duel history for as long as your account is active. If you delete your account, your personal data will be removed within 30 days. Anonymized aggregate statistics may be retained indefinitely.</p>
                    </Section>

                    <Section n="08" id="rights" title="Your Rights">
                        <p style={P_MB}>You have the right to:</p>
                        <ul style={UL}>
                            <li>Access the personal data we hold about you</li>
                            <li>Request correction of inaccurate data</li>
                            <li>Request deletion of your account and associated data</li>
                            <li>Export your duel history</li>
                        </ul>
                        <p style={P}>To exercise any of these rights, contact us at <a href="mailto:support@duelai.dev" className="cd-inline-link">support@duelai.dev</a>.</p>
                    </Section>

                    <Section n="09" id="children" title="Children's Privacy">
                        <p style={P}>CodeDuel is not directed at children under 13. We do not knowingly collect personal information from children under 13. If you believe we have inadvertently collected such information, please contact us and we will delete it promptly.</p>
                    </Section>

                    <Section n="10" id="changes" title="Changes to This Policy">
                        <p style={P}>We may update this privacy policy from time to time. We will notify users of significant changes via email. Continued use of CodeDuel after changes constitutes acceptance of the updated policy.</p>
                    </Section>

                    <Section n="11" id="contact" title="Contact">
                        <p style={P}>If you have any questions about this privacy policy, contact us at <a href="mailto:support@duelai.dev" className="cd-inline-link">support@duelai.dev</a>.</p>
                    </Section>
                </div>
            </section>

            <footer style={{ borderTop: `1px solid ${BORDER_SOFT}`, padding: '26px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, maxWidth: 1440, margin: '0 auto', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14 }}>
                    <DuelIcon size={18} /><span>CodeDuel</span>
                </div>
                <span className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase', color: TEXT_DIMMER }}>© {new Date().getFullYear()} CodeDuel. All rights reserved.</span>
                <Suspense fallback={<div className={jetbrainsMono.className} style={{ display: 'flex', gap: 20, fontSize: 11 }} />}>
                    <FooterLegalLinks
                        style={{ display: 'flex', gap: 20 }}
                        linkStyle={{ color: TEXT_DIMMER, textDecoration: 'none', fontFamily: jetbrainsMono.style.fontFamily, fontSize: 11, letterSpacing: '.06em', textTransform: 'uppercase' }}
                    />
                </Suspense>
            </footer>
        </div>
    );
}
