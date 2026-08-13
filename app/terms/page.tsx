'use client';
import { Suspense } from 'react';
import { JetBrains_Mono, Chakra_Petch } from 'next/font/google';
import { BackLink, FooterLegalLinks } from '../components/LegalPageLinks';

const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });
const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });

const BLUE = 'oklch(75% 0.15 220)';
const ORANGE = 'oklch(75% 0.15 55)';

const BG = 'oklch(9% 0.02 260)';
const PANEL = 'oklch(13.5% 0.02 260)';
const BORDER = 'oklch(26% 0.02 260)';
const BORDER_SOFT = 'oklch(20% 0.02 260)';
const TEXT_DIM = 'oklch(72% 0.02 260)';
const TEXT_DIMMER = 'oklch(45% 0.02 260)';

const P: React.CSSProperties = { fontSize: 15, lineHeight: 1.8, color: TEXT_DIM, margin: 0 };
const P_MB: React.CSSProperties = { ...P, marginBottom: 12 };
const UL: React.CSSProperties = { fontSize: 15, lineHeight: 1.85, color: TEXT_DIM, margin: '0 0 12px', paddingLeft: 22 };

function DuelIcon({ size = 22 }: { size?: number }) {
    return (
        <svg width={size} height={size * (24 / 32)} viewBox="0 0 32 24" fill="none">
            <path d="M4 4L14 12L4 20" stroke={BLUE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M28 4L18 12L28 20" stroke={ORANGE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

const SECTIONS = [
    { n: '01', id: 'acceptance', title: 'Acceptance of Terms' },
    { n: '02', id: 'service', title: 'Description of Service' },
    { n: '03', id: 'account', title: 'Account Registration' },
    { n: '04', id: 'plans', title: 'Free and Pro Plans' },
    { n: '05', id: 'billing', title: 'Payments and Billing' },
    { n: '06', id: 'submissions', title: 'Code Submissions' },
    { n: '07', id: 'use', title: 'Acceptable Use' },
    { n: '08', id: 'ai', title: 'AI-Generated Content' },
    { n: '09', id: 'warranties', title: 'Disclaimer of Warranties' },
    { n: '10', id: 'liability', title: 'Limitation of Liability' },
    { n: '11', id: 'ip', title: 'Intellectual Property' },
    { n: '12', id: 'termination', title: 'Termination' },
    { n: '13', id: 'changes', title: 'Changes to Terms' },
    { n: '14', id: 'law', title: 'Governing Law' },
    { n: '15', id: 'contact', title: 'Contact' }
];

function Section({ n, id, title, children }: { n: string; id: string; title: string; children: React.ReactNode }) {
    return (
        <div id={id} style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: '26px 28px', scrollMarginTop: 20 }}>
            <div className={jetbrainsMono.className} style={{ fontSize: 10, letterSpacing: '.24em', textTransform: 'uppercase', color: ORANGE, marginBottom: 12 }}>{n} · {title}</div>
            {children}
        </div>
    );
}

export default function TermsOfService() {
    const cdStyles = `
        .cd-toc-link { transition: color .15s, border-color .15s, background .15s; }
        .cd-toc-link:hover { color: ${ORANGE} !important; border-color: ${ORANGE} !important; background: ${PANEL} !important; }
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
            backgroundSize: '56px 56px', color: 'oklch(96% 0.01 260)'
        }}>
            <style>{cdStyles}</style>

            <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 40px', maxWidth: 1440, margin: '0 auto', borderBottom: `1px solid ${BORDER_SOFT}` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: 18, letterSpacing: '-0.02em' }}>
                    <DuelIcon /><span>CodeDuel</span>
                </div>
                <Suspense fallback={<span className={jetbrainsMono.className} style={{ color: TEXT_DIM, fontSize: 12 }}>← Back to CodeDuel</span>}>
                    <BackLink className={jetbrainsMono.className} style={{ color: TEXT_DIM, textDecoration: 'none', fontSize: 12, letterSpacing: '.06em', textTransform: 'uppercase' }} />
                </Suspense>
            </nav>

            <section style={{ maxWidth: 1440, margin: '0 auto', padding: '44px 40px 30px' }}>
                <div className={jetbrainsMono.className} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, fontSize: 11, letterSpacing: '.26em', textTransform: 'uppercase', color: ORANGE }}>
                    <span style={{ width: 20, height: 1, background: ORANGE }} />
                    <span>[ LEGAL // OPERATING TERMS ]</span>
                </div>
                <h1 style={{ fontSize: 52, fontWeight: 700, margin: '0 0 10px', lineHeight: 1, textTransform: 'uppercase' }}>
                    Terms of Service<span style={{ color: ORANGE }}>_</span>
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
                    <Section n="01" id="acceptance" title="Acceptance of Terms">
                        <p style={P}>By creating an account or using CodeDuel, you agree to these Terms of Service. If you do not agree, do not use the service. These terms apply to all users of the CodeDuel platform.</p>
                    </Section>

                    <Section n="02" id="service" title="Description of Service">
                        <p style={P}>CodeDuel is a web platform for practicing and maintaining programming skills. Its core mode, Duels, pits you head-to-head against Claude AI on coding problems. CodeDuel also offers several solo training modes: Guided Practice, where Claude tutors you through a problem with escalating hints, either from a queue built from your weak spots or one you pick yourself, Daily Drills, a Sandbox for free-form testing, Flashcards for pattern recognition, and Code Review, where you submit code you've already written for AI feedback. CodeDuel offers a free tier and a paid Pro tier with additional features. We reserve the right to modify, suspend, or discontinue any part of the service at any time.</p>
                    </Section>

                    <Section n="03" id="account" title="Account Registration">
                        <p style={P_MB}>To use CodeDuel you must create an account with a valid email address and password. You are responsible for:</p>
                        <ul style={UL}>
                            <li>Maintaining the confidentiality of your account credentials</li>
                            <li>All activity that occurs under your account</li>
                            <li>Notifying us immediately of any unauthorized use of your account</li>
                        </ul>
                        <p style={P}>You must be at least 13 years old to create an account.</p>
                    </Section>

                    <Section n="04" id="plans" title="Free and Pro Plans">
                        <p style={P_MB}>CodeDuel offers two plans:</p>
                        <p style={{ ...P, marginBottom: 8 }}><strong>Free Plan:</strong> 3 duels per day, access to non-premium problems across all categories, plus the Sandbox mode, and 1 Guided Practice tutoring session and 1 Flashcards round per day. Available at no cost.</p>
                        <p style={P_MB}><strong>Pro Plan:</strong> $6 per month, billed monthly. Includes unlimited duels, every problem, unlimited Guided Practice (including the weak-spot queue), unlimited Flashcards rounds, the Daily Drills and Code Review modes, ELO rating system, progress dashboard, weak spot detection, and performance analytics.</p>
                        <p style={P}>We reserve the right to change pricing with 30 days notice to existing subscribers.</p>
                    </Section>

                    <Section n="05" id="billing" title="Payments and Billing">
                        <p style={P_MB}>Pro subscriptions are billed monthly through Stripe. By subscribing to Pro you authorize us to charge your payment method on a recurring monthly basis.</p>
                        <p style={P_MB}>Subscriptions automatically renew unless cancelled. You may cancel at any time through the subscription management portal. Cancellation takes effect at the end of the current billing period.</p>
                        <p style={P_MB}>We do not offer refunds for partial months. If you cancel mid-cycle you will retain Pro access until the end of the paid period.</p>
                        <p style={P}>New subscribers receive a 7-day free trial with no credit card required. The trial automatically ends after 7 days if no payment method is added.</p>
                    </Section>

                    <Section n="06" id="submissions" title="Code Submissions">
                        <p style={P_MB}>By submitting code on CodeDuel — whether in a Duel, Guided Practice, Daily Drills, Sandbox, or Code Review — you grant us a limited license to:</p>
                        <ul style={UL}>
                            <li>Execute your code against test cases via our sandboxed execution environment (not applicable to Code Review, which is evaluated by Claude without executing your code)</li>
                            <li>Send your code to Claude AI for quality evaluation, comparison, hints, or review feedback</li>
                            <li>Store your submissions as part of your activity history</li>
                        </ul>
                        <p style={P_MB}>Code Review is intended for code you've already written, including code written outside of CodeDuel — from LeetCode, an interview, or your job. You confirm that you have the right to submit any such code for review.</p>
                        <p style={P}>You retain ownership of all code you submit. We do not claim any rights to your solutions and do not use them to train AI models.</p>
                    </Section>

                    <Section n="07" id="use" title="Acceptable Use">
                        <p style={P_MB}>You agree not to:</p>
                        <ul style={UL}>
                            <li>Submit malicious code intended to compromise our execution environment</li>
                            <li>Attempt to reverse engineer or hack the platform</li>
                            <li>Share your account credentials with others</li>
                            <li>Use automated tools or bots to submit solutions</li>
                            <li>Attempt to manipulate ELO ratings or leaderboards artificially</li>
                            <li>Interfere with the security or integrity of the service</li>
                        </ul>
                        <p style={P}>We reserve the right to suspend or terminate accounts that violate these terms.</p>
                    </Section>

                    <Section n="08" id="ai" title="AI-Generated Content">
                        <p style={P}>CodeDuel uses Anthropic's Claude AI to generate competing solutions in Duels, evaluate code quality, provide tutoring hints in Guided Practice, and review submissions in Code Review mode. Claude's output is generated in real time and may vary between sessions. We do not guarantee the accuracy or optimality of AI-generated solutions, hints, or reviews. The educational explanations provided by Claude are for learning purposes only and should not be taken as definitive best practices.</p>
                    </Section>

                    <Section n="09" id="warranties" title="Disclaimer of Warranties">
                        <p style={P}>CodeDuel is provided "as is" without warranties of any kind. We do not guarantee uninterrupted service, accurate ELO calculations, or that our test cases cover all edge cases for every problem. Code execution results depend on third party services including Judge0 and may occasionally be inaccurate.</p>
                    </Section>

                    <Section n="10" id="liability" title="Limitation of Liability">
                        <p style={P}>To the maximum extent permitted by law, Nahom Ashagrea shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of CodeDuel. Our total liability for any claim shall not exceed the amount you paid us in the 3 months prior to the claim.</p>
                    </Section>

                    <Section n="11" id="ip" title="Intellectual Property">
                        <p style={P}>CodeDuel, its branding, problem descriptions, and platform code are the property of Nahom Ashagrea. You may not reproduce or distribute platform content without explicit written permission. Problem descriptions are original works created for CodeDuel and may not be republished elsewhere.</p>
                    </Section>

                    <Section n="12" id="termination" title="Termination">
                        <p style={P}>We may terminate or suspend your account at any time for violation of these terms. You may delete your account at any time by contacting us at <a href="mailto:support@duelai.dev" className="cd-inline-link">support@duelai.dev</a>. Upon termination your right to use the service ceases immediately.</p>
                    </Section>

                    <Section n="13" id="changes" title="Changes to Terms">
                        <p style={P}>We may update these terms from time to time. We will notify you of significant changes via email. Continued use of CodeDuel after changes constitutes acceptance of the updated terms.</p>
                    </Section>

                    <Section n="14" id="law" title="Governing Law">
                        <p style={P}>These terms are governed by the laws of the United States. Any disputes shall be resolved in the courts of the United States.</p>
                    </Section>

                    <Section n="15" id="contact" title="Contact">
                        <p style={P}>For questions about these terms, contact us at <a href="mailto:support@duelai.dev" className="cd-inline-link">support@duelai.dev</a>.</p>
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
