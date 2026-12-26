import { readFileSync } from "node:fs";
import { type Plugin, parseAst } from "vite";

/** What a file declares at its top, and what each piece of it needs of that. */
interface Piece {
  readonly name: string;
  readonly start: number;
  readonly end: number;
}

interface SyntaxNode {
  readonly type: string;
  readonly start: number;
  readonly end: number;
  readonly [key: string]: unknown;
}
const isNode = (value: unknown): value is SyntaxNode =>
  typeof (value as SyntaxNode | null)?.type === "string";

function* inside(node: SyntaxNode): Generator<SyntaxNode> {
  yield node;
  for (const value of Object.values(node)) {
    for (const one of Array.isArray(value) ? value : [value]) if (isNode(one)) yield* inside(one);
  }
}
const nameOf = (node: unknown): string => (node as { name?: string } | null)?.name ?? "";

/** The names that are declared at the top of a file. */
function declared(body: readonly SyntaxNode[]): readonly Piece[] {
  return body.flatMap((node) => {
    const { start, end } = node;
    const declaration = (node.type.startsWith("Export") ? node.declaration : node) as SyntaxNode;
    if (!isNode(declaration)) return [];
    if (declaration.type === "VariableDeclaration") {
      return (declaration.declarations as SyntaxNode[]).map(({ id }) => ({
        name: nameOf(id),
        start,
        end,
      }));
    }
    return declaration.type === "ImportDeclaration"
      ? []
      : [{ name: nameOf(declaration.id), start, end }];
  });
}

/** Moves lines to the left, as far as all of them go. */
function outdent(text: string): string {
  const lines = text.split("\n");
  const rooms = lines.slice(1).flatMap((line) => (line.trim() ? [line.search(/\S/)] : []));
  const room = Math.min(...rooms, Number.MAX_SAFE_INTEGER);
  return lines.map((line, index) => (index > 0 ? line.slice(room) : line)).join("\n");
}

/** The code of each example of a component: what it is, and what it needs of the file around it. */
export function codeOf(file: string, text: string): readonly string[] {
  const { body } = parseAst(text, { lang: "tsx" }) as unknown as { body: SyntaxNode[] };
  const tops = declared(body);
  const list = body.flatMap((node) =>
    [...inside(node)].filter(
      (one) => one.type === "VariableDeclarator" && nameOf(one.id) === "examples",
    ),
  )[0];
  const { elements } = (list?.init ?? {}) as { elements?: SyntaxNode[] };
  if (!elements) throw new Error(`${file} has no list of examples`);

  const neededBy = (from: SyntaxNode | Piece): readonly Piece[] => {
    const names = new Set<string>();
    for (const node of body) {
      for (const one of inside(node)) {
        if (one.start < from.start || one.end > from.end) continue;
        if (/^(JSX)?Identifier$/.test(one.type)) names.add(nameOf(one));
      }
    }
    return tops.filter(({ name, start }) => names.has(name) && start !== from.start);
  };
  return elements.map((element) => {
    const shown = (element.properties as SyntaxNode[]).find(({ key }) => nameOf(key) === "Show")
      ?.value as SyntaxNode;
    const start = tops.find(({ name }) => shown.type === "Identifier" && name === nameOf(shown));
    const needed = new Map<number, Piece>();
    const queue: (SyntaxNode | Piece)[] = [start ?? shown];
    for (let one = queue.pop(); one; one = queue.pop()) {
      for (const piece of neededBy(one)) {
        if (needed.has(piece.start)) continue;
        needed.set(piece.start, piece);
        queue.push(piece);
      }
    }
    if (start) needed.set(start.start, start);
    const pieces = [...needed.values()]
      .sort((one, other) => one.start - other.start)
      .map((piece) => text.slice(piece.start, piece.end));
    if (!start) {
      const { type, start: from, end } = isNode(shown.body) ? shown.body : shown;
      const code = text.slice(from, end);
      // `() => (<Button />)` is the button.
      pieces.push(type === "BlockStatement" ? code : code.replace(/^\(\s*|\s*\)$/g, ""));
    }
    return pieces.map(outdent).join("\n\n");
  });
}

const served = ["fetch", "WebSocket", "EventSource", "XMLHttpRequest", "localStorage"];

/**
 * The examples of the components. `button.tsx?code` is the code of each, to be read. Those of the
 * documentation get the server of `src/docs/server.ts` instead of one that is not there.
 */
export function examples(site: string): Plugin {
  return {
    name: "examples",
    enforce: "pre",
    load: {
      filter: { id: /\/src\/components\/[\w-]+\.tsx\?code$/ },
      handler(id) {
        const [file = ""] = id.split("?");
        this.addWatchFile(file);
        const code = codeOf(file, readFileSync(file, "utf8"));
        return { code: `export default ${JSON.stringify(code)};`, moduleType: "js" };
      },
    },
    transform: {
      filter: { id: /\/docs\.generated\/[\w-]+\.tsx$/ },
      handler(code) {
        const names = served.filter((name) => new RegExp(`(?<![.\\w])${name}\\b`).test(code));
        if (names.length === 0) return;
        return `import { ${names.join(", ")} } from "${site}src/docs/server.ts";\n${code}`;
      },
    },
  };
}
