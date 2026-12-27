import { existsSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { type Source, sources, withoutComments } from "./files.ts";
import type { Frame, Tools } from "./measure.ts";
import type { Lock } from "./project.ts";

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

interface SourceMap {
  sources: string[];
  mappings: string;
}

/** The numbers in one part of a source map. */
function numbersIn(part: string): number[] {
  const found: number[] = [];
  let [value, shift] = [0, 0];
  for (const letter of part) {
    const digit = letters.indexOf(letter);
    value += (digit & 31) << shift;
    if (digit & 32) shift += 5;
    else {
      found.push(value & 1 ? -(value >>> 1) : value >>> 1);
      [value, shift] = [0, 0];
    }
  }
  return found;
}

/** The line of the source from which a place in a built file comes. */
export function lineIn(
  map: SourceMap,
  line: number,
  column: number,
): { source: string; line: number } | undefined {
  let [source, original] = [0, 0];
  let found: { source: string; line: number } | undefined;
  for (const [at, text] of map.mappings.split(";").entries()) {
    let from = 0;
    for (const part of text.split(",")) {
      if (!part) continue;
      const [a = 0, b, c] = numbersIn(part);
      from += a;
      if (b === undefined || c === undefined) continue;
      source += b;
      original += c;
      if (at === line - 1 && from <= column - 1)
        found = { source: map.sources[source] ?? "", line: original + 1 };
    }
    if (at >= line - 1) break;
  }
  return found;
}

export interface Place {
  file: string;
  line: number;
}
export interface Cause {
  /** Where the rule of the style sheet stands, or else the element. */
  at?: Place;
  selector?: string;
  /** Where the project uses the component. */
  usedIn?: Place;
}

/** Finds the lines of the source that an element and its look come from. */
export class Places {
  private readonly root: string;
  private readonly lock: Lock | undefined;
  private readonly files: Source[];
  private readonly maps = new Map<string, Promise<SourceMap | undefined>>();

  constructor(root: string, lock: Lock | undefined, source: string[]) {
    this.root = resolve(root);
    this.lock = lock;
    this.files = sources(root, source);
  }

  private mapOf(url: string) {
    const known = this.maps.get(url);
    if (known) return known;
    const map = fetch(url)
      .then((answer) => answer.text())
      .then((text) => {
        const inline = /\/\/# sourceMappingURL=data:application\/json;[^,]*base64,([\w+/=]+)/g;
        const last = [...text.matchAll(inline)].at(-1)?.[1];
        return last
          ? (JSON.parse(Buffer.from(last, "base64").toString("utf8")) as SourceMap)
          : undefined;
      })
      .catch(() => undefined);
    this.maps.set(url, map);
    return map;
  }

  private async placeOf(frame: Frame): Promise<Place | undefined> {
    const path = decodeURIComponent(new URL(frame.url).pathname).replace(/^\/@fs/, "");
    const file = [join(this.root, path), path].find((one) => existsSync(one) && !one.endsWith("/"));
    if (!file) return undefined;
    const map = await this.mapOf(frame.url);
    const found = map && lineIn(map, frame.line, frame.column);
    const own = relative(this.root, file).split("\\").join("/");
    return own.startsWith("..") ? undefined : { file: own, line: found?.line ?? frame.line };
  }

  /** The line in a style sheet at which the rule with this selector stands. */
  private ruleAt(selector: string, properties: string[], hint?: string): Place | undefined {
    const from = hint && relative(this.root, hint.replace(/\?.*$/, "")).split("\\").join("/");
    const names = [...selector.matchAll(/[.#][\w-]+|\[[^\]]+\]/g)].map((one) => one[0]);
    const last = names.filter((one) => one.startsWith(".")).at(-1) ?? names.at(-1) ?? selector;
    let best: { place: Place; points: number } | undefined;
    for (const { path, text } of this.files) {
      if (!/\.(css|scss|less|vue|svelte)$/.test(path)) continue;
      const clean = withoutComments(text);
      for (let at = clean.indexOf(last); at >= 0; at = clean.indexOf(last, at + 1)) {
        if (/[\w-]/.test(clean[at + last.length] ?? "") && !last.endsWith("]")) continue;
        const open = clean.indexOf("{", at);
        const start =
          Math.max(
            clean.lastIndexOf("}", at),
            clean.lastIndexOf(";", at),
            clean.lastIndexOf("{", at),
          ) + 1;
        if (open < 0 || /[;}]/.test(clean.slice(at, open))) continue;
        const head = clean.slice(start, open);
        const body = clean.slice(open, clean.indexOf("}", open));
        const points =
          (path === from ? 8 : 0) +
          names.filter((one) => head.includes(one)).length * 2 +
          (properties.some((one) => new RegExp(`(^|[\\s;{])${one}\\s*:`).test(body)) ? 5 : 0) +
          (/:hover/.test(selector) === /:hover/.test(head) ? 2 : 0) -
          head.length / 1000;
        if (!best || points > best.points)
          best = { place: { file: path, line: clean.slice(0, at).split("\n").length }, points };
      }
    }
    return best?.place;
  }

  /** The only line in which one of the class names or the words stand. */
  private searched(classes: string[], words: string): Place | undefined {
    for (const wanted of [words.length > 3 ? words : "", ...classes]) {
      if (!wanted) continue;
      const hits = this.files
        .filter((one) => /\.(tsx|jsx|vue|svelte|html|astro|ts|js)$/.test(one.path))
        .flatMap(({ path, text }) =>
          text
            .split("\n")
            .flatMap((line, at) => (line.includes(wanted) ? [{ file: path, line: at + 1 }] : [])),
        );
      const [first] = hits;
      if (first && hits.length <= 3) return first;
    }
    return undefined;
  }

  async causeOf(
    { frames, rule, classes, words }: ReturnType<Tools["where"]>,
    properties: string[],
  ): Promise<Cause> {
    const chain: Place[] = [];
    for (const [first] of frames) {
      const place = first && (await this.placeOf(first));
      if (place) chain.push(place);
    }
    const inStyle = (place: Place) =>
      Boolean(this.lock && place.file.startsWith(`${this.lock.path}/`));
    const css = rule && this.ruleAt(rule.selector, properties, rule.file);
    const own = chain[0] ?? this.searched(classes, words);
    const at = css ?? own;
    const used =
      chain.find((place) => !inStyle(place)) ?? (css && own && !inStyle(own) ? own : undefined);
    return {
      ...(at && { at }),
      ...(css && rule && { selector: rule.selector.replace(/\s+/g, " ") }),
      ...(used && (used.file !== at?.file || used.line !== at?.line) && { usedIn: used }),
    };
  }

  /** Whether a file belongs to the style and is as it was copied. Then the mistake is one of the style. */
  isOfStyle(file: string, hash: (data: Buffer) => string): boolean {
    const { lock } = this;
    if (!lock || !file.startsWith(`${lock.path}/`)) return false;
    const path = join(this.root, file);
    return (
      existsSync(path) && lock.files[file.slice(lock.path.length + 1)] === hash(readFileSync(path))
    );
  }
}
