import { existsSync, globSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type ComponentDefinition,
  components,
  hyphenate,
  tokenRoles,
} from "@openlinkos/livery-spec";
import { describe, expect, test } from "vitest";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const read = (path: string) => readFileSync(join(root, path), "utf8");
const headings = (text: string, level = 2) =>
  [...text.replaceAll(/^```.*?^```/gms, "").matchAll(new RegExp(`^#{${level}} (.*)$`, "gm"))].map(
    ([, title = ""]) => title,
  );

// The table in component-page.md is the list. The first line stands for the title.
const wanted = [...read("docs/spec/component-page.md").matchAll(/^\| \*\*(.*?)\*\* \|/gm)].map(
  ([, title]) => title,
);

describe.each(Object.entries(components) as [string, ComponentDefinition][])(
  "%s",
  (name, { summary }) => {
    const page = read(`docs/components/${hyphenate(name)}.md`);

    test("has a page with the headings that every page has", () => {
      expect(page.startsWith(`# ${name}\n\n${summary}\n\n`)).toBe(true);
      expect(headings(page)).toEqual(wanted);
    });

    test("shows a right and a wrong example, and generates its tables", () => {
      expect(page).toContain(`<!-- generated: props ${name} -->`);
      expect(page).toContain(`<!-- generated: for-styles ${name} -->`);
      const last = page.slice(page.indexOf("## Do and do not"), page.indexOf("## For styles"));
      expect(last).toMatch(/```tsx wrong\n.*?```tsx\n/s);
    });
  },
);

/** Words in a page that look like a component, and are none. */
const others = ["Intl", "File", "LiveryProvider", "FilterValue", "LogLine", "Shift", "Ctrl"];

test("documents name only components, parts and roles that exist", () => {
  const parts = Object.entries(components as Record<string, ComponentDefinition>).flatMap(
    ([name, definition]) =>
      Object.keys(definition.parts).map((part) => `${hyphenate(name)}.${part}`),
  );
  const roles = Object.keys(tokenRoles);
  const known = new Set([...Object.keys(components), ...others, ...parts, ...roles]);
  const wrong = globSync("docs/components/*.md", { cwd: root }).flatMap((file) =>
    [
      ...read(file)
        .replaceAll(/^```.*?^```/gms, "")
        .matchAll(/`([^`\n]+)`/g),
    ]
      .map(([, word = ""]) => word)
      .filter((word) => /^(([A-Z][a-z]+)+|[a-z-]+(\.[a-z-]+)+)$/.test(word))
      .filter((word) => !known.has(word) && !roles.some((role) => role.startsWith(`${word}.`)))
      .map((word) => `${file}: ${word}`),
  );
  expect(wrong).toEqual([]);
});

test("the document on conformance names every check", () => {
  // What comes after is about whole pages.
  const [text = ""] = read("docs/spec/conformance.md").split("## Whole pages");
  const source = (file: string) => read(`packages/conformance/src/${file}`);
  const general = [source("contract.ts"), source("movement.ts")].flatMap((text) => [
    ...text.matchAll(/^ {4,6}"?([\w-]+)"?: \{\n {6,8}requires:/gm),
  ]);
  const style = [...source("style.ts").matchAll(/^ {6}id: "(.*)",$/gm)];
  expect(general.length).toBeGreaterThan(5);
  expect(style.length).toBeGreaterThan(5);
  const rows = [...text.matchAll(/^\| `([\w/-]+)` \|/gm)].map(([, id]) => id);
  expect(rows).toEqual([...general, ...style].map(([, id]) => id));
});

/** As GitHub makes them. */
const anchor = (heading: string) =>
  heading
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N} _-]/gu, "")
    .replaceAll(" ", "-");

test("links between documents lead somewhere", () => {
  const broken = globSync(
    "{docs/{spec,components,contributing}/*.md,*.md,{packages,styles,pages}/**/README.md}",
    {
      cwd: root,
      exclude: (path) => path.includes("node_modules") || path.includes("dist"),
    },
  ).flatMap((file) =>
    [
      ...read(file)
        .replaceAll(/^```.*?^```/gms, "")
        .matchAll(/\]\((?!\w+:)([^)#]*)(?:#([^)]*))?\)/g),
    ].flatMap(([link, path = "", hash]) => {
      const target = path === "" ? file : join(dirname(file), path);
      if (!existsSync(join(root, target))) return [`${file}: ${link}`];
      if (!hash) return [];
      const all = [1, 2, 3, 4].flatMap((level) => headings(read(target), level)).map(anchor);
      return all.includes(hash) ? [] : [`${file}: ${link}`];
    }),
  );
  expect(broken).toEqual([]);
});
