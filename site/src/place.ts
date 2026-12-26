import { isStyle, usualStyle } from "./styles.ts";

/** Everything that a person can choose about how the site looks, and the words for it. */
export const choices = {
  mode: ["auto", "light", "dark"],
  density: ["comfortable", "compact"],
  language: ["en", "zh-CN"],
  direction: ["ltr", "rtl"],
  motion: ["full", "reduced", "none"],
} as const;

type Choices = { readonly [Key in keyof typeof choices]: (typeof choices)[Key][number] };
/** How the site is looked at. */
export interface View extends Choices {
  readonly style: string;
}

/** The first word of each. `auto` and `full` follow the system. */
export const usual: View = {
  style: usualStyle,
  mode: "auto",
  density: "comfortable",
  language: "en",
  direction: "ltr",
  motion: "full",
};

/** What the address says: the page, a place on it, and how it is looked at. */
export interface Place {
  readonly path: string;
  readonly hash: string;
  readonly view: View;
}

type Changing<Type> = { -readonly [Key in keyof Type]?: Type[Key] };

const keys = Object.keys(usual) as (keyof View)[];

/** Whether two people who look at the same page see the same. */
export const isSame = (one: View, other: View): boolean =>
  keys.every((key) => one[key] === other[key]);

const isChoice = (key: keyof View, value: unknown): boolean =>
  key === "style" ? isStyle(String(value)) : (choices[key] as readonly unknown[]).includes(value);

/** Takes what is a choice and leaves the rest. */
const viewOf = (given: Readonly<Record<string, unknown>>): Changing<View> =>
  Object.fromEntries(
    keys.filter((key) => isChoice(key, given[key])).map((key) => [key, given[key]]),
  );

/** The page about a style wears it, whatever was chosen before. */
export function ownStyle(path: string): string | undefined {
  const [, name = ""] = /^\/styles\/([\w-]+)$/.exec(path) ?? [];
  return isStyle(name) ? name : undefined;
}

/** How a page looks to somebody who has chosen nothing. */
export const usualFor = (path: string, language: View["language"] = "en"): View => ({
  ...usual,
  style: ownStyle(path) ?? usual.style,
  language,
});

/** The site in the site: a screen that stands in a page. It keeps nothing and has no controls. */
export const isEmbedded = import.meta.env.SSR
  ? globalThis.liveryStill?.isEmbedded === true
  : window.parent !== window;

/**
 * The address of a screen that stands in a page. It says the language, for the server, and the style.
 * Everything else is as on the page around it. It sleeps until somebody points at it, see
 * `delivery/asleep.ts`, or is `awake` when somebody has asked for it already.
 */
export const stillAddress = (path: string, { language, style }: View, isAwake = false) =>
  `/still${path}?${new URLSearchParams({ language, style, ...(isAwake && { awake: "" }) })}`;

/** How the page around a screen looks: what stands on its document. */
function around(): Partial<View> {
  const { dataset, dir, lang } = window.parent.document.documentElement;
  const { mode, density, motion } = dataset;
  return viewOf({
    mode: mode ?? "auto",
    density,
    motion,
    direction: dir,
    language: lang,
  });
}

const kept = "livery-view";

/** Keeps the choices of a person on this device. */
export function remember(view: View): void {
  if (isEmbedded) return;
  // The server sends the page in this language when the address says nothing.
  // biome-ignore lint/suspicious/noDocumentCookie: the other way to do it is not in every browser yet
  document.cookie = `livery_language=${view.language}; path=/; max-age=31536000; samesite=lax`;
  try {
    localStorage.setItem(kept, JSON.stringify(view));
  } catch {
    // The browser keeps nothing. The address still has them.
  }
}

function remembered(): Partial<View> | undefined {
  try {
    const text = localStorage.getItem(kept);
    return text ? viewOf(JSON.parse(text)) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Reads an address. One that says something about the look says all of it: what is not there is as
 * usual, so that a link shows everybody the same. One that says nothing shows what this device
 * remembers, or else the language of the browser. `delivery/first.js` and `server/nginx.conf` know the
 * same rule: the look and the language are right before this script has loaded.
 */
export function placeOf({ pathname, search, hash }: URL | Location, now?: View): Place {
  const path = pathname.replace(/^\/still(?=\/)/, "").replace(/(.)\/+$/, "$1");
  const asked = viewOf(Object.fromEntries(new URLSearchParams(search)));
  const own = ownStyle(path);
  if (own) asked.style = own;
  if (now) return { path, hash, view: { ...now, ...asked } };
  if (isEmbedded) return { path, hash, view: { ...usual, ...around(), ...asked } };
  const isSaid = keys.some((key) => new URLSearchParams(search).has(key));
  const language = navigator.language.startsWith("zh") ? "zh-CN" : "en";
  const before = isSaid ? undefined : (remembered() ?? { language });
  return { path, hash, view: { ...usual, ...before, ...asked } };
}

/** The address of a page as it is looked at. It always names the style, and what is not as usual. */
export function addressOf(path: string, view: View, hash = ""): string {
  const said = keys.filter((key) => key === "style" || view[key] !== usual[key]);
  return `${path}?${new URLSearchParams(said.map((key) => [key, view[key]]))}${hash}`;
}
