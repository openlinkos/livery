import { createHash } from "node:crypto";
import { type ChildNode, list, parse } from "postcss";

const valuesOf = (attribute: string, pages: readonly string[]) =>
  new Set(
    pages.flatMap((page) =>
      Array.from(
        page.matchAll(new RegExp(` ${attribute}="([^"]*)"`, "g")),
        ([, value = ""]) => value,
      ),
    ),
  );

/** Between two brackets, of which there may be more in it. */
const inside = String.raw`\(((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)`;
const nowhere = ".\0";

/** What a person can choose for terminals. Only an element that wears it says so, in its own HTML. */
const chosen = ["data-palette", "data-font"] as const;

/** Tells whether a selector has a chance on one of the pages. When in doubt, it has. */
function selectorsIn(pages: readonly string[]): (selector: string) => boolean {
  const parts = [...valuesOf("data-livery", pages)];
  const classes = new Set([...valuesOf("class", pages)].flatMap((names) => names.split(" ")));
  const choices = chosen.map((name) => [name, valuesOf(name, pages)] as const);
  const isThere = (selector: string): boolean => {
    const plain = selector
      .replace(new RegExp(`:not${inside}`, "g"), "")
      .replace(new RegExp(`:(?:is|where|has)${inside}`, "g"), (_, any: string) =>
        list.comma(any).some(isThere) ? "" : nowhere,
      );
    const asked = plain.matchAll(/\[data-livery([\^$]?)="?([^"\]]*)"?\]/g);
    for (const [, sign, value = ""] of asked) {
      // Without quotes, a dot in it has a backslash.
      const part = value.replaceAll("\\", "");
      if (sign === "^") {
        if (!parts.some((one) => one.startsWith(part))) return false;
      } else if (sign === "$") {
        if (!parts.some((one) => one.endsWith(part))) return false;
      } else if (!parts.includes(part)) return false;
    }
    for (const [name, values] of choices) {
      const asked = plain.matchAll(new RegExp(`\\[${name}="?([^"\\]]*)"?\\]`, "g"));
      if (![...asked].every(([, value = ""]) => values.has(value))) return false;
    }
    const names = plain.replace(/\[[^\]]*\]/g, "").matchAll(/\.([\w-]+|\0)/g);
    return [...names].every(([, name = ""]) => classes.has(name));
  };
  return isThere;
}

/** The rule for each `style` attribute of the pages, which stands there as `data-style`. */
export const writtenIn = (pages: readonly string[]): string =>
  [...valuesOf("data-style", pages)]
    // So that the file changes only when they do.
    .sort()
    .map((style) => {
      const rule = style.replaceAll("&quot;", '"').replaceAll("&amp;", "&");
      return `[data-style="${style}"]{${rule}}`;
    })
    .join("");

/**
 * What the HTML of some pages needs of a sheet: neither the rules that are about nothing on them, nor
 * the movements that nobody starts, nor the fonts in which nothing is written. The policy refuses `style` in HTML, and a page has to look right
 * before its script has come, so what stood there is a rule as well, see src/delivery/still.ts.
 */
export function onlyFor(pages: readonly string[], sheet: string): string {
  const isThere = selectorsIn(pages);
  const root = parse(sheet);
  const prune = (node: ChildNode): void => {
    if (node.type === "rule") {
      const selectors = node.selectors.filter(isThere);
      if (selectors.length === 0) node.remove();
      else if (selectors.length < node.selectors.length) node.selectors = selectors;
    } else if (
      node.type === "atrule" &&
      node.nodes &&
      !/keyframes|font-face|property/.test(node.name)
    ) {
      for (const child of [...node.nodes]) prune(child);
      if (node.nodes.length === 0) node.remove();
    }
  };
  for (const node of [...root.nodes]) prune(node);
  const words = new Set<string>();
  root.walkDecls(({ value }) => {
    for (const [word] of value.matchAll(/[\w-]+/g)) words.add(word);
  });
  root.walkAtRules(/keyframes$/, (movement) => {
    if (!words.has(movement.params)) movement.remove();
  });
  let families = "";
  root.walkDecls(({ parent, value }) => {
    if (parent?.type !== "atrule") families += `${value}\n`;
  });
  root.walkAtRules("font-face", (font) => {
    font.walkDecls("font-family", ({ value }) => {
      if (!families.includes(value.replace(/^["']|["']$/g, ""))) font.remove();
    });
  });
  return root.toString() + writtenIn(pages);
}

/** The address of a sheet, which changes with what is in it. */
export function addressOf(name: string, sheet: string): string {
  const hash = createHash("sha256").update(sheet).digest("base64url").slice(0, 8);
  return `/assets/${name}-${hash}.css`;
}
