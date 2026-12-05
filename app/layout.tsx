import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import PostHogProvider from './components/PostHogProvider';
import { ThemeProvider, THEME_INIT_SCRIPT } from './components/ThemeProvider';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
    title: 'CodeDuel - Race a Rival, Make Coding Fun Again',
    description: 'A fun AI rival that races you on real coding problems. Built for developers who miss loving code, not a benchmark to judge you against.',
    verification: {
        google: 'Kr3bEF23xev5Jk7PTQNamMlUovmkOtl52JACxVul1VQ'
    }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                {/* Applies a stored theme choice to <html> before hydration/paint —
                    without this, every page would render dark for one frame (the
                    server-rendered default) and then jump to the stored theme. */}
                <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
            </head>
            <body className={inter.className} style={{ margin: 0, background: 'var(--cd-bg)' }}>
                <ThemeProvider>
                    <PostHogProvider>
                        {children}
                    </PostHogProvider>
                </ThemeProvider>
            </body>
        </html>
    );
}