// Strips ground-truth answer fields from a stored drill slot's content
// before it's ever sent to the client — mirrors Diagnostics Bay's
// "locked until submit" principle. Each drill type keeps only what's
// needed to render the question.
export function toClientContent(type: string, content: any): any {
    if (!content) return null;
    switch (type) {
        case 'complexity-call':
            return { items: content.items.map((it: any) => ({ code: it.code })) };
        case 'off-by-one':
            return { items: content.items.map((it: any) => ({ code: it.code })) };
        case 'pattern-match':
            return { items: content.items.map((it: any) => ({ title: it.title, description: it.description, options: it.options })) };
        case 'recursion-trace':
            return { items: content.items.map((it: any) => ({ code: it.code, callDescription: it.callDescription })) };
        case 'big-o-budget':
            return {
                description: content.description,
                bruteForceCode: content.bruteForceCode,
                targetComplexity: content.targetComplexity,
                testCases: content.testCases
            };
        default:
            return null;
    }
}
