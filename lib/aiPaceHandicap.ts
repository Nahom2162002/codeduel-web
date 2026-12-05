// The player picks the AI's pace before each duel (app/duel/[id]/page.tsx) —
// this used to scale with problem difficulty automatically, but that meant
// there was no way to reward someone for choosing a fairer fight. Now it's
// entirely the player's call: Slow is the safe, no-frills default; Average
// and Fast are deliberate risk/reward picks — a smaller time handicap makes
// the AI a tougher opponent, so the ELO swing scales up to match, win or
// lose. Without that second multiplier, always picking the biggest handicap
// would be a strictly dominant strategy for padding a win record.
export type AiPace = 'slow' | 'average' | 'fast';

export const AI_PACES: AiPace[] = ['slow', 'average', 'fast'];

export const DEFAULT_AI_PACE: AiPace = 'slow';

// How much slower the AI's reported/visible solve time is stretched. Fast
// stays pinned at 1.0 (genuinely real-time, real pace) as the fixed
// reference point everything else is a handicap relative to — Average and
// Slow are pushed well past it rather than clustered close by, since a real
// solve only takes a few seconds and a modest multiplier barely reads as a
// different pace over that short a window.
export const AI_PACE_TIME_MULTIPLIER: Record<AiPace, number> = {
    slow: 5.0,
    average: 4.3,
    fast: 3.5
};

// Applied to the final ELO change (win, loss, or draw alike) — Fast is
// tougher to beat, so a win is worth more, but a loss stings more too.
export const AI_PACE_ELO_MULTIPLIER: Record<AiPace, number> = {
    slow: 1.0,
    average: 1.15,
    fast: 1.3
};

export function isAiPace(value: unknown): value is AiPace {
    return value === 'slow' || value === 'average' || value === 'fast';
}

// Extra slowdown layered on top of whatever pace the player picked, scaled
// by problem difficulty — harder problems already carry a bigger ELO swing
// (see calculateEloChange in app/api/duels/route.ts), so the rival eases off
// the gas a little more as difficulty climbs rather than piling pressure on
// both axes at once. Easy stays at the player's chosen pace exactly.
export const DIFFICULTY_TIME_MULTIPLIER: Record<string, number> = {
    easy: 1.0,
    medium: 1.15,
    hard: 1.3
};

export function getAiTimeMultiplier(pace: AiPace, difficulty: string): number {
    const difficultyMultiplier = DIFFICULTY_TIME_MULTIPLIER[difficulty] ?? 1.0;
    return AI_PACE_TIME_MULTIPLIER[pace] * difficultyMultiplier;
}
