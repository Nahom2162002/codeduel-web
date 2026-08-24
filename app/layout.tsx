import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import PostHogProvider from './components/PostHogProvider';
import { ThemeProvider, THEME_INIT_SCRIPT } from './components/ThemeProvider';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
    title: 'CodeDuel - Compete Against AI to Stay Sharp',
    description: 'Practice coding by competing against Claude AI. Keep your skills sharp in the age of AI.',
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