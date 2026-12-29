import { sources, withoutComments } from "./files.ts";

const address = String.raw`(\/(?:[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*)?)`;
const anyAddress = new RegExp(`["'\`]${address}["'\`]`, "g");
/** Where the word before it says that somebody goes there. A request to the server has none. */
const pageAddress = new RegExp(
  `\\b(?:path|href|to)\\s*[:=(]\\s*\\{?\\s*["'\`]${address}["'\`]`,
  "g",
);

/**
 * Addresses that the source names, without those that need the name of an object. Many of them belong to the server,
 * so `pages` asks only for those that a link or a route has.
 */
export function routesOf(
  root: string,
  source: string[],
  without: string[],
  { pages = false }: { pages?: boolean } = {},
): string[] {
  const found = new Set<string>();
  for (const { path, text } of sources(root, source, without)) {
    if (
      /\.(test|spec|stories)\.|(^|\/)(tests?|e2e)\//.test(path) ||
      !/\.(tsx?|jsx?|vue|svelte)$/.test(path)
    )
      continue;
    // Frameworks in which a file is a page.
    const file =
      /(?:^|\/)app\/(?:(.*)\/)?page\.[jt]sx?$/.exec(path) ??
      /(?:^|\/)(?:pages|routes)\/((?!api\/|_).*?)(?:\/?index)?\.(?:[jt]sx?|vue|svelte)$/.exec(path);
    if (file && /(^|\/)(app|pages)\//.test(path)) {
      const parts = (file[1] ?? "").split("/").filter((one) => one && !/^\(.*\)$/.test(one));
      // The name of a component, such as LoansPage, is no address.
      if (parts.every((one) => /^[a-z0-9-]+$/.test(one))) found.add(`/${parts.join("/")}`);
    }
    for (const [, one = ""] of withoutComments(text).matchAll(pages ? pageAddress : anyAddress))
      if (!/^\/(api|assets|static|public|src|node_modules|fonts|images)(\/|$)/.test(one))
        found.add(one);
  }
  return [...found].sort((one, other) => one.length - other.length);
}

/** What an address is made of, without the names of objects and the values of a query. */
export interface Shape {
  key: string;
  path: string;
}

/** Whether a value names one object, as an identity with letters and digits does. A time, a span or a number does not. */
const isName = (value: string) =>
  /^(?=.*\d)(?=.*[a-z])[\w-]{6,}$/i.test(value) && !/^\d{4}-\d\d/.test(value);

/**
 * Chooses the addresses that are opened: every page once, and of many objects of one kind two. Objects are known
 * by their parent address, below which there are more than three that the source does not name.
 */
export class Addresses {
  private readonly routes: Set<string>;
  private readonly children = new Map<string, Set<string>>();
  private readonly taken = new Map<string, number>();
  private readonly seen = new Set<string>();

  constructor(routes: string[]) {
    this.routes = new Set(routes);
  }

  /** Whether the source names it. An application that stands below a base, such as /app, leaves that out there. */
  private isNamed(path: string): boolean {
    for (let rest = path; rest; rest = rest.replace(/^\/[^/]*/, ""))
      if (this.routes.has(rest)) return true;
    return false;
  }

  /** All the links of a page at once, so that a list of objects is seen as one. */
  choose(links: string[]): string[] {
    const all = links.map((one) => (one === "/" ? one : one.replace(/\/(?=\?|$)/, "")));
    for (const one of all) {
      const path = one.split("?")[0] ?? "/";
      const parent = path.replace(/\/[^/]*$/, "") || "/";
      const known = this.children.get(parent) ?? new Set();
      if (path !== "/" && !this.isNamed(path)) known.add(path);
      this.children.set(parent, known);
    }
    return all.filter((one) => {
      if (this.seen.has(one)) return false;
      this.seen.add(one);
      const { key, most } = this.shapeOf(one);
      const taken = this.taken.get(key) ?? 0;
      if (taken >= most) return false;
      this.taken.set(key, taken + 1);
      return true;
    });
  }

  /** Whether it stands below another page, and the source does not name it. */
  isObject(address: string): boolean {
    const path = address.split(/[?#]/)[0] ?? "/";
    return /^\/[^/]+\/./.test(path) && !this.isNamed(path);
  }

  shapeOf(address: string): { key: string; most: number } {
    const [path = "/", query = ""] = address.split("?");
    const parts = path.split("/");
    let isObject = false;
    const key = parts
      .map((part, at) => {
        if (at === 0) return part;
        const parent = parts.slice(0, at).join("/") || "/";
        const own = parts.slice(0, at + 1).join("/");
        const looks = /\d/.test(part) && part.length > 2;
        const isOne =
          !this.isNamed(own) &&
          (looks || (this.children.get(parent)?.size ?? 0) > 3) &&
          parent !== "/";
        isObject ||= isOne;
        return isOne ? ":one" : part;
      })
      .join("/");
    const asked = [...new URLSearchParams(query)];
    const names = asked
      .map(([name]) => name)
      .sort()
      .join("&");
    // An application can open an object with the query, such as ?rule=hr-e09d4f24, and one object is not like the next.
    const isOpened = asked.length === 1 && isName(asked[0]?.[1] ?? "");
    return { key: names ? `${key}?${names}` : key, most: (names ? isOpened : isObject) ? 2 : 1 };
  }
}
