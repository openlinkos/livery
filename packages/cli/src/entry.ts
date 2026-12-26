// Finds where a product is rendered, and puts something around it.
import { existsSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { type CallExpression, type JSXElement, type Program, Visitor } from "oxc-parser";
import { settingsFile } from "./project.ts";
import { exitCode, Stop } from "./result.ts";
import {
  type Edit,
  edited,
  handwritingOf,
  importing,
  importsIn,
  isElement,
  parse,
} from "./source.ts";

/** The script that `index.html` starts. */
export function entryIn(root: string): string | undefined {
  const page = join(root, "index.html");
  if (!existsSync(page)) return undefined;
  const html = readFileSync(page, "utf8").replace(/<!--[\s\S]*?-->/g, "");
  const scripts = [...html.matchAll(/<script\b[^>]*>/g)]
    .filter(([tag]) => /type\s*=\s*["']?module/.test(tag))
    .flatMap(([tag]) => /\bsrc\s*=\s*["']([^"']+)["']/.exec(tag)?.[1] ?? [])
    .map((source) => posix.normalize(source.replace(/^\.?\//, "").replace(/\?.*$/, "")))
    .filter((file) => existsSync(join(root, file)));
  return scripts[0];
}

/** What `createRoot(…).render(…)` or `hydrateRoot(…, …)` is given. */
export function renderedIn(program: Program): JSXElement | undefined {
  const called = ({ callee }: CallExpression) => {
    if (callee.type === "Identifier") return callee.name;
    if (callee.type !== "MemberExpression" || callee.computed) return undefined;
    return callee.property.type === "Identifier" ? callee.property.name : undefined;
  };
  let hasRoot = false;
  const found: JSXElement[] = [];
  new Visitor({
    CallExpression(node) {
      const [first, second] = node.arguments;
      const name = called(node);
      if (name === "createRoot") hasRoot = true;
      if (name === "hydrateRoot" && isElement(second)) {
        hasRoot = true;
        found.push(second);
      }
      if (name === "render" && isElement(first)) found.push(first);
    },
  }).visit(program);
  return hasRoot && found.length === 1 ? found[0] : undefined;
}

const nameOfTag = (code: string, { openingElement: { name } }: JSXElement) =>
  code.slice(name.start, name.end);

interface Place {
  readonly start: number;
  readonly end: number;
}

/** Where the project's own elements begin. `<StrictMode>` and a router stay around them. */
function contentOf(code: string, element: JSXElement, routers: ReadonlySet<string>): Place {
  const name = nameOfTag(code, element);
  if (!/^(React\.)?StrictMode$/.test(name) && !routers.has(name)) return element;
  const inside = element.children.filter(
    (child) => child.type !== "JSXText" || child.value.trim() !== "",
  );
  const [first, last] = [inside[0], inside.at(-1)];
  if (!first || !last) return element;
  if (first === last && first.type === "JSXElement") return contentOf(code, first, routers);
  return { start: first.start, end: last.end };
}

const routerParts = new Set(["BrowserRouter", "HashRouter"]);

/** The routers of React Router in a file, by the package that they come from. */
function routersIn(program: Program) {
  const names = new Map<string, string>();
  for (const { source, specifiers } of importsIn(program)) {
    if (!/^react-router(-dom)?$/.test(source.value)) continue;
    for (const { local } of specifiers) {
      if (routerParts.has(local.name)) names.set(local.name, source.value);
    }
  }
  return names;
}

export const cannotWrap = (file: string) =>
  new Stop(
    `${file} does not have one createRoot(…).render(<…>) or hydrateRoot(…, <…>) with the elements in it.
Name the file that does with --entry <file>, or put <Appearance> around the product yourself and call
this again`,
  );

export interface Wrapped {
  readonly code: string;
  /** The package of the router that stands around it, whose `useNavigate` works inside. */
  readonly router?: string;
}

/** The code with `<Appearance>` around what is rendered, and with the import. */
export function wrapped(file: string, code: string, component: string, from: string): Wrapped {
  const { program, errors } = parse(file, code);
  if (errors[0]) throw new Stop(`${file}: ${errors[0].message}`, exitCode.failed);
  const element = renderedIn(program);
  if (!element) throw cannotWrap(file);
  const routers = routersIn(program);
  const { start, end } = contentOf(code, element, new Set(routers.keys()));
  const around = code.slice(element.start, start).matchAll(/<(\w+)/g);
  const router = [...around].map(([, name = ""]) => routers.get(name)).find(Boolean);
  const text = code.slice(start, end);
  const lineStart = code.lastIndexOf("\n", start - 1) + 1;
  const before = code.slice(lineStart, start);
  const step = /^\t/m.test(code) ? "\t" : (/^( {2,8})\S/m.exec(code)?.[1] ?? "  ");
  let edit: Edit;
  if (/^\s*$/.test(before)) {
    const inner = text.replaceAll("\n", `\n${step}`);
    const now = `<${component}>\n${before}${step}${inner}\n${before}</${component}>`;
    edit = { start, end, text: now };
  } else {
    edit = { start, end, text: `<${component}>${text}</${component}>` };
  }
  const now = edited(code, [edit, ...importing(program, code, [component], from)]);
  return { code: now, ...(router && { router }) };
}

/** `./Appearance`, or `./Appearance.tsx` where the project writes the ends of files. */
export function pathAsWritten(code: string, name: string, end: string): string {
  const writesEnds = /from\s+["']\.[^"']*\.[jt]sx?["']/.test(code);
  return `./${name}${writesEnds ? end : ""}`;
}

/** The addresses that the routes of the project name in full, and those with a part that varies. */
export function routesIn(files: readonly string[], read: (file: string) => string) {
  const paths = files.flatMap((file) => {
    const code = read(file);
    if (!/react-router|@tanstack\/react-router|wouter/.test(code)) return [];
    return [...code.matchAll(/\bpath\s*[=:]\s*\{?\s*["'`](\/[^"'`]*)["'`]/g)].map(
      ([, path = ""]) => path,
    );
  });
  const varies = (path: string) => /[:*$]/.test(path);
  return {
    pages: [...new Set(["/", ...paths.filter((path) => !varies(path))])],
    open: [...new Set(paths.filter(varies))],
  };
}

export const settingsText = (pages: readonly string[], check: string) =>
  `${JSON.stringify({ pages, check: [check] }, null, 2)}\n`;
export { settingsFile };

// In a variable, so that nobody takes the line in the text below for an import of this package.
const react = "react";

/** The component that puts the style around the product. */
export function appearanceCode({
  style,
  brand,
  router,
  typescript,
  like,
}: {
  readonly style: string;
  readonly brand: boolean;
  /** The package with the `useNavigate` that links within the product go through. */
  readonly router?: string | undefined;
  readonly typescript: boolean;
  /** Code of the project, for its quotation marks and semicolons. */
  readonly like: string;
}): string {
  const from = "@openlinkos/livery";
  const props = typescript ? "{ children }: { children: ReactNode }" : "{ children }";
  return handwritingOf(like)(`import "${from}/base.css";
import "${style}/style.css";
${brand ? 'import "./brand.css";\n' : ""}import { LiveryProvider } from "${from}";
import { style } from "${style}";
${typescript ? `import type { ReactNode } from "${react}";\n` : ""}${
  router ? `import { useNavigate } from "${router}";\n` : ""
}
export function Appearance(${props}) {
${router ? "  const navigate = useNavigate();\n" : ""}  return (
    <LiveryProvider style={style} mode="system"${router ? " navigate={navigate}" : ""}>
      {children}
    </LiveryProvider>
  );
}
`);
}
