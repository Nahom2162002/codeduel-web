// A cosmetic title for the dashboard, derived purely from a player's
// existing stats — there's no separate "unlocked" flag to persist, since
// the title is always whatever the current numbers already earn.
export function getRivalryTitle(totalDuels: number, bestStreak: number): string {
    if (bestStreak >= 10) return 'Rival Slayer';
    if (totalDuels >= 100) return 'Grandmaster Rival';
    if (totalDuels >= 50) return 'Veteran Duelist';
    if (totalDuels >= 20) return 'Seasoned Rival';
    if (totalDuels >= 5) return 'Contender';
    if (totalDuels >= 1) return 'Rookie Challenger';
    return 'New Challenger';
}

// A separate, transient badge for an active streak — shown alongside the
// title rather than replacing it, since a streak can end while the title
// (built from career totals) shouldn't.
export function getStreakBadge(currentStreak: number): string | null {
    if (currentStreak >= 5) return `${currentStreak}-win heater`;
    if (currentStreak >= 3) return `${currentStreak}-win streak`;
    return null;
}

// "You lead 7-3-1" / "Rival leads 3-7-1" / "Series tied 4-4" — the
// head-to-head framing shown on the duel page before a player's rival
// panel, and reused on the dashboard. Pure formatting over stats the app
// already tracks (User.stats), no new data model needed.
export function formatHeadToHead(wins: number, losses: number, draws: number): string {
    const record = draws > 0 ? `${wins}-${losses}-${draws}` : `${wins}-${losses}`;
    if (wins === 0 && losses === 0 && draws === 0) return 'No duels yet';
    if (wins > losses) return `You lead ${record}`;
    if (losses > wins) return `Rival leads ${record}`;
    return `Series tied ${record}`;
}
