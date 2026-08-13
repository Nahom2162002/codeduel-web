// Hand-authored canonical problems for the Big-O Budget drill, instead of
// asking Claude to invent a brute force + ground truth on the fly — the
// grading here depends on the expected output for a 15k-60k element stress
// array being both CORRECT and fast to compute server-side (the brute force
// itself is often too slow to run at that size to derive ground truth from),
// so a small trusted bank with real O(n)/O(n log n) reference
// implementations is safer than trusting generated code to be both right
// and internally consistent with its own description.
//
// Every snippet obeys the fixed calling convention: `solve(nums)` taking one
// list of ints, returning one int — see lib/drillTypes.ts.

interface BigOBudgetProblem {
    id: string;
    description: string;
    bruteForceCode: string;
    targetComplexity: string;
    reference: (nums: number[]) => number;
    genSmallCase: () => number[];
}

function randInt(min: number, max: number) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randArray(len: number, min: number, max: number) {
    return Array.from({ length: len }, () => randInt(min, max));
}

const PROBLEMS: BigOBudgetProblem[] = [
    {
        id: 'two-sum-count',
        description: "The fragment below counts every pair of indices (i, j) with i < j where nums[i] + nums[j] equals 0, by checking every pair. Rewrite solve(nums) to return the same count but in O(n) — a single pass using a hash map of values seen so far, instead of the nested loop.",
        bruteForceCode: `def solve(nums):
    count = 0
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == 0:
                count += 1
    return count`,
        targetComplexity: 'O(n)',
        reference: (nums) => {
            const seen = new Map<number, number>();
            let count = 0;
            for (const x of nums) {
                const complement = -x;
                count += seen.get(complement) || 0;
                seen.set(x, (seen.get(x) || 0) + 1);
            }
            return count;
        },
        genSmallCase: () => randArray(randInt(3, 8), -6, 6)
    },
    {
        id: 'max-subarray-sum',
        description: "The fragment below finds the maximum sum of any contiguous subarray by checking every possible start and end index. Rewrite solve(nums) to return the same maximum sum in O(n), tracking the best running sum as you go (Kadane's algorithm) instead of recomputing every subarray from scratch.",
        bruteForceCode: `def solve(nums):
    best = nums[0]
    for i in range(len(nums)):
        total = 0
        for j in range(i, len(nums)):
            total += nums[j]
            best = max(best, total)
    return best`,
        targetComplexity: 'O(n)',
        reference: (nums) => {
            let best = nums[0];
            let running = nums[0];
            for (let i = 1; i < nums.length; i++) {
                running = Math.max(nums[i], running + nums[i]);
                best = Math.max(best, running);
            }
            return best;
        },
        genSmallCase: () => randArray(randInt(3, 8), -8, 8)
    },
    {
        id: 'count-inversions',
        description: "The fragment below counts inversions — pairs of indices (i, j) with i < j where nums[i] > nums[j] — by checking every pair. Rewrite solve(nums) to return the same count in O(n log n), using a merge-sort-based counting pass instead of the nested loop.",
        bruteForceCode: `def solve(nums):
    count = 0
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] > nums[j]:
                count += 1
    return count`,
        targetComplexity: 'O(n log n)',
        reference: (nums) => {
            let inversions = 0;
            function mergeSort(arr: number[]): number[] {
                if (arr.length <= 1) return arr;
                const mid = Math.floor(arr.length / 2);
                const left = mergeSort(arr.slice(0, mid));
                const right = mergeSort(arr.slice(mid));
                const merged: number[] = [];
                let i = 0, j = 0;
                while (i < left.length && j < right.length) {
                    if (left[i] <= right[j]) {
                        merged.push(left[i++]);
                    } else {
                        inversions += left.length - i;
                        merged.push(right[j++]);
                    }
                }
                while (i < left.length) merged.push(left[i++]);
                while (j < right.length) merged.push(right[j++]);
                return merged;
            }
            mergeSort(nums);
            return inversions;
        },
        genSmallCase: () => randArray(randInt(3, 8), -10, 10)
    },
    {
        id: 'count-subarrays-sum-k',
        description: "The fragment below counts contiguous subarrays whose elements sum to exactly 0, by checking every start and end index. Rewrite solve(nums) to return the same count in O(n), using a running prefix sum and a hash map of prefix-sum counts instead of recomputing every subarray sum.",
        bruteForceCode: `def solve(nums):
    count = 0
    for i in range(len(nums)):
        total = 0
        for j in range(i, len(nums)):
            total += nums[j]
            if total == 0:
                count += 1
    return count`,
        targetComplexity: 'O(n)',
        reference: (nums) => {
            const prefixCounts = new Map<number, number>([[0, 1]]);
            let running = 0;
            let count = 0;
            for (const x of nums) {
                running += x;
                count += prefixCounts.get(running) || 0;
                prefixCounts.set(running, (prefixCounts.get(running) || 0) + 1);
            }
            return count;
        },
        genSmallCase: () => randArray(randInt(3, 8), -5, 5)
    }
];

export interface BigOBudgetContent {
    description: string;
    bruteForceCode: string;
    targetComplexity: string;
    testCases: { input: { nums: number[] }; expectedOutput: number }[];
    stressCase: { input: { nums: number[] }; expectedOutput: number };
}

export function generateBigOBudget(): BigOBudgetContent {
    const problem = PROBLEMS[Math.floor(Math.random() * PROBLEMS.length)];

    const testCases = Array.from({ length: 4 }, () => {
        const nums = problem.genSmallCase();
        return { input: { nums }, expectedOutput: problem.reference(nums) };
    });

    // Large enough that an O(n²) approach takes several seconds even in a
    // fast compiled language, while O(n)/O(n log n) finishes near-instantly —
    // the same "operation count vs Judge0's ~5s CPU cap" sizing already used
    // elsewhere on this platform for stress test cases.
    const stressSize = randInt(20000, 40000);
    const stressNums = randArray(stressSize, -1000, 1000);
    const stressCase = { input: { nums: stressNums }, expectedOutput: problem.reference(stressNums) };

    return {
        description: problem.description,
        bruteForceCode: problem.bruteForceCode,
        targetComplexity: problem.targetComplexity,
        testCases,
        stressCase
    };
}
