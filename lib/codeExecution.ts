// Shared Judge0 execution + solution-code wrapping, used by /api/duels and
// /api/practice/submit — both need to take raw user/AI solution code and turn
// it into a runnable stdin/stdout program, then execute it against a
// problem's test cases.

import {
    wrapFunctionGo, wrapMultiCallGo, wrapInteractiveGo,
    wrapFunctionCSharp, wrapMultiCallCSharp, wrapInteractiveCSharp,
    wrapFunctionTypeScript, wrapMultiCallTypeScript, wrapInteractiveTypeScript,
    wrapFunctionCpp, wrapMultiCallCpp, wrapInteractiveCpp,
    wrapFunctionRust, wrapMultiCallRust, wrapInteractiveRust,
    wrapFunctionC, wrapMultiCallC, wrapInteractiveC
} from './newLangCodegen';

// Go/C# need the raw driver string (with a {{SOLUTION}} placeholder) since
// their package/using declarations must precede solutionCode; see
// wrapConcurrent below.

const NEW_LANGUAGES = ['go', 'csharp', 'typescript', 'cpp', 'rust', 'c'];

const LANGUAGE_IDS: Record<string, number> = {
    python: 100, // Python (3.12.5) — 71 is 3.8.1, too old for `list[int]`-style starter code annotations
    javascript: 63,
    java: 62,
    typescript: 101, // TypeScript 5.6.2
    cpp: 105,        // C++ (GCC 14.1.0)
    c: 103,          // C (GCC 14.1.0)
    csharp: 51,       // C# (Mono 6.6.0.161) — only version Judge0 offers
    rust: 108,        // Rust 1.85.0
    go: 107           // Go 1.23.5
};

export async function executeCode(code: string, language: string, testCases: any[]) {
    const languageId = LANGUAGE_IDS[language];
    const results = await Promise.all(
        testCases.map(async (testCase: any) => {
            const submitRes = await fetch(
                `${process.env.JUDGE0_API_URL}/submissions?base64_encoded=false&wait=true`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-RapidAPI-Key': process.env.JUDGE0_API_KEY!,
                        'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com'
                    },
                    body: JSON.stringify({
                        source_code: code,
                        language_id: languageId,
                        stdin: JSON.stringify(testCase.input),
                        cpu_time_limit: 5,
                        memory_limit: 128000
                    })
                }
            );
            const result = await submitRes.json();

            // Every wrapper (see wrapWithIO below) prints exactly one line at
            // the very end — the JSON-encoded return value — as its last act.
            // Anything printed before that (e.g. a user's own debug `print`/
            // `console.log` statements) shows up as earlier stdout lines, so
            // only the final non-blank line is the actual result; everything
            // above it is surfaced separately as consoleOutput instead of
            // corrupting the JSON parse the way it used to.
            const rawStdout = (result.stdout || '').replace(/\r\n/g, '\n');
            const stdoutLines = rawStdout.split('\n');
            while (stdoutLines.length && stdoutLines[stdoutLines.length - 1].trim() === '') stdoutLines.pop();
            const resultLine = stdoutLines.pop() || '';
            const consoleOutput = stdoutLines.join('\n');

            // Compare parsed JSON rather than raw stdout — different languages'
            // JSON serializers format output differently (e.g. Python's json.dumps
            // adds spaces after commas), so an exact string match against
            // Judge0's expected_output is unreliable across languages.
            const ran = result.status?.id === 3;
            let actual: any = undefined;
            let outputsMatch = false;
            if (ran) {
                try {
                    actual = JSON.parse(resultLine.trim());
                    outputsMatch = JSON.stringify(actual) === JSON.stringify(testCase.expectedOutput);
                } catch {
                    outputsMatch = false;
                }
            }

            // Non-3 statuses (compile error, runtime error, TLE, etc.) or output
            // that didn't parse as JSON both surface as a readable error string
            // instead of a bogus "actual output" — the results page shows this
            // in place of the output when present.
            const error = !ran
                ? [result.status?.description, result.compile_output, result.stderr].filter(Boolean).join(': ').trim() || 'Execution failed'
                : actual === undefined
                    ? `Unparseable output: ${resultLine.trim().slice(0, 200) || '(empty)'}`
                    : null;

            return {
                passed: ran && outputsMatch,
                time: parseFloat(result.time || '0'),
                output: actual,
                error,
                consoleOutput: consoleOutput || null
            };
        })
    );
    return results;
}

// Judge0's Java sandbox has no org.json (or any JSON library) on the classpath —
// every Java driver below embeds this dependency-free parser/serializer instead.
// It's what actually fixed Java execution: previously every Java submission
// failed to compile (missing org.json) and, separately, the old driver printed
// `result.toString()` which isn't valid JSON for arrays anyway.
const JAVA_JSON_HELPER = `import java.util.*;
import java.lang.reflect.*;

class Json {
    private final String s;
    private int i = 0;
    private Json(String s) { this.s = s; }

    static Object parse(String s) {
        Json p = new Json(s);
        return p.parseValue();
    }

    private void skipWs() { while (i < s.length() && Character.isWhitespace(s.charAt(i))) i++; }

    private Object parseValue() {
        skipWs();
        char c = s.charAt(i);
        if (c == '{') return parseObject();
        if (c == '[') return parseArray();
        if (c == '"') return parseString();
        if (c == 't') { i += 4; return Boolean.TRUE; }
        if (c == 'f') { i += 5; return Boolean.FALSE; }
        if (c == 'n') { i += 4; return null; }
        return parseNumber();
    }

    private Map<String,Object> parseObject() {
        Map<String,Object> m = new LinkedHashMap<>();
        i++; skipWs();
        if (s.charAt(i) == '}') { i++; return m; }
        while (true) {
            skipWs();
            String key = parseString();
            skipWs();
            i++;
            Object val = parseValue();
            m.put(key, val);
            skipWs();
            if (s.charAt(i) == ',') { i++; continue; }
            if (s.charAt(i) == '}') { i++; break; }
        }
        return m;
    }

    private List<Object> parseArray() {
        List<Object> list = new ArrayList<>();
        i++; skipWs();
        if (s.charAt(i) == ']') { i++; return list; }
        while (true) {
            list.add(parseValue());
            skipWs();
            if (s.charAt(i) == ',') { i++; continue; }
            if (s.charAt(i) == ']') { i++; break; }
        }
        return list;
    }

    private String parseString() {
        skipWs();
        i++;
        StringBuilder sb = new StringBuilder();
        while (s.charAt(i) != '"') {
            char c = s.charAt(i);
            if (c == '\\\\') {
                i++;
                char esc = s.charAt(i);
                if (esc == 'n') sb.append('\\n');
                else if (esc == 't') sb.append('\\t');
                else if (esc == 'r') sb.append('\\r');
                else if (esc == 'u') { sb.append((char) Integer.parseInt(s.substring(i+1, i+5), 16)); i += 4; }
                else sb.append(esc);
            } else {
                sb.append(c);
            }
            i++;
        }
        i++;
        return sb.toString();
    }

    private Object parseNumber() {
        int start = i;
        if (s.charAt(i) == '-') i++;
        while (i < s.length() && (Character.isDigit(s.charAt(i)) || s.charAt(i)=='.' || s.charAt(i)=='e' || s.charAt(i)=='E' || (s.charAt(i)=='+' && i>start) || (s.charAt(i)=='-' && i>start))) i++;
        String numStr = s.substring(start, i);
        if (numStr.contains(".") || numStr.contains("e") || numStr.contains("E")) return Double.parseDouble(numStr);
        try { return Long.parseLong(numStr); } catch (NumberFormatException e) { return Double.parseDouble(numStr); }
    }

    static String stringify(Object o) {
        if (o == null) return "null";
        if (o instanceof String) {
            StringBuilder sb = new StringBuilder("\\"");
            for (char c : ((String) o).toCharArray()) {
                if (c == '"' || c == '\\\\') sb.append('\\\\').append(c);
                else sb.append(c);
            }
            return sb.append('"').toString();
        }
        if (o instanceof Double || o instanceof Float) {
            double d = ((Number) o).doubleValue();
            if (d == Math.floor(d) && !Double.isInfinite(d)) return String.valueOf((long) d);
            return o.toString();
        }
        if (o instanceof Boolean || o instanceof Integer || o instanceof Long) return o.toString();
        if (o instanceof int[]) {
            int[] a = (int[]) o;
            StringBuilder sb = new StringBuilder("[");
            for (int i = 0; i < a.length; i++) { if (i > 0) sb.append(','); sb.append(a[i]); }
            return sb.append(']').toString();
        }
        if (o instanceof List) {
            List<?> l = (List<?>) o;
            StringBuilder sb = new StringBuilder("[");
            for (int i = 0; i < l.size(); i++) { if (i > 0) sb.append(','); sb.append(stringify(l.get(i))); }
            return sb.append(']').toString();
        }
        return o.toString();
    }
}`;

// ListNode/TreeNode array<->structure conversion helpers, one set per language.
// The ListNode/TreeNode *class* itself lives in the problem's starterCode (same
// convention already used for TreeNode in the Trees category) so it's declared
// exactly once — these are just the build/serialize functions around it.
const LIST_HELPERS_PY = `
def __build_list(arr):
    dummy = ListNode(0)
    cur = dummy
    for v in arr:
        cur.next = ListNode(v)
        cur = cur.next
    return dummy.next

def __list_to_array(node):
    arr = []
    while node:
        arr.append(node.val)
        node = node.next
    return arr
`;

const TREE_HELPERS_PY = `
def __build_tree(arr):
    if not arr or arr[0] is None:
        return None
    root = TreeNode(arr[0])
    queue = [root]
    i = 1
    while queue and i < len(arr):
        node = queue.pop(0)
        if i < len(arr) and arr[i] is not None:
            node.left = TreeNode(arr[i])
            queue.append(node.left)
        i += 1
        if i < len(arr) and arr[i] is not None:
            node.right = TreeNode(arr[i])
            queue.append(node.right)
        i += 1
    return root

def __tree_to_array(root):
    if not root:
        return []
    result = []
    queue = [root]
    while queue:
        node = queue.pop(0)
        if node:
            result.append(node.val)
            queue.append(node.left)
            queue.append(node.right)
        else:
            result.append(None)
    while result and result[-1] is None:
        result.pop()
    return result
`;

const LIST_HELPERS_JS = `
function __buildList(arr) {
    const dummy = new ListNode(0);
    let cur = dummy;
    for (const v of arr) { cur.next = new ListNode(v); cur = cur.next; }
    return dummy.next;
}
function __listToArray(node) {
    const arr = [];
    while (node) { arr.push(node.val); node = node.next; }
    return arr;
}
`;

// Graph-node helpers: converts between an adjList (array of neighbor-value
// arrays, 1-indexed to match node values 1..n) and a graph of Node objects
// with .val/.neighbors, matching the LeetCode "Clone Graph"-style input
// format. References Node, which the solution code itself defines (same
// convention as ListNode/TreeNode) rather than a wrapper-injected class.
const GRAPH_HELPERS_PY = `
def __build_graph(adjList):
    if not adjList:
        return None
    nodes = {i + 1: Node(i + 1) for i in range(len(adjList))}
    for i in range(len(adjList)):
        nodes[i + 1].neighbors = [nodes[v] for v in adjList[i]]
    return nodes[1]

def __graph_to_adj_list(node):
    if not node:
        return []
    visited = {}
    stack = [node]
    while stack:
        n = stack.pop()
        if n.val in visited:
            continue
        visited[n.val] = n
        for nb in n.neighbors:
            stack.append(nb)
    max_val = max(visited.keys())
    result = [[] for _ in range(max_val)]
    for val, nd in visited.items():
        result[val - 1] = [nb.val for nb in nd.neighbors]
    return result
`;

const TREE_HELPERS_JS = `
function __buildTree(arr) {
    if (!arr.length || arr[0] === null) return null;
    const root = new TreeNode(arr[0]);
    const queue = [root];
    let i = 1;
    while (queue.length && i < arr.length) {
        const node = queue.shift();
        if (i < arr.length && arr[i] !== null) { node.left = new TreeNode(arr[i]); queue.push(node.left); }
        i++;
        if (i < arr.length && arr[i] !== null) { node.right = new TreeNode(arr[i]); queue.push(node.right); }
        i++;
    }
    return root;
}
function __treeToArray(root) {
    const result = [];
    if (!root) return result;
    const queue = [root];
    while (queue.length) {
        const node = queue.shift();
        if (node) { result.push(node.val); queue.push(node.left); queue.push(node.right); }
        else result.push(null);
    }
    while (result.length && result[result.length - 1] === null) result.pop();
    return result;
}
`;

const GRAPH_HELPERS_JS = `
function __buildGraph(adjList) {
    if (!adjList.length) return null;
    const nodes = {};
    for (let i = 0; i < adjList.length; i++) nodes[i + 1] = new Node(i + 1);
    for (let i = 0; i < adjList.length; i++) nodes[i + 1].neighbors = adjList[i].map(v => nodes[v]);
    return nodes[1];
}
function __graphToAdjList(node) {
    if (!node) return [];
    const visited = new Map();
    const stack = [node];
    while (stack.length) {
        const n = stack.pop();
        if (visited.has(n.val)) continue;
        visited.set(n.val, n);
        for (const nb of n.neighbors) stack.push(nb);
    }
    const maxVal = Math.max(...visited.keys());
    const result = Array.from({ length: maxVal }, () => []);
    for (const [val, nd] of visited) result[val - 1] = nd.neighbors.map(nb => nb.val);
    return result;
}
`;

const LIST_HELPERS_JAVA = `
    static ListNode __buildList(List<Object> arr) {
        ListNode dummy = new ListNode(0);
        ListNode cur = dummy;
        for (Object v : arr) { cur.next = new ListNode(((Number) v).intValue()); cur = cur.next; }
        return dummy.next;
    }
    static List<Object> __listToArray(ListNode node) {
        List<Object> arr = new ArrayList<>();
        while (node != null) { arr.add(node.val); node = node.next; }
        return arr;
    }`;

const TREE_HELPERS_JAVA = `
    static TreeNode __buildTree(List<Object> arr) {
        if (arr.isEmpty() || arr.get(0) == null) return null;
        TreeNode root = new TreeNode(((Number) arr.get(0)).intValue());
        Deque<TreeNode> queue = new ArrayDeque<>();
        queue.add(root);
        int i = 1;
        while (!queue.isEmpty() && i < arr.size()) {
            TreeNode node = queue.poll();
            if (i < arr.size() && arr.get(i) != null) { node.left = new TreeNode(((Number) arr.get(i)).intValue()); queue.add(node.left); }
            i++;
            if (i < arr.size() && arr.get(i) != null) { node.right = new TreeNode(((Number) arr.get(i)).intValue()); queue.add(node.right); }
            i++;
        }
        return root;
    }
    static List<Object> __treeToArray(TreeNode root) {
        List<Object> result = new ArrayList<>();
        if (root == null) return result;
        Deque<TreeNode> queue = new ArrayDeque<>();
        queue.add(root);
        while (!queue.isEmpty()) {
            TreeNode node = queue.poll();
            if (node != null) { result.add(node.val); queue.add(node.left); queue.add(node.right); }
            else result.add(null);
        }
        while (!result.isEmpty() && result.get(result.size() - 1) == null) result.remove(result.size() - 1);
        return result;
    }`;

const GRAPH_HELPERS_JAVA = `
    static Node __buildGraph(List<Object> adjList) {
        if (adjList.isEmpty()) return null;
        Map<Integer, Node> nodes = new HashMap<>();
        for (int i = 0; i < adjList.size(); i++) nodes.put(i + 1, new Node(i + 1));
        for (int i = 0; i < adjList.size(); i++) {
            @SuppressWarnings("unchecked")
            List<Object> raw = (List<Object>) adjList.get(i);
            List<Node> neighbors = new ArrayList<>();
            for (Object v : raw) neighbors.add(nodes.get(((Number) v).intValue()));
            nodes.get(i + 1).neighbors = neighbors;
        }
        return nodes.get(1);
    }
    static List<Object> __graphToAdjList(Node node) {
        List<Object> result = new ArrayList<>();
        if (node == null) return result;
        Map<Integer, Node> visited = new LinkedHashMap<>();
        Deque<Node> stack = new ArrayDeque<>();
        stack.push(node);
        while (!stack.isEmpty()) {
            Node n = stack.pop();
            if (visited.containsKey(n.val)) continue;
            visited.put(n.val, n);
            for (Node nb : n.neighbors) stack.push(nb);
        }
        int maxVal = Collections.max(visited.keySet());
        for (int i = 0; i < maxVal; i++) result.add(new ArrayList<>());
        for (Map.Entry<Integer, Node> e : visited.entrySet()) {
            List<Object> nbVals = new ArrayList<>();
            for (Node nb : e.getValue().neighbors) nbVals.add(nb.val);
            result.set(e.getKey() - 1, nbVals);
        }
        return result;
    }`;

function toCamelCase(name: string): string {
    return name.replace(/_([a-z])/g, (_: string, l: string) => l.toUpperCase());
}

// Java argument coercion + reflective invocation, shared by wrapFunction and
// wrapMultiCall. Necessary because e.g. `new Solution().twoSum(data.get("nums"), ...)`
// does not compile — data.get() is statically typed Object, and Java requires an
// exact/assignable type match at compile time (no implicit Object -> int[] cast).
// Reflection sidesteps this: discover each parameter's real type at runtime and
// coerce the parsed JSON value to match before invoking.
const JAVA_INVOKE_HELPER = `
class Invoker {
    @SuppressWarnings("unchecked")
    static Object convertOne(Object raw, Class<?> t) {
        if (raw == null) return null;
        if (t == int.class || t == Integer.class) return ((Number) raw).intValue();
        if (t == long.class || t == Long.class) return ((Number) raw).longValue();
        if (t == double.class || t == Double.class) return ((Number) raw).doubleValue();
        if (t == boolean.class || t == Boolean.class) return raw;
        if (t == String.class) return raw;
        if (t == char.class || t == Character.class) return ((String) raw).charAt(0);
        if (t == int[].class) {
            List<Object> a = (List<Object>) raw;
            int[] r = new int[a.size()];
            for (int j = 0; j < a.size(); j++) r[j] = ((Number) a.get(j)).intValue();
            return r;
        }
        if (t == int[][].class) {
            List<Object> a = (List<Object>) raw;
            int[][] r = new int[a.size()][];
            for (int j = 0; j < a.size(); j++) r[j] = (int[]) convertOne(a.get(j), int[].class);
            return r;
        }
        if (t == String[].class) {
            List<Object> a = (List<Object>) raw;
            String[] r = new String[a.size()];
            for (int j = 0; j < a.size(); j++) r[j] = (String) a.get(j);
            return r;
        }
        if (t == char[].class) {
            List<Object> a = (List<Object>) raw;
            char[] r = new char[a.size()];
            for (int j = 0; j < a.size(); j++) r[j] = ((String) a.get(j)).charAt(0);
            return r;
        }
        // Already a domain object (e.g. a pre-built ListNode/TreeNode) or a List
        // that can be passed as-is (generics are erased at runtime) — pass through.
        return raw;
    }

    static Object[] convertArgs(List<Object> arr, Class<?>[] paramTypes) {
        Object[] out = new Object[paramTypes.length];
        for (int i = 0; i < paramTypes.length; i++) out[i] = convertOne(arr.get(i), paramTypes[i]);
        return out;
    }

    static Object call(Object obj, Class<?> clazz, String methodName, List<Object> rawArgs) throws Exception {
        Method target = null;
        for (Method m : clazz.getMethods()) {
            if (m.getName().equals(methodName)) { target = m; break; }
        }
        return target.invoke(obj, convertArgs(rawArgs, target.getParameterTypes()));
    }
}`;

function wrapFunction(solutionCode: string, language: string, problem: any): string {
    const funcName = problem.functionName;
    const sampleInput = problem.testCases[0]?.input || {};
    const inputKeys = Object.keys(sampleInput);
    const listParams: string[] = problem.listNodeParams || [];
    const treeParams: string[] = problem.treeNodeParams || [];
    const graphParams: string[] = problem.graphNodeParams || [];

    if (language === 'python') {
        const dataArgs = inputKeys.map(k => {
            if (listParams.includes(k)) return `__build_list(data["${k}"])`;
            if (treeParams.includes(k)) return `__build_tree(data["${k}"])`;
            if (graphParams.includes(k)) return `__build_graph(data["${k}"])`;
            return `data["${k}"]`;
        }).join(', ');
        const helpers = (listParams.length || problem.returnsListNode ? LIST_HELPERS_PY : '') + (treeParams.length || problem.returnsTreeNode ? TREE_HELPERS_PY : '') + (graphParams.length || problem.returnsGraphNode ? GRAPH_HELPERS_PY : '');
        const resultLine = problem.returnsListNode
            ? `result = __list_to_array(${funcName}(${dataArgs}))`
            : problem.returnsTreeNode
                ? `result = __tree_to_array(${funcName}(${dataArgs}))`
                : problem.returnsGraphNode
                    ? `result = __graph_to_adj_list(${funcName}(${dataArgs}))`
                    : `result = ${funcName}(${dataArgs})`;
        return `import json
import sys
${helpers}
${solutionCode}

if __name__ == "__main__":
    data = json.loads(sys.stdin.read())
    ${resultLine}
    print(json.dumps(result, separators=(",", ":")))`;
    }

    if (language === 'javascript') {
        const camelName = toCamelCase(funcName);
        const dataArgs = inputKeys.map(k => {
            if (listParams.includes(k)) return `__buildList(data.${k})`;
            if (treeParams.includes(k)) return `__buildTree(data.${k})`;
            if (graphParams.includes(k)) return `__buildGraph(data.${k})`;
            return `data.${k}`;
        }).join(', ');
        const helpers = (listParams.length || problem.returnsListNode ? LIST_HELPERS_JS : '') + (treeParams.length || problem.returnsTreeNode ? TREE_HELPERS_JS : '') + (graphParams.length || problem.returnsGraphNode ? GRAPH_HELPERS_JS : '');
        const resultLine = problem.returnsListNode
            ? `const result = __listToArray(${camelName}(${dataArgs}));`
            : problem.returnsTreeNode
                ? `const result = __treeToArray(${camelName}(${dataArgs}));`
                : problem.returnsGraphNode
                    ? `const result = __graphToAdjList(${camelName}(${dataArgs}));`
                    : `const result = ${camelName}(${dataArgs});`;
        return `${helpers}
${solutionCode}

const chunks = [];
process.stdin.on('data', chunk => chunks.push(chunk));
process.stdin.on('end', () => {
    const data = JSON.parse(chunks.join(''));
    ${resultLine}
    console.log(JSON.stringify(result));
});`;
    }

    if (language === 'java') {
        const argBuilders = inputKeys.map(k => {
            if (listParams.includes(k)) return `__args.add(__buildList((List<Object>) data.get("${k}")));`;
            if (treeParams.includes(k)) return `__args.add(__buildTree((List<Object>) data.get("${k}")));`;
            if (graphParams.includes(k)) return `__args.add(__buildGraph((List<Object>) data.get("${k}")));`;
            return `__args.add(data.get("${k}"));`;
        }).join('\n        ');
        const helpers = (listParams.length || problem.returnsListNode ? LIST_HELPERS_JAVA : '') + (treeParams.length || problem.returnsTreeNode ? TREE_HELPERS_JAVA : '') + (graphParams.length || problem.returnsGraphNode ? GRAPH_HELPERS_JAVA : '');
        // Java methods follow the camelCase convention (per starter code), while
        // problem.functionName is stored snake_case (shared with Python) — convert
        // before the reflective lookup, same as the JS branch already does.
        const invokeExpr = `Invoker.call(new Solution(), Solution.class, "${toCamelCase(funcName)}", __args)`;
        const resultLine = problem.returnsListNode
            ? `Object result = __listToArray((ListNode) ${invokeExpr});`
            : problem.returnsTreeNode
                ? `Object result = __treeToArray((TreeNode) ${invokeExpr});`
                : problem.returnsGraphNode
                    ? `Object result = __graphToAdjList((Node) ${invokeExpr});`
                    : `Object result = ${invokeExpr};`;
        // solutionCode already contains its own top-level `class Solution { ... }`
        // (per the existing starter-code convention) — it must NOT be nested
        // inside another class of the same name, so Main stays separate. Args are
        // invoked reflectively (via Invoker) rather than directly, since a plain
        // `data.get("nums")` is statically typed Object and won't compile against
        // a method expecting e.g. int[] without an explicit, per-problem cast.
        return `${JAVA_JSON_HELPER}
${JAVA_INVOKE_HELPER}

${solutionCode}

public class Main {
    ${helpers}

    public static void main(String[] args) throws Exception {
        Scanner scanner = new Scanner(System.in);
        String input = scanner.useDelimiter("\\\\A").next();
        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) Json.parse(input);
        List<Object> __args = new ArrayList<>();
        ${argBuilders}
        ${resultLine}
        System.out.println(Json.stringify(result));
    }
}`;
    }

    if (language === 'go') return wrapFunctionGo(solutionCode, problem);
    if (language === 'csharp') return wrapFunctionCSharp(solutionCode, problem);
    if (language === 'typescript') return wrapFunctionTypeScript(solutionCode, problem);
    if (language === 'cpp') return wrapFunctionCpp(solutionCode, problem);
    if (language === 'rust') return wrapFunctionRust(solutionCode, problem);
    if (language === 'c') return wrapFunctionC(solutionCode, problem);

    return solutionCode;
}

// Multi-call harness: instantiates a class (named functionName) once, then calls
// a sequence of methods on it. testCase.input looks like:
//   { operations: ['MyQueue','push','push','peek'], args: [[],[1],[2],[]] }
// operations[0]/args[0] are the constructor; expectedOutput is the parallel
// array of return values (null for the constructor and void methods) — this is
// the same convention LeetCode itself uses for these "design" problems.
function wrapMultiCall(solutionCode: string, language: string, problem: any): string {
    const funcName = problem.functionName;

    if (language === 'python') {
        return `import json
import sys
import re

def __to_snake(name):
    s1 = re.sub('(.)([A-Z][a-z]+)', r'\\1_\\2', name)
    return re.sub('([a-z0-9])([A-Z])', r'\\1_\\2', s1).lower()

${solutionCode}

if __name__ == "__main__":
    data = json.loads(sys.stdin.read())
    operations = data["operations"]
    args = data["args"]
    results = []
    obj = None
    for i in range(len(operations)):
        call_args = args[i]
        if i == 0:
            obj = ${funcName}(*call_args)
            results.append(None)
        else:
            method = getattr(obj, __to_snake(operations[i]))
            results.append(method(*call_args))
    print(json.dumps(results, separators=(",", ":")))`;
    }

    if (language === 'javascript') {
        return `${solutionCode}

const chunks = [];
process.stdin.on('data', chunk => chunks.push(chunk));
process.stdin.on('end', () => {
    const data = JSON.parse(chunks.join(''));
    const operations = data.operations;
    const args = data.args;
    const results = [];
    let obj = null;
    for (let i = 0; i < operations.length; i++) {
        if (i === 0) {
            obj = new ${funcName}(...args[i]);
            results.push(null);
        } else {
            results.push(obj[operations[i]](...args[i]));
        }
    }
    console.log(JSON.stringify(results));
});`;
    }

    if (language === 'java') {
        // solutionCode defines its own top-level class (named functionName), so
        // it stays outside Main rather than nested inside it. Argument coercion
        // reuses the shared Invoker (see wrapFunction) instead of duplicating it.
        return `${JAVA_JSON_HELPER}
${JAVA_INVOKE_HELPER}

${solutionCode}

public class Main {
    @SuppressWarnings("unchecked")
    public static void main(String[] args) throws Exception {
        Scanner scanner = new Scanner(System.in);
        String input = scanner.useDelimiter("\\\\A").next();
        Map<String, Object> data = (Map<String, Object>) Json.parse(input);
        List<Object> operations = (List<Object>) data.get("operations");
        List<Object> argsList = (List<Object>) data.get("args");
        List<Object> results = new ArrayList<>();
        Object obj = null;
        Class<?> clazz = Class.forName((String) operations.get(0));
        for (int i = 0; i < operations.size(); i++) {
            List<Object> callArgs = (List<Object>) argsList.get(i);
            if (i == 0) {
                Constructor<?> ctor = clazz.getConstructors()[0];
                obj = ctor.newInstance(Invoker.convertArgs(callArgs, ctor.getParameterTypes()));
                results.add(null);
            } else {
                String methodName = (String) operations.get(i);
                results.add(Invoker.call(obj, clazz, methodName, callArgs));
            }
        }
        System.out.println(Json.stringify(results));
    }
}`;
    }

    if (language === 'go') return wrapMultiCallGo(solutionCode, problem);
    if (language === 'csharp') return wrapMultiCallCSharp(solutionCode, problem);
    if (language === 'typescript') return wrapMultiCallTypeScript(solutionCode, problem);
    if (language === 'cpp') return wrapMultiCallCpp(solutionCode, problem);
    if (language === 'rust') return wrapMultiCallRust(solutionCode, problem);
    if (language === 'c') return wrapMultiCallC(solutionCode, problem);

    return solutionCode;
}

// Interactive: splices problem.customDriver (a hand-written callback definition,
// e.g. a `guess(num)` function closing over a secret read from stdin) between
// the JSON parsing and the user's own solutionCode, so the user's function can
// call it exactly like the real LeetCode "interactive problem" judge callback.
function wrapInteractive(solutionCode: string, language: string, problem: any): string {
    const funcName = problem.functionName;
    const driver = problem.customDriver?.[language] || '';
    const sampleInput = problem.testCases[0]?.input || {};
    const inputKeys = Object.keys(sampleInput).filter(k => !(problem.interactiveSecretKeys || []).includes(k));

    if (language === 'python') {
        const dataArgs = inputKeys.map(k => `data["${k}"]`).join(', ');
        return `import json
import sys

${driver}

${solutionCode}

if __name__ == "__main__":
    data = json.loads(sys.stdin.read())
    result = ${funcName}(${dataArgs})
    print(json.dumps(result, separators=(",", ":")))`;
    }

    if (language === 'javascript') {
        const dataArgs = inputKeys.map(k => `data.${k}`).join(', ');
        return `const chunks = [];
process.stdin.on('data', chunk => chunks.push(chunk));
process.stdin.on('end', () => {
    const data = JSON.parse(chunks.join(''));

    ${driver}

    ${solutionCode}

    const result = ${toCamelCase(funcName)}(${dataArgs});
    console.log(JSON.stringify(result));
});`;
    }

    if (language === 'java') {
        // customDriver.java defines a top-level `class Judge { static Map<String,Object>
        // data; static <ret> <name>(...) {...} }` — solutionCode's Solution class calls
        // it as `Judge.methodName(...)`, matching real LeetCode's interactive-problem
        // convention (there it's inheritance from a judge base class; a qualified
        // static call is the same idea without the nested-class complications).
        const argBuilders = inputKeys.map(k => `__args.add(data.get("${k}"));`).join('\n        ');
        return `${JAVA_JSON_HELPER}
${JAVA_INVOKE_HELPER}

${driver}

${solutionCode}

public class Main {
    @SuppressWarnings("unchecked")
    public static void main(String[] args) throws Exception {
        Scanner scanner = new Scanner(System.in);
        String input = scanner.useDelimiter("\\\\A").next();
        Map<String, Object> data = (Map<String, Object>) Json.parse(input);
        Judge.data = data;
        List<Object> __args = new ArrayList<>();
        ${argBuilders}
        Object result = Invoker.call(new Solution(), Solution.class, "${toCamelCase(funcName)}", __args);
        System.out.println(Json.stringify(result));
    }
}`;
    }

    if (language === 'go') return wrapInteractiveGo(solutionCode, driver, problem);
    if (language === 'csharp') return wrapInteractiveCSharp(solutionCode, driver, problem);
    if (language === 'typescript') return wrapInteractiveTypeScript(solutionCode, driver, problem);
    if (language === 'cpp') return wrapInteractiveCpp(solutionCode, driver, problem);
    if (language === 'rust') return wrapInteractiveRust(solutionCode, driver, problem);
    if (language === 'c') return wrapInteractiveC(solutionCode, driver, problem);

    return solutionCode;
}

// Concurrency: problem.customDriver owns the entire orchestration (thread
// creation, synchronization, output collection, printing) since that varies
// per problem — solutionCode only needs to supply the class being tested.
function wrapConcurrent(solutionCode: string, language: string, problem: any): string {
    const driver = problem.customDriver?.[language] || '';

    if (language === 'python') {
        return `import json
import sys
import threading

${solutionCode}

${driver}`;
    }

    if (language === 'javascript') {
        return `${solutionCode}

${driver}`;
    }

    if (language === 'java') {
        // customDriver.java is the entire `public class Main { public static void
        // main(...) {...} }` (thread creation, joins, printing) — it has full
        // control since orchestration varies per problem. solutionCode's class
        // stays top-level/un-nested, same reasoning as the other execution types.
        return `${JAVA_JSON_HELPER}

${solutionCode}

${driver}`;
    }

    // Go and C# both require package/using declarations to precede every
    // other top-level item in the file, so solutionCode can't simply follow
    // the driver text the way it does for every other language here — the
    // driver instead contains a {{SOLUTION}} placeholder marking where it goes.
    if (language === 'go' || language === 'csharp') {
        return driver.replace('{{SOLUTION}}', solutionCode);
    }

    if (language === 'typescript') {
        return `/// <reference lib="es2017" />
declare const process: any;

${solutionCode}

${driver}`;
    }

    if (language === 'rust') {
        return `${solutionCode}

${driver}`;
    }

    return solutionCode;
}

export function wrapWithIO(solutionCode: string, language: string, problem: any): string {
    const executionType = problem.executionType || 'function';
    if (executionType === 'multi-call') return wrapMultiCall(solutionCode, language, problem);
    if (executionType === 'interactive') return wrapInteractive(solutionCode, language, problem);
    if (executionType === 'concurrent') return wrapConcurrent(solutionCode, language, problem);
    return wrapFunction(solutionCode, language, problem);
}
