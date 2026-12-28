import type { Language } from "../model.ts";
import { images } from "./images.ts";
import { pathOf } from "./markdown.ts";
import { exists, onGitHub, repository } from "./repository.ts";
import { ids } from "./styles.ts";

/** The address of a page in a language. English has none before it. */
export const place = (path: string, language: Language) =>
  language === "en" ? path : path === "/" ? "/zh" : `/zh${path}`;

/** The documents of the specification that have a page, in the order of the menu. */
export const specification = [
  "README",
  "use",
  "replace",
  "style",
  "vocabulary",
  "recipes",
  "capabilities",
  "contribute",
  "layers",
  "difference",
  "reasons",
  "checks",
  "CHANGES",
] as const;
export type SpecDocument = (typeof specification)[number];
/** How a style is made stands in the bar at the top, so its document has an address of its own. */
export const specPath = (name: SpecDocument) =>
  name === "README"
    ? "/spec"
    : name === "contribute"
      ? "/contribute"
      : `/spec/${name.toLowerCase()}`;
export const isOfSpec = (path: string) => path.startsWith("/spec") || path === "/contribute";

/** The page that shows a file or a folder of the repository. */
const pages = new Map<string, string>([
  ["", "/"],
  ["README.md", "/"],
  ["spec", "/spec"],
  ...specification.map((name): [string, string] => [`spec/${name}.md`, specPath(name)]),
  ["trials/loans.md", "/replace/loans"],
  ["styles", "/styles"],
  ...ids.flatMap((id): [string, string][] => [
    [`styles/${id}`, `/styles/${id}`],
    [`styles/${id}/RATIONALE.md`, `/styles/${id}/rationale`],
    [`styles/${id}/RULES.md`, `/styles/${id}/rules`],
    [`styles/${id}/AUDIT.md`, `/styles/${id}/checks`],
    [`styles/${id}/CHANGES.md`, `/styles/${id}/changes`],
    [`styles/${id}/values`, `/styles/${id}/values`],
    [`styles/${id}/components`, `/styles/${id}/components`],
    [`styles/${id}/recipes`, `/styles/${id}/recipes`],
  ]),
]);

/** Where a link in a file of the repository leads on the site, or on GitHub when no page shows it. */
export function leadFrom(file: string, language: Language) {
  return (href: string) => {
    const own = href.replace(new RegExp(`^${repository}/(?:blob|tree)/main/`), "/");
    const found = pathOf(own, own.startsWith("/") ? "" : file);
    if (!found) return href;
    const path = found.path.replace(/\/$/, "");
    const page = pages.get(path);
    if (page) return place(page, language) + found.hash;
    const image = images.get(path);
    if (image) return image.to;
    return exists(path) ? onGitHub(path) + found.hash : href;
  };
}
