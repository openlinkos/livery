import type { ComponentType } from "react";

/**
 * One page in one state. This is what a style is judged on, what pictures are taken of, and what is
 * compared before and after a change of style.
 */
export interface Screen {
  /** The page and, after a point, the state: `machines.no-match`. It never changes: pictures are kept by it. */
  readonly id: string;
  /** The page, for people: “Machines”. */
  readonly page: string;
  /** The state, for people: “Nothing matches”. */
  readonly state: string;
  /** The address of the page in the product. */
  readonly route: string;
  /** What to look at. */
  readonly shows: string;
  /** The state in which a person sees the page most of the time. */
  readonly usual?: true;
}

/** What there is in a set, as data alone. It can be read without running a page. */
export interface PageManifest {
  /** Name of the folder of the set in `src`, such as `console`. */
  readonly name: string;
  readonly description: string;
  /** The moment that the data belongs to. Give it to `LiveryProvider`, or every time on the pages is wrong. */
  readonly now: string;
  readonly timeZone: string;
  /** The languages in which the words are there. The first one is used for all others. */
  readonly locales: readonly [string, ...string[]];
  readonly screens: readonly Screen[];
}

export interface ScreenProps {
  /** The `id` of the screen. */
  readonly screen: string;
  readonly locale: string;
}

/** A complete set of pages for one kind of product. */
export interface PageSet {
  readonly manifest: PageManifest;
  /** Shows one screen. A `LiveryProvider` with the `now` and the `timeZone` of the manifest stands around it. */
  readonly Show: ComponentType<ScreenProps>;
}

/** A page set whose pages are loaded one by one. `Show` suspends until its page is there. */
export interface LazyPageSet extends PageSet {
  /** Loads the page of a screen, for when somebody is about to look at it. */
  readonly load: (screen: string) => Promise<unknown>;
}
