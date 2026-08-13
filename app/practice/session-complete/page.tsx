'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { JetBrains_Mono, Chakra_Petch } from 'next/font/google';
import { PRACTICE_SESSION_KEY } from '../page';

const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500', '700'] });
const chakraPetch = Chakra_Petch({ subsets: ['latin'], weight: ['500', '600', '700'] });

const BLUE = 'oklch(75% 0.15 220)';
const ORANGE = 'oklch(75% 0.15 55)';
const BG = 'oklch(9% 0.02 260)';
const PANEL = 'oklch(13.5% 0.02 260)';
const BORDER = 'oklch(26% 0.02 260)';
const BORDER_SOFT = 'oklch(20% 0.02 260)';
const TEXT_DIM = 'oklch(62% 0.02 260)';
const TEXT_DIMMER = 'oklch(45% 0.02 260)';

interface SessionResult { problemId: string; title: string; passed: boolean; }

export default function PracticeSessionCompletePage() {
    const router = useRouter();
    const [results, setResults] = useState<SessionResult[] | null>(null);
    const [checked, setChecked] = useState(false);

    useEffect(() => {
        try {
            const raw = sessionStorage.getItem(PRACTICE_SESSION_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed.results)) setResults(parsed.results);
            }
        } catch {}
        sessionStorage.removeItem(PRACTICE_SESSION_KEY);
        setChecked(true);
    }, []);

    useEffect(() => {
        if (checked && results === null) router.replace('/practice');
    }, [checked, results, router]);

    if (results === null) return null;

    const passedCount = results.filter(r => r.passed).length;

    return (
        <div className={chakraPetch.className} style={{
            minHeight: '100vh', background: BG,
            backgroundImage: `linear-gradient(${BORDER_SOFT} 1px,transparent 1px),linear-gradient(90deg,${BORDER_SOFT} 1px,transparent 1px)`,
            backgroundSize: '56px 56px', color: 'oklch(96% 0.01 260)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24
        }}>
            <div style={{ maxWidth: 480, width: '100%', textAlign: 'center' }}>
                <div className={jetbrainsMono.className} style={{ fontSize: 11, letterSpacing: '.24em', textTransform: 'uppercase', color: TEXT_DIMMER, marginBottom: 14 }}>Session complete</div>
                <div className={jetbrainsMono.className} style={{ fontSize: 48, fontWeight: 700, color: BLUE, marginBottom: 8 }}>{passedCount}/{results.length}</div>
                <div className={jetbrainsMono.className} style={{ fontSize: 13, color: TEXT_DIM, marginBottom: 28 }}>routines cleared</div>

                <div style={{ border: `1px solid ${BORDER}`, background: PANEL, padding: 16, marginBottom: 28, textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {results.map((r, i) => (
                        <div key={i} className={jetbrainsMono.className} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: r.passed ? BLUE : ORANGE }}>
                            <span>{r.title || r.problemId}</span>
                            <span>{r.passed ? '✓ Cleared' : '✕ Incomplete'}</span>
                        </div>
                    ))}
                </div>

                <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                    <Link href="/practice" className={jetbrainsMono.className} style={{
                        background: BLUE, color: 'oklch(9% 0.02 260)', border: 'none', padding: '13px 22px', fontSize: 12, fontWeight: 700,
                        letterSpacing: '.1em', textTransform: 'uppercase', textDecoration: 'none'
                    }}>
                        New session
                    </Link>
                    <Link href="/problems" className={jetbrainsMono.className} style={{
                        color: TEXT_DIM, border: `1px solid ${BORDER}`, padding: '13px 22px', fontSize: 12, fontWeight: 700,
                        letterSpacing: '.1em', textTransform: 'uppercase', textDecoration: 'none'
                    }}>
                        Back to problems
                    </Link>
                </div>
            </div>
        </div>
    );
}
