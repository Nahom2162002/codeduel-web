import type { Theme } from '@/app/components/ThemeProvider';

// Two accent variants pre-existed across pages before this was centralized —
// duel/practice/review/drills used a teal cursor/selection, duel/[id],
// drills/[id] and sandbox/[id] used blue. Preserved here rather than
// unified, since collapsing them wasn't asked for and isn't free (it'd
// change those pages' existing look).
export type MonacoAccent = 'blue' | 'teal';

const ACCENT_HEX: Record<MonacoAccent, string> = { blue: '#7cd0f5', teal: '#4ee0c8' };

interface MonacoPalette {
    background: string;
    foreground: string;
    lineNumber: string;
    activeLineNumber: string;
    lineHighlight: string; // includes its own alpha suffix
    selection: string; // includes its own alpha suffix
}

// Dark values are byte-identical to what every page already had — this is a
// centralization, not a redesign, for that theme. Light/grey are new.
const PALETTES: Record<MonacoAccent, Record<Theme, MonacoPalette>> = {
    blue: {
        dark: { background: '#0d0f13', foreground: '#e4e6ea', lineNumber: '#4a4e58', activeLineNumber: '#9aa0ac', lineHighlight: '#16181f40', selection: '#7cd0f533' },
        light: { background: '#fbfbfc', foreground: '#1e2126', lineNumber: '#a8adb8', activeLineNumber: '#57606a', lineHighlight: '#eef0f3', selection: '#7cd0f544' },
        grey: { background: '#23262d', foreground: '#d4d7dd', lineNumber: '#5a5f68', activeLineNumber: '#9199a3', lineHighlight: '#2a2e3640', selection: '#7cd0f540' }
    },
    teal: {
        dark: { background: '#0e1516', foreground: '#dfe7e5', lineNumber: '#465451', activeLineNumber: '#9fb0ac', lineHighlight: '#0f171840', selection: '#4ee0c833' },
        light: { background: '#fafbfa', foreground: '#1c2422', lineNumber: '#a4aeab', activeLineNumber: '#556661', lineHighlight: '#eef2f1', selection: '#4ee0c844' },
        grey: { background: '#22282a', foreground: '#d2dad8', lineNumber: '#586361', activeLineNumber: '#93a19d', lineHighlight: '#29323040', selection: '#4ee0c840' }
    }
};

export const MONACO_THEME_NAME: Record<Theme, string> = {
    dark: 'codeduel-dark',
    light: 'codeduel-light',
    grey: 'codeduel-grey'
};

// Registers all three themes for the given accent up front (Monaco themes are
// cheap to define and this only runs once per editor mount via beforeMount),
// so switching the `theme` prop afterward needs no re-registration.
export function defineMonacoThemes(monaco: any, accent: MonacoAccent = 'blue') {
    const cursor = ACCENT_HEX[accent];
    (Object.keys(PALETTES[accent]) as Theme[]).forEach(theme => {
        const p = PALETTES[accent][theme];
        monaco.editor.defineTheme(MONACO_THEME_NAME[theme], {
            base: theme === 'light' ? 'vs' : 'vs-dark',
            inherit: true,
            rules: [],
            colors: {
                'editor.background': p.background,
                'editor.foreground': p.foreground,
                'editorLineNumber.foreground': p.lineNumber,
                'editorLineNumber.activeForeground': p.activeLineNumber,
                'editor.lineHighlightBackground': p.lineHighlight,
                'editorCursor.foreground': cursor,
                'editor.selectionBackground': p.selection,
                'editorGutter.background': p.background
            }
        });
    });
}
