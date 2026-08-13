import { anthropic } from '@/lib/anthropic';
import Problem from '@/models/Problem';
import { PATTERN_CATEGORIES } from '@/lib/flashcardCategories';
import { COMPLEXITY_OPTIONS } from '@/lib/drillTypes';
import { generateBigOBudget as generateBigOBudgetContent, type BigOBudgetContent } from '@/lib/bigOBudgetProblems';

function shuffle<T>(arr: T[]): T[] {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function extractJson(raw: string): any {
    const clean = raw.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
}

async function callClaude(prompt: string, maxTokens: number): Promise<string> {
    const message = await anthropic.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: maxTokens,
        messages: [{ role: 'user', content: prompt }]
    });
    const content = message.content[0];
    return content.type === 'text' ? content.text.trim() : '';
}

// --- Complexity Call ------------------------------------------------------

export interface ComplexityItem { code: string; correctIndex: number; }

export async function generateComplexityCall(): Promise<{ items: ComplexityItem[] }> {
    const prompt = `Write 6 short Python code snippets (3-8 lines each, no comments), each demonstrating a clearly identifiable time complexity relative to an input of size n. Cover a good spread — don't repeat the same complexity twice if you can help it. The complexity of each snippet must be unambiguous (no ties between two plausible answers).

Respond with ONLY a JSON object, no markdown fences:
{ "items": [ { "code": "...", "complexity": "O(1)" | "O(log n)" | "O(n)" | "O(n log n)" | "O(n²)" | "O(2^n)" } ] }
Exactly 6 items, using \\n for line breaks inside "code".`;

    const raw = await callClaude(prompt, 1500);
    const parsed = extractJson(raw);
    const items: ComplexityItem[] = (parsed.items || []).slice(0, 6).map((it: any) => {
        const idx = COMPLEXITY_OPTIONS.indexOf(String(it.complexity).trim());
        return { code: String(it.code || ''), correctIndex: idx };
    }).filter((it: ComplexityItem) => it.code && it.correctIndex >= 0);

    if (items.length < 6) throw new Error('Failed to generate Complexity Call items');
    return { items: items.slice(0, 6) };
}

// --- Off-By-One Sweep -------------------------------------------------------

export interface OffByOneItem { code: string; buggy: boolean; explanation: string; }

export async function generateOffByOne(): Promise<{ items: OffByOneItem[] }> {
    const prompt = `Write 4 short Python loop snippets (a for/while loop over a list or range, 3-6 lines, no comments). Exactly 3 of the 4 must contain a genuine off-by-one bug (wrong bound, e.g. range(n) vs range(n-1), <= vs <, starting at 1 instead of 0) that would cause an IndexError or an incorrect result. The other 1 must be correct as written. Vary which position (1st/2nd/3rd/4th) is the correct one across different generations — don't always put it first.

Respond with ONLY a JSON object, no markdown fences:
{ "items": [ { "code": "...", "buggy": true|false, "explanation": "<one sentence: what's wrong, or why it's actually fine>" } ] }
Exactly 4 items, using \\n for line breaks inside "code".`;

    const raw = await callClaude(prompt, 1200);
    const parsed = extractJson(raw);
    const items: OffByOneItem[] = (parsed.items || []).slice(0, 4).map((it: any) => ({
        code: String(it.code || ''),
        buggy: !!it.buggy,
        explanation: String(it.explanation || '')
    })).filter((it: OffByOneItem) => it.code && it.explanation);

    if (items.length < 4) throw new Error('Failed to generate Off-By-One Sweep items');
    return { items: items.slice(0, 4) };
}

// --- Pattern Match (reuses real problems, no Claude call) ------------------

export interface PatternMatchItem { problemId: string; title: string; description: string; options: string[]; correctCategory: string; }

export async function generatePatternMatch(): Promise<{ items: PatternMatchItem[] }> {
    const candidates = await Problem.find({ category: { $in: PATTERN_CATEGORIES }, isPremium: false })
        .select('title description category');
    const picked = shuffle(candidates).slice(0, 5);

    const items: PatternMatchItem[] = picked.map((p: any) => {
        const distractorPool = PATTERN_CATEGORIES.filter(c => c !== p.category);
        const distractors = shuffle([...distractorPool]).slice(0, 3);
        const options = shuffle([p.category, ...distractors]);
        return {
            problemId: p._id.toString(),
            title: p.title,
            description: p.description,
            options,
            correctCategory: p.category
        };
    });

    if (items.length < 5) throw new Error('Not enough problems available for Pattern Match');
    return { items };
}

// --- Recursion Trace ---------------------------------------------------------

export interface RecursionTraceItem { code: string; callDescription: string; correctAnswer: string; }

export async function generateRecursionTrace(): Promise<{ items: RecursionTraceItem[] }> {
    const prompt = `Write 4 short recursive Python functions (4-10 lines each, no comments) with a clear base case, along with one specific call to each that a person could hand-trace on paper in under two minutes. Keep the recursion depth shallow (no more than ~6 levels for the given call) and the return value simple (a single integer, or a short string/list rendered as a JSON literal). Vary the style — plain numeric recursion, simple string building, small list accumulation.

Respond with ONLY a JSON object, no markdown fences:
{ "items": [ { "code": "def f(...):\\n    ...", "call": "f(5)", "answer": "<the exact value that call returns, as it would appear printed>" } ] }
Exactly 4 items, using \\n for line breaks inside "code".`;

    const raw = await callClaude(prompt, 1400);
    const parsed = extractJson(raw);
    const items: RecursionTraceItem[] = (parsed.items || []).slice(0, 4).map((it: any) => ({
        code: String(it.code || ''),
        callDescription: String(it.call || ''),
        correctAnswer: String(it.answer ?? '').trim()
    })).filter((it: RecursionTraceItem) => it.code && it.callDescription && it.correctAnswer);

    if (items.length < 4) throw new Error('Failed to generate Recursion Trace items');
    return { items: items.slice(0, 4) };
}

// --- Big-O Budget ------------------------------------------------------------
// Every snippet uses a fixed cross-language calling convention — a function
// named `solve` taking one int[] parameter and returning an int — so
// grading can reuse the platform's existing wrapFunction/executeCode
// machinery (see lib/drillGrading.ts) in any supported language, without a
// real Problem document behind it. Content comes from a small hand-authored
// bank (lib/bigOBudgetProblems.ts) rather than Claude generation — the
// ground truth for a 20k-40k element stress array has to be both correct
// and fast to compute server-side, which a generated brute force can't
// reliably guarantee (it may be too slow to run at that size at all).
export type { BigOBudgetContent };
export function generateBigOBudget(): BigOBudgetContent {
    return generateBigOBudgetContent();
}
