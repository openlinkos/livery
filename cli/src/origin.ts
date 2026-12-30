import type { Item } from "./compare.ts";
import { escaped } from "./files.ts";
import type { Cause } from "./groups.ts";

/** What is known of the source: every file with its text, and which of them ran on which kind of page. */
export interface Written {
  files: Record<string, string>;
  ran: Record<string, string[]>;
  /** Folders of styles. What stands there is not written by the project. */
  without: string[];
}

const isCode = /\.([cm]?[jt]sx?|vue|svelte|astro|html)$/;
/** A file that draws something. A list of words for another language has the same words, and no form is written there. */
const isDrawn = /\.([jt]sx|vue|svelte|astro|html)$/;
const isTest = /(^|\/)(tests?|__tests__|e2e|stories|cypress)\/|\.(test|spec|stories|d)\.\w+$/;

const isOfForm = new Set<Cause["kind"]>(["required", "ticks", "form", "fields", "takes", "sends"]);

/** The lines on which these words stand as a whole text, and not as a part of one or in a comment. */
function linesOf(text: string, words: string): number[] {
  const isWhole = new RegExp(`(["'\`>])\\s*${escaped(words)}\\s*(["'\`<{])`);
  return text
    .split("\n")
    .flatMap((one, at) => (!/^\s*(\/\/|\/?\*)/.test(one) && isWhole.test(one) ? [at + 1] : []));
}

/** A form is seldom longer, so what stands further away belongs to something else. */
const reach = 60;

/**
 * Finds where a form is written, by the words that people read in it: "src/orders.tsx:40". Of the files that ran on its
 * page it is the one with its title, and of several the one with the most of its labels. When two fit as well, nobody
 * can tell, and none is named. The line is left out when the title stands on several and the labels do not tell which.
 */
export function placesIn({ files, ran, without }: Written) {
  const own = Object.keys(files).filter(
    (path) =>
      isCode.test(path) && !isTest.test(path) && !without.some((one) => path.startsWith(`${one}/`)),
  );
  const known = new Map<string, number[]>();
  const lines = (path: string, words: string) => {
    const key = `${path}\n${words}`;
    const all = known.get(key) ?? linesOf(files[path] ?? "", words);
    known.set(key, all);
    return all;
  };
  const shapes = Object.values(ran);
  const isOnAll = (path: string) => shapes.length > 1 && shapes.every((one) => one.includes(path));
  return (title: string, labels: string[], shape: string): string | undefined => {
    const here = ran[shape];
    const all = here ? own.filter((one) => here.includes(one)) : own;
    const has = (path: string, words: string) => lines(path, words).length > 0;
    // The name of a product stands in the frame, and a form about the product has the same title.
    const titled = all.filter(
      (path) =>
        title && has(path, title) && (!isOnAll(path) || labels.some((one) => has(path, one))),
    );
    const some = titled.length > 0 ? titled : all;
    const drawn = some.filter((one) => isDrawn.test(one));
    const [first, second] = (drawn.length > 0 ? drawn : some)
      .map((path) => ({
        path,
        many: labels.filter((one) => has(path, one)).length,
      }))
      .sort((one, other) => other.many - one.many);
    if (!first || first.many === second?.many) return undefined;
    if (titled.length === 0 && first.many === 0) return undefined;
    const of = (label: string) => lines(first.path, label);
    // A title can stand on a button of the page as well. The form is where most of its labels are, and the nearest.
    const places = (titled.length > 0 ? lines(first.path, title) : labels.flatMap(of))
      .map((line) => {
        const near = labels
          .flatMap((one) => Math.min(...of(one).map((it) => Math.abs(it - line))))
          .filter((one) => one <= reach);
        return { line, many: near.length, far: near.reduce((sum, one) => sum + one, 0) };
      })
      .sort((one, other) => other.many - one.many || one.far - other.far);
    const [place, other] = places;
    const isKnown = titled.length === 0 || place?.many !== other?.many || place?.far !== other?.far;
    return place && isKnown ? `${first.path}:${place.line}` : first.path;
  };
}

/** Writes into each thing of a form where that form is written. */
export function locate(items: Item[], placeOf: ReturnType<typeof placesIn>) {
  const forms = new Map<string, Cause[]>();
  for (const { cause } of items) {
    if (!cause?.form || !cause.on || !isOfForm.has(cause.kind)) continue;
    const key = `${cause.form} ${cause.on}`;
    forms.set(key, [...(forms.get(key) ?? []), cause]);
  }
  for (const all of forms.values()) {
    const [{ form = "", on = "" } = {}] = all;
    // The name of a field stands in its quotes, and other names are no words of the form.
    const at = placeOf(
      form,
      all.flatMap((one) => /^"(.*)"$/.exec(one.name)?.[1] ?? []),
      on,
    );
    if (at) for (const one of all) one.at = at;
  }
}
