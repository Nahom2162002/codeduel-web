'use client';
import { createContext, useContext, useEffect, useState } from 'react';

export type Theme = 'dark' | 'light' | 'grey';
const THEMES: Theme[] = ['dark', 'light', 'grey'];
const STORAGE_KEY = 'cd-theme';

function isTheme(v: unknown): v is Theme {
    return v === 'dark' || v === 'light' || v === 'grey';
}

// Kept in sync with the inline anti-flash script in app/layout.tsx, which
// applies the stored theme to <html> before hydration so there's no flash
// of the (default) dark theme on every load — this only needs to run once
// client-side to pick up changes made *during* the session (e.g. this tab's
// own toggle click, or another tab's, via the 'storage' event).
function applyTheme(theme: Theme) {
    document.documentElement.setAttribute('data-theme', theme);
}

const ThemeContext = createContext<{ theme: Theme; setTheme: (t: Theme) => void } | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const [theme, setThemeState] = useState<Theme>('dark');

    useEffect(() => {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (isTheme(stored)) setThemeState(stored);

        const onStorage = (e: StorageEvent) => {
            if (e.key === STORAGE_KEY && isTheme(e.newValue)) {
                setThemeState(e.newValue);
                applyTheme(e.newValue);
            }
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, []);

    const setTheme = (t: Theme) => {
        setThemeState(t);
        applyTheme(t);
        localStorage.setItem(STORAGE_KEY, t);
    };

    return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
    const ctx = useContext(ThemeContext);
    if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
    return ctx;
}

// The exact script string injected (identically) into app/layout.tsx's
// <head> — duplicated here as a named export purely so there's one source
// of truth for what it does, even though <script> tags can't import code.
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('${STORAGE_KEY}');if(t==='light'||t==='grey'||t==='dark'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}})();`;

const THEME_LABELS: Record<Theme, string> = { dark: 'Dark', light: 'Light', grey: 'Grey' };
const THEME_ICONS: Record<Theme, string> = { dark: '🌙', light: '☀', grey: '◐' };

// A compact, single-button cycling toggle (dark -> light -> grey -> dark)
// rather than a 3-way picker, so it drops into any existing nav's flex row
// without needing its own dropdown/popover chrome.
export function ThemeToggle({ jetbrainsMono, textDim, border, blue }: {
    jetbrainsMono: string;
    textDim: string;
    border: string;
    blue: string;
}) {
    const { theme, setTheme } = useTheme();

    const cycle = () => {
        const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
        setTheme(next);
    };

    return (
        <>
            <button
                onClick={cycle}
                title={`Theme: ${THEME_LABELS[theme]} (click to change)`}
                aria-label={`Switch theme, currently ${THEME_LABELS[theme]}`}
                className={`${jetbrainsMono} cd-theme-toggle`}
                style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    background: 'transparent', border: `1px solid ${border}`,
                    color: textDim, fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase',
                    padding: '6px 10px', cursor: 'pointer', lineHeight: 1
                }}
            >
                <span style={{ fontSize: 12 }}>{THEME_ICONS[theme]}</span>
                {THEME_LABELS[theme]}
            </button>
            <style>{`.cd-theme-toggle:hover { border-color: ${blue} !important; color: ${blue} !important; }`}</style>
        </>
    );
}
