import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { catalogue, components, groups, hyphenate } from "@openlinkos/livery-spec";
import { addressOf, origin } from "../plugins/documents.ts";
import type { Reading } from "../src/delivery/server.tsx";

type Name = keyof typeof components;
const entry = (title: string, address: string, about: string) =>
  `- [${title}](${origin}${address}): ${about}`;

const listed = (entries: Reading["screens"]) =>
  entries.map(({ title, href, about }) => entry(title, `${href}.md`, about)).join("\n");

/** What each document of the specification is for. Its title alone does not say it. */
const uses: Readonly<Record<string, string>> = {
  README: "who decides what, and what to read for which task",
  conventions: "the words, names and icons that all components share",
  layout: "how a page is arranged, and what it does when there is little room",
  patterns: "which component answers which question, and how they go together",
  catalogue: "every component, and what its behaviour is built on",
  tokens: "every role that a style gives a value to",
  "style-package": "what is in a style, and how a project wears one",
  motion: "what can move, and how a style says so",
  conformance: "what `livery check` and the suite for styles look at",
  "component-page": "what stands on the page of a component",
  "moving-a-product": "how a project that has its own CSS is moved to Livery",
  performance: "what a component and a style may do in one frame",
  decisions: "why something is as it is",
};

/** What there is to read, as <https://llmstxt.org> has it, for an agent that has only the address. */
export function listOf(root: string, { foundations, patterns, screens }: Reading): string {
  const names = Object.keys(components) as Name[];
  const documents = globSync("docs/spec/*.md", { cwd: root }).sort();
  const titleOf = (file: string) =>
    /^# (.*)$/m.exec(readFileSync(join(root, file), "utf8"))?.[1] ?? file;
  return `# Livery

> A UI layer for projects written by coding agents. A page is written with ${names.length} React components whose props say what each thing is. The style package that the project installs decides how all of it looks, so a project changes its look by changing one file.

The packages are not on npm yet: nothing can be installed today. Everything below can be read. Every address here gives Markdown, and so does every other page of the site with \`.md\` after its address. \`?language=zh-CN\` gives it in Chinese.

## Start here

${[
  entry(
    "For agents",
    "/agents.md",
    "how to write a page, and how to install when the packages are out",
  ),
  entry("Get started", "/start.md", "the six steps, with the commands and what they print"),
  entry("Moving a product", "/spec/moving-a-product.md", uses["moving-a-product"] ?? ""),
  entry("Patterns", "/spec/patterns.md", uses.patterns ?? ""),
].join("\n")}

## Whole pages to start from

Each address gives the code of a page of a complete console. Its other states, such as loading, empty and failed, are in the [list of all screens](${origin}/pages/console.md).

${listed(screens)}

## Patterns

${listed(patterns)}

## Foundations

${listed(foundations)}

## Specification

${documents
  .map((file) => {
    const [, name = ""] = /([\w-]+)\.md$/.exec(file) ?? [];
    const about = uses[name];
    if (!about) throw new Error(`build/llms.ts does not say what ${file} is for`);
    return entry(titleOf(file), `${addressOf(file)}.md`, about);
  })
  .join("\n")}

${Object.entries(groups)
  .map(([group, title]) =>
    [
      `## Components: ${title.toLowerCase()}`,
      "",
      ...names
        .filter((name) => catalogue[name].group === group)
        .map((name) => entry(name, `/components/${hyphenate(name)}.md`, components[name].summary)),
    ].join("\n"),
  )
  .join("\n\n")}
`;
}
