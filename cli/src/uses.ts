import { basename } from "node:path";
import { content, type Use } from "./content.ts";
import { type Source, sources, withoutComments } from "./files.ts";
import type { Gathered } from "./gather.ts";
import { type Can, type Manifest, partsOf } from "./styles.ts";

/** A recipe or a component of a style in the source of a project, with the properties that it is given. */
export interface PartUsed {
  part: string;
  path: string;
  line: number;
  props: string[];
}

export interface Import {
  /** The name in the file that takes it, and in the one that it comes from. */
  own: string;
  given: string;
  from: string;
}

/** Everything that a file takes from others by its name, or as what the other one is: { given: "default" }. */
export function importsIn(text: string): Import[] {
  const found: Import[] = [];
  for (const [, whole, names = "", from = ""] of text.matchAll(
    /import\s+(?:type\s+)?(?:(\w+)\s*,?\s*)?(?:\{([^}]*)\}\s*)?from\s*["']([^"']+)["']/g,
  )) {
    if (whole) found.push({ own: whole, given: "default", from });
    for (const one of names.split(",")) {
      const [given = "", own] = one
        .trim()
        .replace(/^type\s+/, "")
        .split(/\s+as\s+/);
      if (given) found.push({ own: own ?? given, given, from });
    }
  }
  return found;
}

/** The names that a file takes from a folder, as the file itself calls them: { DocketList: "List" }. */
export const namesFrom = (text: string, folder: string): Map<string, string> =>
  new Map(
    importsIn(text)
      .filter((one) => one.given !== "default" && one.from.split("/").includes(folder))
      .map((one) => [one.own, one.given]),
  );

/** The names of the properties of the tag that begins here. What stands inside of braces and quotes is skipped. */
function propsAt(text: string, from: number): string[] {
  const props: string[] = [];
  let [depth, word, quote] = [0, "", ""];
  const end = () => {
    if (/^[a-zA-Z][\w-]*$/.test(word)) props.push(word);
    word = "";
  };
  // The type of a generic component, as in <Table<Loan> rows={…}>.
  let at = from;
  if (text[at] === "<") {
    for (let open = 0; at < text.length; at++) {
      if (text[at] === "<") open++;
      if (text[at] === ">" && --open === 0) break;
    }
    at++;
  }
  for (; at < text.length; at++) {
    const one = text[at] ?? "";
    if (quote) {
      if (one === quote) quote = "";
    } else if (one === '"' || one === "'" || one === "`") quote = one;
    else if (one === "{") {
      if (depth === 0) end();
      // <Mark {...marks[kind]} />: what it is given is written elsewhere.
      if (depth === 0 && /^\{\s*\.\.\./.test(text.slice(at, at + 20))) props.push("...");
      depth++;
    } else if (one === "}") depth--;
    else if (depth > 0) continue;
    else if (one === ">") break;
    else if (/[\w-]/.test(one)) word += one;
    else end();
  }
  end();
  return props;
}

/** Everything that a project uses of a style, except what it changed in its copy of it. */
export function partsUsed(files: Source[], style: { path: string; manifest: Manifest }) {
  const parts = partsOf(style.manifest);
  const used: PartUsed[] = [];
  for (const { path, text } of files) {
    const names = namesFrom(text, basename(style.path));
    if (names.size === 0) continue;
    const clean = withoutComments(text);
    for (const [own, given] of names) {
      const all = parts.filter((one) => one.export === given);
      if (all.length === 0) continue;
      const tags = [...clean.matchAll(new RegExp(`<${own}(?=[\\s/><])`, "g"))];
      for (const tag of tags)
        for (const { name } of all)
          used.push({
            part: name,
            path,
            line: clean.slice(0, tag.index).split("\n").length,
            props: propsAt(clean, tag.index + own.length + 1),
          });
    }
  }
  return used;
}

export interface Seen {
  address: string;
  width: number;
}

/** Something that this project does with its interface, and where that shows. */
export interface Used {
  id: string;
  /** Pages that show it. */
  seen: Seen[];
  /** Places in the source, such as src/pages/Orders.tsx:40. */
  files: string[];
}

function inSource(files: Source[], parts: PartUsed[], use: Use): string[] {
  const texts = new Map(files.map((one) => [one.path, one.text]));
  /** A property that is given together with others: its name stands in some object of the source. */
  const isSpread = (props: string[]) =>
    props.includes("...") &&
    use.props?.some((name) =>
      files.some(({ text }) => new RegExp(`\\b${name}: `).test(withoutComments(text))),
    );
  return parts
    .filter((one) => one.part === use.part)
    .filter(
      ({ props, path }) =>
        (!use.props && !use.text) ||
        use.props?.some((it) => props.includes(it)) ||
        isSpread(props) ||
        (use.text && new RegExp(use.text).test(withoutComments(texts.get(path) ?? ""))),
    )
    .map(({ path, line }) => `${path}:${line}`);
}

/** What the running pages show that people can do there, by the names of the capabilities. */
export function seenOn({
  places,
  orders,
}: Pick<Gathered, "places" | "orders">): Map<string, Seen[]> {
  const found = new Map<string, Seen[]>();
  const add = (id: string, address: string, width: number) => {
    const all = found.get(id) ?? [];
    if (!all.some((one) => one.address === address && one.width === width))
      found.set(id, [...all, { address, width }]);
  };
  const isFirst = new Set<string>();
  for (const { address, shape, width, census } of places)
    for (const id of census.can) {
      // One page of a kind is enough to say where it matters.
      const key = `${id} ${shape} ${width}`;
      if (isFirst.has(key)) continue;
      isFirst.add(key);
      add(id, address.split("?")[0] || "/", width);
    }
  // An order over all states: the list has states, and yet its rows stand in one group.
  // What is counted on other pages too belongs to the frame.
  const isOwn = (label: string, shape: string) =>
    !places.some(
      (one) => one.shape !== shape && one.census.counts.some((count) => count.label === label),
    );
  for (const { shape, width, groups, rows } of orders) {
    const page = places.find(
      (one) => one.shape === shape && one.width === width && one.kind === "page",
    );
    const states = page?.census.counts.filter((one) => isOwn(one.label, shape)) ?? [];
    if (page && groups === 1 && rows.length > 2 && states.length > 2)
      add("list.sort-all", page.address.split("?")[0] || "/", width);
  }
  return found;
}

/** What the project uses of everything that a style can have or not have. */
export function usesOf(
  root: string,
  folders: string[],
  without: string[],
  style: { path: string; manifest: Manifest } | undefined,
  gathered?: Pick<Gathered, "places" | "orders">,
): { used: Used[]; parts: PartUsed[] } {
  const files = sources(root, folders, without);
  const parts = style ? partsUsed(files, style) : [];
  const seen = gathered ? seenOn(gathered) : new Map<string, Seen[]>();
  const { capabilities, details } = content.uses;
  const all: [string, Use | undefined][] = [
    ...content.capabilities.map(({ id }): [string, Use | undefined] => [id, capabilities[id]]),
    ...Object.entries(details),
  ];
  const used = all.flatMap(([id, use]): Used[] => {
    const pages = seen.get(id) ?? [];
    const places = use ? inSource(files, parts, use) : [];
    if (pages.length === 0 && (places.length === 0 || (use?.seen && gathered))) return [];
    return [{ id, seen: pages, files: places }];
  });
  return { used, parts };
}

/** Whether a style can do something: as its style.json says it, or as the file of the part shows it. */
export function canOf(
  manifest: Manifest,
  id: string,
  read: (path: string) => string,
): Can | undefined {
  const detail = content.uses.details[id];
  if (!detail) return manifest.capabilities?.[id];
  const place = manifest.recipes[detail.part] ?? manifest.components[detail.part];
  const text = place && read(place.split("#")[0] ?? "");
  if (!text) return undefined;
  return new RegExp(detail.has).test(withoutComments(text)) ? "has" : { "has-not": detail.hasNot };
}

export const whatOf = (id: string) =>
  content.capabilities.find((one) => one.id === id)?.what ?? content.uses.details[id]?.what ?? id;
