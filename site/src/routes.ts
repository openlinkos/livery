import { type ComponentType, lazy } from "react";
import type { View } from "./place.ts";

/** What the page of a route gets: what the address names, such as `button`. */
export interface PageProps {
  readonly id: string;
}

type File = { readonly default: ComponentType<PageProps> };
type Load = (id: string, language: View["language"]) => Promise<unknown>;

// What is not looked at is not loaded: every page is a file of its own.
const files = {
  home: () => import("./pages/home.tsx"),
  styles: () => import("./pages/styles.tsx"),
  style: () => import("./pages/style.tsx"),
  pages: () => import("./pages/page-set.tsx"),
  screen: () => import("./pages/screen.tsx"),
  start: () => import("./pages/start.tsx"),
  foundations: () => import("./pages/foundations.tsx"),
  foundation: () => import("./pages/foundation.tsx"),
  patterns: () => import("./pages/patterns.tsx"),
  pattern: () => import("./pages/pattern.tsx"),
  components: () => import("./pages/components.tsx"),
  component: () => import("./pages/component.tsx"),
  motion: () => import("./pages/motion.tsx"),
  spec: () => import("./pages/document.tsx"),
  agents: () => import("./pages/agents.tsx"),
  changes: () => import("./pages/changes.tsx"),
  lost: () => import("./pages/lost.tsx"),
} as const satisfies Record<string, () => Promise<File>>;

export type RouteName = keyof typeof files;

export interface Route extends PageProps {
  readonly name: RouteName;
}

const pages = Object.fromEntries(
  Object.entries(files).map(([name, file]) => [name, lazy(file as () => Promise<File>)]),
) as unknown as Readonly<Record<RouteName, ComponentType<PageProps>>>;

/** The page that an address asks for. The server knows the same first words, in `server/nginx.conf`. */
export function routeOf(path: string): Route {
  const [, first = "", second = "", third = "", ...more] = path.split("/");
  if (more.length > 0) return { name: "lost", id: "" };
  if (first === "pages" && second !== "" && third !== "") return { name: "screen", id: path };
  if (third !== "") return { name: "lost", id: "" };
  switch (first) {
    case "":
      return { name: "home", id: "" };
    case "pages":
    case "spec":
      return { name: first, id: second };
    case "styles":
      return second ? { name: "style", id: second } : { name: "styles", id: "" };
    case "components":
      return second ? { name: "component", id: second } : { name: "components", id: "" };
    case "patterns":
      return second ? { name: "pattern", id: second } : { name: "patterns", id: "" };
    case "foundations":
      return second ? { name: "foundation", id: second } : { name: "foundations", id: "" };
    case "start":
    case "agents":
    case "changes":
    case "motion":
      return second ? { name: "lost", id: "" } : { name: first, id: "" };
    default:
      return { name: "lost", id: "" };
  }
}

/** Whether an address leads to a page of the site. */
export const isPage = (path: string): boolean => routeOf(path).name !== "lost";

export type Area =
  "start" | "foundations" | "components" | "patterns" | "examples" | "styles" | "spec";

/** The area of the site that a page belongs to. The first page and a wrong address belong to none. */
export function areaOf({ name }: Route): Area | undefined {
  switch (name) {
    case "styles":
    case "style":
      return "styles";
    case "pages":
    case "screen":
      return "examples";
    case "components":
    case "component":
      return "components";
    case "patterns":
    case "pattern":
      return "patterns";
    case "foundations":
    case "foundation":
    case "motion":
      return "foundations";
    case "spec":
      return "spec";
    case "start":
    case "agents":
    case "changes":
      return "start";
    default:
      return undefined;
  }
}

export const pageOf = ({ name }: Route): ComponentType<PageProps> => pages[name];

/** Loads a page that somebody is about to look at, and what is on it when that is a file of its own. */
export async function load(path: string, language: View["language"]): Promise<void> {
  const { name, id } = routeOf(path);
  const file = await files[name]();
  if ("load" in file) await (file.load as Load)(id, language);
}
