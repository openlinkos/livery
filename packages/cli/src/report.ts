// A page with pictures of before and after beside each other. One file and the pictures: it is opened
// from the disk, and needs neither a server nor a script.
import { relative } from "node:path";
import type { Compared } from "./pictures.ts";
import { slashes } from "./project.ts";

export interface Report {
  readonly title: string;
  /** What the two columns are: the names of the styles, or the versions. */
  readonly names: readonly [before: string, after: string];
  /** Figures and lines for the head. */
  readonly facts: readonly (readonly [string, string])[];
  readonly sections: readonly (readonly [title: string, items: readonly string[]])[];
  readonly pictures: readonly Compared[];
}

const escaped = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const inline = (text: string) => escaped(text).replace(/`([^`]+)`/g, "<code>$1</code>");

export const percent = (share: number) => {
  const value = share * 100;
  if (value === 0) return "0%";
  return value < 0.1 ? "under 0.1%" : `${value.toFixed(value < 10 ? 1 : 0)}%`;
};

const css = `
:root { color-scheme: light dark; font: 14px/1.5 system-ui, sans-serif; }
body { margin: 0 auto; padding: 32px 24px 80px; max-width: 1800px; }
h1 { font-size: 22px; margin: 0 0 16px; text-wrap: balance; }
h2 { font-size: 16px; margin: 40px 0 8px; }
h3 { font-size: 13px; font-weight: 600; margin: 24px 0 8px; font-variant-numeric: tabular-nums; }
dl { display: grid; grid-template-columns: max-content 1fr; gap: 4px 24px; margin: 0; }
dt { opacity: 0.65; } dd { margin: 0; }
ul { margin: 0; padding-left: 18px; max-width: 90ch; }
code { font: 0.92em ui-monospace, monospace; }
nav { display: flex; flex-wrap: wrap; gap: 4px 16px; margin-top: 24px; }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
figure { margin: 0; min-width: 0; }
figcaption { opacity: 0.65; margin-bottom: 4px; }
img { display: block; max-width: 100%; height: auto; outline: 1px solid color-mix(in srgb, currentColor 18%, transparent); }
a { color: inherit; }
`;

export function writeReport(folder: string, report: Report): string {
  const { title, names, facts, sections, pictures } = report;
  const pages = [...new Set(pictures.map(({ shot }) => shot.page))];
  const source = (file: string) =>
    slashes(relative(folder, file)).split("/").map(encodeURIComponent).join("/");
  const figure = (name: string, file: string, alt: string) =>
    `<figure><figcaption>${escaped(name)}</figcaption><a href="${source(file)}"><img loading="lazy" src="${source(file)}" alt="${escaped(alt)}"></a></figure>`;
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escaped(title)}</title>
<style>${css}</style>
<h1>${escaped(title)}</h1>
<dl>${facts.map(([name, value]) => `<dt>${escaped(name)}</dt><dd>${inline(value)}</dd>`).join("\n")}</dl>
${sections
  .filter(([, items]) => items.length > 0)
  .map(
    ([name, items]) =>
      `<h2>${escaped(name)}</h2>\n<ul>${items.map((item) => `<li>${inline(item)}</li>`).join("\n")}</ul>`,
  )
  .join("\n")}
${pages.length > 1 ? `<nav>${pages.map((page) => `<a href="#${escaped(page)}">${escaped(page)}</a>`).join("\n")}</nav>` : ""}
${pages
  .map(
    (page) => `<h2 id="${escaped(page)}">${escaped(page)}</h2>
${pictures
  .filter(({ shot }) => shot.page === page)
  .map(
    ({
      shot: { mode, width },
      before,
      after,
      differs,
    }) => `<h3>${width}, ${mode}: ${percent(differs)} looks different</h3>
<div class="pair">${figure(names[0], before, `${page} before`)}${figure(names[1], after, `${page} after`)}</div>`,
  )
  .join("\n")}`,
  )
  .join("\n")}
</html>
`;
}
