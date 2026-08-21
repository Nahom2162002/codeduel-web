import { executeCode, wrapWithIO } from '@/lib/codeExecution';
import { BIG_O_PARAM_TYPES, BIG_O_RETURN_TYPE, BIG_O_FUNCTION_NAME } from '@/lib/drillTypes';
import type { ComplexityItem, OffByOneItem, PatternMatchItem, RecursionTraceItem } from '@/lib/drillGeneration';
import type { BigOBudgetContent } from '@/lib/bigOBudgetProblems';

export interface DrillGradeResult { correctCount: number; totalCount: number; passed: boolean; }

function normalizeAnswer(s: string): string {
    return s.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function gradeComplexityCall(items: ComplexityItem[], answers: unknown): DrillGradeResult {
    const picks = Array.isArray(answers) ? answers : [];
    let correctCount = 0;
    for (let i = 0; i < items.length; i++) {
        if (Number(picks[i]) === items[i].correctIndex) correctCount++;
    }
    return { correctCount, totalCount: items.length, passed: correctCount === items.length };
}

export function gradeOffByOne(items: OffByOneItem[], answers: unknown): DrillGradeResult {
    const flags = Array.isArray(answers) ? answers : [];
    let correctCount = 0;
    for (let i = 0; i < items.length; i++) {
        if (!!flags[i] === items[i].buggy) correctCount++;
    }
    return { correctCount, totalCount: items.length, passed: correctCount === items.length };
}

export function gradePatternMatch(items: PatternMatchItem[], answers: unknown): DrillGradeResult {
    const picks = Array.isArray(answers) ? answers : [];
    let correctCount = 0;
    for (let i = 0; i < items.length; i++) {
        if (typeof picks[i] === 'string' && picks[i] === items[i].correctCategory) correctCount++;
    }
    return { correctCount, totalCount: items.length, passed: correctCount === items.length };
}

export function gradeRecursionTrace(items: RecursionTraceItem[], answers: unknown): DrillGradeResult {
    const values = Array.isArray(answers) ? answers : [];
    let correctCount = 0;
    for (let i = 0; i < items.length; i++) {
        if (typeof values[i] === 'string' && normalizeAnswer(values[i]) === normalizeAnswer(items[i].correctAnswer)) correctCount++;
    }
    return { correctCount, totalCount: items.length, passed: correctCount === items.length };
}

export interface BigOGradeResult extends DrillGradeResult {
    testCaseResults: { passed: boolean; error: string | null }[];
    stressResult: { passed: boolean; error: string | null; time: number };
}

// Reuses the same wrapFunction/executeCode pipeline duels use, against a
// synthetic single-parameter Problem shape (see lib/drillTypes.ts) — the
// stress case's pass/fail doubles as the complexity check: Judge0 caps CPU
// time at a fixed 5s regardless of what budget we intend, so a correctly
// optimized solution finishes comfortably while an unoptimized O(n²) one
// run against a 20k-40k element input is sized to blow past that cap.
export async function gradeBigOBudget(content: BigOBudgetContent, language: string, code: string): Promise<BigOGradeResult> {
    const syntheticProblem = {
        functionName: BIG_O_FUNCTION_NAME,
        paramTypes: BIG_O_PARAM_TYPES,
        returnType: BIG_O_RETURN_TYPE,
        executionType: 'function',
        testCases: content.testCases,
        listNodeParams: [], returnsListNode: false,
        treeNodeParams: [], returnsTreeNode: false,
        graphNodeParams: [], returnsGraphNode: false
    };

    const wrapped = wrapWithIO(code, language, syntheticProblem);

    const allCases = [...content.testCases, content.stressCase];
    const results = await executeCode(wrapped, language, allCases);

    const testCaseResults = results.slice(0, content.testCases.length).map(r => ({ passed: r.passed, error: r.error }));
    const stressRaw = results[results.length - 1];
    const stressResult = { passed: stressRaw.passed, error: stressRaw.error, time: stressRaw.time };

    const correctCount = testCaseResults.filter(r => r.passed).length + (stressResult.passed ? 1 : 0);
    const totalCount = content.testCases.length + 1;

    return {
        correctCount,
        totalCount,
        passed: correctCount === totalCount,
        testCaseResults,
        stressResult
    };
}
