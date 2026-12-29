import { existsSync } from "node:fs";
import { join } from "node:path";
import { readJson } from "./files.ts";
import { paths, write } from "./project.ts";
import { lasting } from "./say.ts";

/** The parts of the work, in the order in which they are done. */
export type Part = "pages" | "forms" | "data" | "flows" | "losses";
/** What was gathered of the interface before the change, or of the one after it. */
export type As = "before" | "after";
/** How long each part took, in milliseconds. */
type Took = Partial<Record<Part, number>>;

const partNames: Record<Part, string> = {
  pages: "opening every page and what a press opens on it",
  forms: "filling in and sending every form",
  data: "changing each field of the data to see which page shows it",
  flows: "going through the flows",
  losses: "taking things away to see whether that is noticed",
};

const timesPath = `${paths.cache}/times.json`;
const each = 60_000;
/** Of fewer things nobody can tell how long the others take. */
const enough = 10;

/** "about 9 min" */
const about = (ms: number) =>
  ms < 60_000 ? "less than a minute" : `about ${Math.round(ms / 60_000)} min`;

interface State {
  what: string;
  done: number;
  waiting: number;
  /** Since this part has begun. */
  ms: number;
  /** How long the parts after it took the last time. */
  after?: number;
}

/** How far it is, and how long it takes from here. What is found on the way comes to it. */
export function progressText({ what, done, waiting, ms, after }: State): string {
  const left =
    done >= enough && waiting > 0
      ? `At this pace ${about((ms / done) * waiting)} more for this part`
      : undefined;
  const rest = after ? `${about(after)} for the parts after it, by the last time` : undefined;
  const words = [left, rest].filter(Boolean).join(", and ");
  return `  ${what}: ${done.toLocaleString("en")} done, ${waiting.toLocaleString("en")} more are known, after ${lasting(ms)}.${words ? ` ${words[0]?.toUpperCase()}${words.slice(1)}.` : ""}`;
}

/** Says beside the report which part of the work has begun and how far it is, and afterwards how long each took. */
export class Work {
  private readonly parts: Part[];
  private readonly began: { part: Part; at: number }[] = [];
  private last: Took;
  private readonly keep: ((took: Took) => void) | undefined;
  private state: Omit<State, "ms" | "after"> | undefined;
  private since = Date.now();
  private readonly clock: NodeJS.Timeout;

  /** With a project it knows how long the same took the last time. */
  constructor(parts: Part[], project?: { root: string; as: As }) {
    this.parts = parts;
    const path = project && join(project.root, timesPath);
    const known = path && existsSync(path) ? readJson<Partial<Record<As, Took>>>(path) : {};
    // The first comparison looks at as much as the record did.
    this.last = (project && (known[project.as] ?? known.before)) ?? {};
    this.keep =
      project && ((took) => write(project.root, timesPath, { ...known, [project.as]: took }));
    // Whoever reads this may take a silent command for a stuck one, so it speaks also when nothing is done.
    this.clock = setInterval(() => this.say(), each);
    this.clock.unref();
  }

  /** Only some of the pages are looked at, so what a complete run took says nothing. */
  isShort() {
    this.last = {};
  }

  private after(part: Part | undefined) {
    const later = part ? this.parts.slice(this.parts.indexOf(part) + 1) : [];
    return later.reduce((all, one) => all + (this.last[one] ?? 0), 0);
  }

  private say() {
    if (!this.state) return;
    const ms = Date.now() - this.since;
    const after = this.after(this.began.at(-1)?.part);
    console.error(progressText({ ...this.state, ms, after }));
  }

  begin = (part: Part) => {
    if (this.began.length === 0) {
      const all = this.parts.filter((one) => this.last[one] !== undefined);
      const took = all.reduce((sum, one) => sum + (this.last[one] ?? 0), 0);
      if (took > 0)
        console.error(
          `The last complete one took ${lasting(took)}: ${all.map((one) => `${one} ${lasting(this.last[one] ?? 0)}`).join(", ")}. Every minute this says how far it is.`,
        );
    }
    this.began.push({ part, at: Date.now() });
    console.error(`${this.parts.indexOf(part) + 1} of ${this.parts.length}: ${partNames[part]}`);
  };

  /** For a loop of the work: it is called with what is done and what is known to come. */
  telling = (what: string) => {
    this.since = Date.now();
    this.state = { what, done: 0, waiting: 0 };
    return (done: number, waiting: number) => {
      this.state = { what, done, waiting };
    };
  };

  /** The same for a list, of which every part is told when it is done. */
  countdown = (what: string, many: number) => {
    const tell = this.telling(what);
    let done = 0;
    tell(0, many);
    return () => tell(++done, many - done);
  };

  private get took(): Took {
    const now = Date.now();
    return Object.fromEntries(
      this.began.map(({ part, at }, index) => [part, (this.began[index + 1]?.at ?? now) - at]),
    );
  }

  /** Nothing is told any more. When all of it was done, the next run knows how long that takes. */
  end({ isWhole = false } = {}) {
    clearInterval(this.clock);
    this.state = undefined;
    if (isWhole && this.began.length === this.parts.length) this.keep?.(this.took);
  }

  /** Nothing when everything was known from an earlier run. */
  get words(): string[] {
    if (this.began.length === 0) return [];
    const took = Object.entries(this.took) as [Part, number][];
    const all = took.reduce((sum, [, ms]) => sum + ms, 0);
    return [
      `It took ${lasting(all)}: ${took.map(([part, ms]) => `${part} ${lasting(ms)}`).join(", ")}.`,
    ];
  }
}
