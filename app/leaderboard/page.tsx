import type { Metadata } from 'next';
import LeaderboardClient from './LeaderboardClient';

export const metadata: Metadata = {
    title: 'Leaderboard — Top Rivals Ranked | CodeDuel',
    description: 'The global ranking of coders racing their AI rival on real coding problems. See who’s winning and where you’d stand.',
    openGraph: {
        title: 'CodeDuel Leaderboard — Who\'s Beating Their Rival?',
        description: 'The global ranking of coders racing their AI rival. See where you stand.',
        url: 'https://duelai.dev/leaderboard',
        type: 'website'
    },
    twitter: {
        card: 'summary',
        title: 'CodeDuel Leaderboard — Who\'s Beating Their Rival?',
        description: 'The global ranking of coders racing their AI rival.'
    }
};

export default function LeaderboardPage() {
    return <LeaderboardClient />;
}
