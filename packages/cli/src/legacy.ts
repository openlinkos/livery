// Moves the CSS that a project had before into the layer that Livery keeps for it, so that its reset
// does not take the room out of every component. docs/spec/moving-a-product.md says why.
import { livery } from "./project.ts";

export const legacyLayer = "livery.legacy";
const order = `@import "${livery}/layers.css";`;

/** What Tailwind reads itself. It has to stand outside of every block. */
const directives =
  /^@(theme|plugin|config|source|utility|custom-variant|reference|tailwind)(?![\w-])/;

interface Statement {
  readonly start: number;
  readonly end: number;
  /** Without the comments before it. */
  readonly text: string;
}

/** The rules of a sheet that stand in no other rule, with where they stand. */
export function statementsIn(css: string): readonly Statement[] {
  const found: Statement[] = [];
  let depth = 0;
  let start = -1;
  const end = (at: number) => {
    if (start >= 0) found.push({ start, end: at, text: css.slice(start, at) });
    start = -1;
  };
  for (let at = 0; at < css.length; at += 1) {
    const sign = css[at] ?? "";
    if (sign === "/" && css[at + 1] === "*") {
      const close = css.indexOf("*/", at + 2);
      at = close < 0 ? css.length : close + 1;
      continue;
    }
    if (/\s/.test(sign)) continue;
    if (start < 0) start = at;
    if (sign === "\\") at += 1;
    else if (sign === '"' || sign === "'") {
      at += 1;
      while (at < css.length && css[at] !== sign) at += css[at] === "\\" ? 2 : 1;
    } else if (/^url\(\s*[^"'\s]/i.test(css.slice(at, at + 12))) {
      // An address without quotation marks may have a semicolon in it.
      at = Math.max(at, css.indexOf(")", at));
    } else if (sign === "{") depth += 1;
    else if (sign === "}") {
      depth -= 1;
      if (depth <= 0) {
        depth = 0;
        end(at + 1);
      }
    } else if (sign === ";" && depth === 0) end(at + 1);
  }
  end(css.trimEnd().length);
  return found;
}

const importRule =
  /^@import\s+(?<from>url\([^)]*\)|"[^"]*"|'[^']*')(?:\s*(?:layer\((?<inside>[^)]+)\)|layer\b(?!\()))?/i;

/** `@import "a.css" print` keeps its condition, and one with a layer gets that inside of the old one. */
export const importInLayer = (rule: string) =>
  rule.replace(importRule, (_, from: string, inside: string | undefined) => {
    const layer = inside ? `${legacyLayer}.${inside.trim()}` : legacyLayer;
    return `@import ${from} layer(${layer})`;
  });

/** Whether a sheet says in which layer of Livery it is. */
export const isLayered = (css: string) => /@layer\s+livery\.|layer\(\s*livery\./.test(css);

/** The same sheet in the layer. Rules keep their order, and their lines. */
export function inLegacyLayer(css: string): string {
  if (isLayered(css)) return css;
  const eol = css.includes("\r\n") ? "\r\n" : "\n";
  const head: string[] = [order];
  let body = "";
  /** Up to where the sheet was taken over. */
  let done = 0;
  let open = false;
  const close = () => {
    if (open) body = `${body.trimEnd()}${eol}}${eol}`;
    open = false;
  };
  for (const { start, end, text } of statementsIn(css)) {
    const before = css.slice(done, start);
    done = end;
    if (/^@charset\b/i.test(text)) continue;
    if (/^@import\b/i.test(text)) {
      const comment = before.trim();
      head.push(...(comment ? [comment] : []), importInLayer(text));
      continue;
    }
    if (/^@namespace\b/i.test(text)) {
      head.push(text);
    } else if (directives.test(text)) {
      close();
      body += before + text;
    } else {
      if (!open)
        body += `${body === "" ? "" : eol}@layer ${legacyLayer} {${eol}${before.trimStart()}`;
      else body += before;
      open = true;
      body += text;
    }
  }
  body += css.slice(done).trimEnd();
  close();
  return `${head.join(eol)}${eol}${body.trim() === "" ? "" : `${eol}${body.replace(/^\s+/, "").trimEnd()}${eol}`}`;
}

/** How often a sheet uses the one word that wins over every layer. */
export const importantIn = (css: string) =>
  css.replace(/\/\*[\s\S]*?\*\//g, "").match(/!\s*important/gi)?.length ?? 0;
