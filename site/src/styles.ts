import type { LiveryStyle } from "@openlinkos/livery";
import type { StyleManifest } from "@openlinkos/livery-spec";
import { order } from "./order.ts";

// A style is on the site as soon as its folder is in `styles/`. Of each, only the name and the
// address of its sheet are there from the start. The sheet, the icons and the fonts come when
// somebody chooses it.

const latin = import.meta.glob<string>("../../styles/*/fonts/*-latin.woff2", {
  query: "?url",
  import: "default",
  eager: true,
});
const titles = import.meta.glob<string>("../../styles/*/manifest.json", {
  import: "title",
  eager: true,
});
const manifests = import.meta.glob<StyleManifest["fonts"]>("../../styles/*/manifest.json", {
  import: "fonts",
  eager: true,
});
const programs = import.meta.glob<LiveryStyle>("../../styles/*/dist/src/index.js", {
  import: "style",
});

const nameOf = (file: string) => file.split("/")[3] ?? "";
const of = <Value>(files: Readonly<Record<string, Value>>, name: string): readonly Value[] =>
  Object.entries(files)
    .filter(([file]) => nameOf(file) === name)
    .map(([, value]) => value);

/** The look that Livery has without a style. */
export const neutral = "base";

const rank = (name: string) => (order.includes(name) ? order.indexOf(name) : order.length);

export interface InstalledStyle {
  readonly name: string;
  readonly title: string;
}

/** The styles in this repository, without the neutral base. */
export const styles: readonly InstalledStyle[] = Object.entries(titles)
  .map(([file, title]) => ({ name: nameOf(file), title }))
  .sort((one, other) => rank(one.name) - rank(other.name) || one.name.localeCompare(other.name));

/** What a person sees who has chosen nothing. */
export const usualStyle = styles[0]?.name ?? neutral;

/** What the switch at the top of every page offers. With one style there is still something to compare. */
export const offered: readonly string[] =
  styles.length > 1 ? styles.map(({ name }) => name) : [usualStyle, neutral];

export const isStyle = (name: string) =>
  name === neutral || styles.some((style) => style.name === name);

/**
 * The address of the sheet of each look. In the built site it holds the base and the site as well, so
 * that a page waits for one sheet and not for two; `build/sheets.ts` makes them, and the page names
 * them. The development server has the base in the page already, and the sheets as they are written.
 */
function findSheets(): ReadonlyMap<string, string> {
  if (import.meta.env.DEV || import.meta.env.SSR) {
    const written = import.meta.glob<string>("../../styles/*/css/style.css", {
      query: "?url",
      import: "default",
      eager: true,
    });
    return new Map(Object.entries(written).map(([file, address]) => [nameOf(file), address]));
  }
  const named = document.querySelector<HTMLMetaElement>('meta[name="looks"]')?.content ?? "{}";
  return new Map(Object.entries(JSON.parse(named) as Readonly<Record<string, string>>));
}
export const sheets = findSheets();

const links = new Map<string, HTMLLinkElement>();
const loaded = new Map<string, LiveryStyle>();
const loading = new Map<string, Promise<void>>();
/** Those of which everything is here. */
const here = new Set<string>();

/** Resolves when the link has loaded. A font that does not come is no reason to wait for ever. */
const done = (link: HTMLLinkElement, inTime?: number) =>
  new Promise<void>((resolve, reject) => {
    if (link.sheet) resolve();
    link.addEventListener("load", () => resolve());
    link.addEventListener("error", () =>
      inTime === undefined ? reject(new Error(`${link.href} did not load`)) : resolve(),
    );
    if (inTime !== undefined) setTimeout(resolve, inTime);
  });

function link(attributes: Partial<HTMLLinkElement>): HTMLLinkElement {
  return Object.assign(document.createElement("link"), attributes);
}

/** The sheet of a look. The page came with one, which is worn. */
function sheetOf(name: string): HTMLLinkElement | undefined {
  const own = document.querySelector<HTMLLinkElement>(`link[data-look="${name}"]`);
  if (own) return own;
  const href = sheets.get(name);
  if (!href) return undefined;
  // For no medium, so that the browser fetches and reads it, and nobody wears it yet.
  const sheet = link({ rel: "stylesheet", href, media: "not all" });
  sheet.dataset.look = name;
  document.head.append(sheet);
  return sheet;
}

/**
 * The fonts with which a style writes Latin letters. Others come when a page has such words, or when
 * somebody chooses another font for terminals.
 */
export function fontsOf(name: string): readonly string[] {
  const [fonts] = of(manifests, name);
  const files = fonts ? [...fonts.sans.files, ...fonts.mono.files] : [];
  return files.flatMap((file) => latin[`../../styles/${name}/${file}`] ?? []);
}

/** The icons of a style without its sheet. The HTML of a page has those of the usual one. */
export async function readyIcons(name: string): Promise<void> {
  const style = await of(programs, name)[0]?.();
  if (style) loaded.set(name, style);
}

async function load(name: string): Promise<void> {
  const icons = readyIcons(name);
  if (!import.meta.env.SSR) {
    const sheet = sheetOf(name);
    if (sheet) links.set(name, sheet);
    const isWorn = document.documentElement.dataset.look === name;
    // With the page itself come the fonts that it needs.
    const type = (isWorn ? [] : fontsOf(name)).map((href) =>
      link({ rel: "preload", as: "font", type: "font/woff2", crossOrigin: "anonymous", href }),
    );
    document.head.append(...type);
    try {
      await Promise.all([sheet && done(sheet), ...type.map((font) => done(font, 600))]);
    } catch (error) {
      sheet?.remove();
      links.delete(name);
      throw error;
    }
  }
  await icons;
  here.add(name);
}

/** Fetches all that a style needs. Called again, it is the same promise. */
export function ready(name: string): Promise<void> {
  if (isReady(name)) return Promise.resolve();
  const promise = loading.get(name) ?? load(name);
  loading.set(name, promise);
  // The next one who asks tries again.
  promise.catch(() => loading.delete(name));
  return promise;
}

/** Whether it can be worn at once. */
export const isReady = (name: string): boolean => here.has(name);

/** What `LiveryProvider` gets. The style has to be ready. */
export const programOf = (name: string): LiveryStyle | undefined => loaded.get(name);

/** Puts one style on the document and takes the others off. */
export function wear(name: string): void {
  // A sheet that did not come is no reason to stand there without any.
  if (sheets.has(name) && !links.has(name)) return;
  document.documentElement.dataset.look = name;
  for (const [one, sheet] of links) sheet.media = one === name ? "all" : "not all";
  // The page came with what its HTML needs. This has all of it.
  document.querySelector('link[data-look="first"]')?.remove();
}
