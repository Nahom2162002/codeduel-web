// Pre-duel flavor lines shown in the rival panel before a player starts
// typing (see app/duel/[id]/page.tsx). Static and client-side by design —
// this is cosmetic texture, not a judgment on the player, so it doesn't
// need an AI call (cost) or a server round-trip (latency) to show up the
// instant the page loads. Kept friendly and confident, never condescending
// — the whole point of the rebrand is that losing to this line shouldn't sting.
const RIVAL_TAUNTS: Record<'easy' | 'medium' | 'hard', string[]> = {
    easy: [
        "Warm-up round. I'll even keep one hand behind my back.",
        "Easy one. Let's see how fast you really are.",
        "I could do this one half-asleep. Prove me wrong.",
        "Low stakes, same bragging rights. Let's go.",
        "This is the easy part. The fun part's beating me anyway."
    ],
    medium: [
        "Now we're talking. Don't blink.",
        "Medium's where it gets interesting. I'm ready.",
        "Got my game face on. Do you?",
        "This one separates the warm-ups from the real duels.",
        "Let's see what you've actually got."
    ],
    hard: [
        "Hard mode. Hope you stretched.",
        "This is where I earn the title. Try and stop me.",
        "Bring your best. I know I will.",
        "Big stakes, bigger bragging rights. Let's duel.",
        "I live for this one. Let's see if you do too."
    ]
};

// Shown instead of the normal pool when the player just lost this exact
// problem and hit Rematch (see the `revenge` query param wiring in
// app/duel/[id]/page.tsx and the Rematch link on app/results/[id]/page.tsx)
// — difficulty-independent, since the point is acknowledging the rematch
// itself, not the problem's difficulty.
const REVENGE_TAUNTS: string[] = [
    "Back again? I remember how that went last time.",
    "Round two. Let's see if last time was a fluke.",
    "Revenge match. I like my odds.",
    "You again? I'll try to make this quick.",
    "Already? I was just getting comfortable."
];

// Picks deterministically from `seed` (the problem ID, plus the chosen
// pace) so the line stays stable across re-renders of the same duel
// attempt instead of flickering on every render, but still changes when
// the player tries a different pace or a different problem.
export function pickRivalTaunt(difficulty: 'easy' | 'medium' | 'hard', seed: string, isRevenge = false): string {
    const lines = isRevenge ? REVENGE_TAUNTS : (RIVAL_TAUNTS[difficulty] || RIVAL_TAUNTS.easy);
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
        hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }
    return lines[hash % lines.length];
}
