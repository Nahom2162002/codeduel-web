// Static metadata for the 5 Drill Rack exercise types — titles/descriptions/
// time caps are fixed flavor text (same for every user, every day), only the
// actual quiz content inside each slot is generated per-user per-day.
// Slots always unlock in this fixed order.
export const DRILL_TYPES = [
    {
        type: 'complexity-call',
        title: 'Complexity Call',
        desc: 'Read six snippets, name the time complexity of each before the clock runs out.',
        timeLimitSeconds: 90,
        subsystem: 'Analysis',
        itemCount: 6
    },
    {
        type: 'off-by-one',
        title: 'Off-By-One Sweep',
        desc: 'Four loops, three of them wrong. Flag the broken bounds.',
        timeLimitSeconds: 60,
        subsystem: 'Debugging',
        itemCount: 4
    },
    {
        type: 'pattern-match',
        title: 'Pattern Match',
        desc: 'Given a problem statement, pick the data structure that unlocks it.',
        timeLimitSeconds: 75,
        subsystem: 'Recognition',
        itemCount: 5
    },
    {
        type: 'recursion-trace',
        title: 'Recursion Trace',
        desc: 'Hand-trace a recursive call stack and predict the return value.',
        timeLimitSeconds: 120,
        subsystem: 'Recursion',
        itemCount: 4
    },
    {
        type: 'big-o-budget',
        title: 'Big-O Budget',
        desc: 'Rewrite a brute-force fragment to hit the stated complexity budget.',
        timeLimitSeconds: 180,
        subsystem: 'Optimization',
        itemCount: 1
    }
] as const;

export type DrillType = typeof DRILL_TYPES[number]['type'];

export const DRILL_TYPE_ORDER: DrillType[] = DRILL_TYPES.map(d => d.type);

export function drillMeta(type: string) {
    return DRILL_TYPES.find(d => d.type === type);
}

// Fixed answer set for Complexity Call — shared across every generated item
// so the client never needs per-item option lists.
export const COMPLEXITY_OPTIONS = ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n²)', 'O(2^n)'];

// The fixed cross-language calling convention every Big-O Budget snippet
// must follow — lets grading reuse the same wrapFunction/executeCode
// machinery duels use, in any of the platform's supported languages,
// without needing a real Problem document.
export const BIG_O_PARAM_TYPES = [{ name: 'nums', type: 'int[]' }];
export const BIG_O_RETURN_TYPE = 'int';
export const BIG_O_FUNCTION_NAME = 'solve';
