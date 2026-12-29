/**
 * Says of a script that was built from many files which part of it comes from which file. A build with source maps
 * holds that, such as `vite build --sourcemap --minify false`.
 *
 * It has to be one that was not made smaller. That puts a function which is called once in the place of its call, also
 * into what runs when the script is loaded, and then nobody sees any more on which page it runs.
 */

const digits = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const worth = new Map([...digits].map((one, at) => [one, at]));

interface SourceMap {
  sources: string[];
  sourcesContent?: (string | null)[];
  sourceRoot?: string;
  mappings: string;
}

/** One function of a script as the browser tells of it: its first range is all of it. */
export interface Ran {
  ranges: { startOffset: number; endOffset: number; count: number }[];
}

/** Where the functions of a script stand, without the script itself: that runs wherever it is loaded. */
export function functionsOf(all: Ran[]) {
  const ranges = all.flatMap(({ ranges: [one] }) => one ?? []);
  const end = Math.max(...ranges.map((one) => one.endOffset));
  const script = ranges.findIndex((one) => one.startOffset === 0 && one.endOffset === end);
  return ranges.filter((_, at) => at !== script);
}

export class Bundle {
  /** Where a part begins, and which file it comes from: -1 for none of the source. */
  private readonly starts: number[] = [];
  private readonly of: number[] = [];
  /** The files of the source that are in it. */
  readonly files: string[];
  /** Their texts at the time when it was built, as far as the map has them. */
  readonly texts = new Map<string, string>();

  constructor(text: string, map: SourceMap, fileOf: (source: string) => string | undefined) {
    const own = map.sources.map((one) => fileOf(`${map.sourceRoot ?? ""}/${one}`));
    this.files = [...new Set(own.flatMap((one) => one ?? []))];
    for (const [at, one] of own.entries()) {
      const written = map.sourcesContent?.[at];
      if (one !== undefined && typeof written === "string") this.texts.set(one, written);
    }
    const numbers = own.map((one) => (one === undefined ? -1 : this.files.indexOf(one)));
    let begin = 0;
    let source = 0;
    let last = -1;
    for (const line of map.mappings.split(";")) {
      let column = 0;
      for (const part of line.split(",")) {
        if (!part) continue;
        const fields: number[] = [];
        let [value, shift] = [0, 0];
        for (const one of part) {
          const bits = worth.get(one) ?? 0;
          value |= (bits & 31) << shift;
          shift += 5;
          if (bits & 32) continue;
          fields.push(value & 1 ? -(value >> 1) : value >> 1);
          [value, shift] = [0, 0];
        }
        column += fields[0] ?? 0;
        source += fields[1] ?? 0;
        const at = fields.length > 1 ? (numbers[source] ?? -1) : -1;
        // What follows from the same file is one part with it.
        if (at === last) continue;
        this.starts.push(begin + column);
        this.of.push(at);
        last = at;
      }
      begin = text.indexOf("\n", begin) + 1 || text.length;
    }
  }

  /** The files of which a function ran. What is done once when the script is loaded does not count. */
  ranIn(functions: Ran[]): Set<string> {
    const all = functionsOf(functions).sort(
      (one, other) => one.startOffset - other.startOffset || other.endOffset - one.endOffset,
    );
    const found = new Set<string>();
    /** The functions around the place, from the outside. */
    const around: typeof all = [];
    let next = 0;
    const take = (from: number, to: number, file: number) => {
      const inner = around.at(-1);
      if (from < to && file >= 0 && inner && inner.count > 0) found.add(this.files[file] as string);
    };
    for (const [index, start] of this.starts.entries()) {
      const end = this.starts[index + 1] ?? Number.POSITIVE_INFINITY;
      const file = this.of[index] as number;
      let at = start;
      // Every function that begins or ends within this part changes whose work it is.
      while (at < end) {
        const inner = around.at(-1);
        const begins = all[next]?.startOffset ?? Number.POSITIVE_INFINITY;
        const ends = inner?.endOffset ?? Number.POSITIVE_INFINITY;
        const to = Math.min(end, begins, ends);
        take(at, to, file);
        at = Math.max(at, to);
        if (to === end) break;
        if (ends <= begins) around.pop();
        else around.push(all[next++] as (typeof all)[number]);
      }
    }
    return found;
  }
}

/** So long the lines of a script are not that somebody has written, or that only was put together. */
const isSmaller = (text: string) => text.length / text.split("\n").length > 300;

/** The script at an address with its map. Nothing when it has none, or when it was made smaller. */
export async function bundleAt(
  url: string,
  fileOf: (source: string) => string | undefined,
): Promise<Bundle | undefined> {
  try {
    const signal = AbortSignal.timeout(20_000);
    const answer = await fetch(url, { signal });
    const text = await answer.text();
    const [, at] = /\/\/[#@] sourceMappingURL=(\S+)\s*$/.exec(text) ?? [];
    if (!answer.ok || !at || isSmaller(text)) return undefined;
    const map = (await (await fetch(new URL(at, url), { signal })).json()) as SourceMap;
    return new Bundle(text, map, fileOf);
  } catch {
    return undefined;
  }
}
