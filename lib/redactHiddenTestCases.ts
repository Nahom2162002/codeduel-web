// Hidden test cases exist so a solution can't just hardcode the visible
// ones — sending their real input/expectedOutput to the client over the
// network would undo that the moment someone opens devtools, regardless of
// what the UI chooses to render. Strip them here, at the response boundary,
// right before the data leaves the server.
export function redactHiddenTestCases<T extends { isHidden?: boolean; input?: unknown; expectedOutput?: unknown }>(results: T[]): T[] {
    return results.map(tc => tc.isHidden ? { ...tc, input: null, expectedOutput: null } : tc);
}
