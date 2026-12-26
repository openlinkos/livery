import { terminal as definition, partAttributes } from "@openlinkos/livery-spec/runtime";
import type { IDisposable, IMarker, Terminal as XTerm } from "@xterm/xterm";
import { patternOf } from "../../lists/words.ts";
import { firstRow, lineAt, placesOf } from "./lines.ts";

/** What a person is told: how many places have the words, and which of them is marked. */
export interface Found {
  readonly count: number;
  /** From 1. 0 when nothing is marked. */
  readonly current: number;
}

/** A place where the words are. */
interface Match {
  /** The first row of its line, counted from the first that this terminal ever had. */
  readonly line: number;
  /** Where it is in the text of the line. */
  readonly from: number;
  readonly to: number;
}

/** How long new lines wait until they are searched, in milliseconds. */
const patience = 100;

const isBefore = (one: Match, other: Match) =>
  one.line < other.line || (one.line === other.line && one.from < other.from);

/** The first place in a sorted list for which something holds. */
function firstOf(matches: readonly Match[], holds: (match: Match) => boolean): number {
  let [low, high] = [0, matches.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    const match = matches[middle];
    if (match && holds(match)) high = middle;
    else low = middle + 1;
  }
  return low;
}

/**
 * Finds words in a terminal, on the screen and in the lines that have left it, and marks those in
 * view. Lines that have left the screen do not change any more: each is searched once, and what a
 * program writes costs only the lines that it writes. It is there only while a person is finding.
 */
export class Finder {
  readonly #terminal: XTerm;
  readonly #tell: (found: Found) => void;
  readonly #listeners: IDisposable[];
  readonly #layer = document.createElement("div");
  #words = "";
  #matches: Match[] = [];
  #current: Match | undefined;
  /** Which match was marked before everything had to be searched anew. */
  #place: number | undefined;
  /** How many rows have been dropped from the start since this began. */
  #dropped = 0;
  /** All matches in the rows before this one are final. It moves with the lines. */
  #settled: { readonly marker: IMarker; readonly row: number } | undefined;
  #drawn = "";
  #marks = new Map<string, HTMLElement>();
  #waiting: ReturnType<typeof setTimeout> | undefined;

  constructor(terminal: XTerm, tell: (found: Found) => void) {
    this.#terminal = terminal;
    this.#tell = tell;
    const again = () => {
      // Broken at other places, it is still the third match of seven.
      this.#place ??= this.#at();
      this.#forget();
      this.#soon();
    };
    this.#listeners = [
      terminal.onWriteParsed(() => this.#soon()),
      // It draws in the same frame, so a mark never lies beside its words.
      terminal.onRender(() => this.#draw()),
      // Lines are broken at other places.
      terminal.onResize(again),
      terminal.buffer.onBufferChange(again),
      // The program empties everything.
      terminal.parser.registerEscHandler({ final: "c" }, () => {
        again();
        return false;
      }),
    ];
    Object.assign(this.#layer.style, { position: "absolute", inset: "0", pointerEvents: "none" });
    this.#layer.setAttribute("aria-hidden", "true");
    terminal.element?.querySelector(".xterm-screen")?.append(this.#layer);
  }

  dispose(): void {
    clearTimeout(this.#waiting);
    for (const listener of this.#listeners) listener.dispose();
    this.#settled?.marker.dispose();
    this.#layer.remove();
  }

  /** Looks for other words, and goes to the newest place that is not below the view. */
  search(words: string): void {
    this.#words = words;
    this.#current = undefined;
    this.#place = undefined;
    this.#forget();
    this.#read();
    const { active } = this.#terminal.buffer;
    const bottom = this.#dropped + active.viewportY + this.#terminal.rows;
    // In a terminal one looks back.
    const below = firstOf(this.#matches, ({ line }) => line >= bottom);
    this.#show(this.#matches[Math.max(0, below - 1)]);
  }

  /** Goes to the next place, or to the one before, and around at the end. */
  step(by: 1 | -1): void {
    const { length } = this.#matches;
    if (length === 0) return;
    const now = this.#at();
    this.#show(this.#matches[(now < 0 ? (by > 0 ? 0 : length - 1) : now + by + length) % length]);
  }

  /** The place that is marked. When its words are gone, the nearest before it. */
  #at(): number {
    const current = this.#current;
    if (!current || this.#matches.length === 0) return -1;
    return Math.max(0, firstOf(this.#matches, (match) => isBefore(current, match)) - 1);
  }

  #soon(): void {
    this.#waiting ??= setTimeout(() => {
      this.#waiting = undefined;
      this.#read();
      this.#say();
    }, patience);
  }

  #forget(): void {
    this.#settled?.marker.dispose();
    this.#settled = undefined;
    this.#matches = [];
    this.#drawn = "";
  }

  /** Searches what has not been searched yet, and what can have changed. */
  #read(): void {
    const { active } = this.#terminal.buffer;
    let from = 0;
    if (this.#settled) {
      const { marker, row } = this.#settled;
      // Rows that were dropped at the start take their matches along.
      if (marker.isDisposed) this.#forget();
      else {
        this.#dropped += row - marker.line;
        from = marker.line;
      }
    }
    const dropped = this.#dropped;
    const gone = firstOf(this.#matches, ({ line }) => line >= dropped);
    const kept = firstOf(this.#matches, ({ line }) => line >= dropped + from);
    this.#matches = this.#matches.slice(gone, kept);

    if (this.#words !== "") {
      const pattern = patternOf(this.#words);
      for (let first = from; first < active.length; ) {
        const { rows } = lineAt(active, first);
        for (const { 0: found, index } of rows.join("").matchAll(pattern)) {
          this.#matches.push({ line: dropped + first, from: index, to: index + found.length });
        }
        first += rows.length;
      }
    }

    // What is on the screen can still be written over.
    this.#settled?.marker.dispose();
    this.#settled = undefined;
    const row = firstRow(active, active.baseY);
    const marker =
      active.type === "normal"
        ? this.#terminal.registerMarker(row - active.baseY - active.cursorY)
        : undefined;
    if (marker) this.#settled = { marker, row };
    if (this.#place !== undefined) this.#current = this.#matches[this.#place];
    this.#place = undefined;
    this.#drawn = "";
    this.#draw();
  }

  #show(match: Match | undefined): void {
    this.#current = match;
    if (match) {
      const { active } = this.#terminal.buffer;
      const [place] = this.#placesOf(match);
      const row = place?.row ?? 0;
      const inView = row >= active.viewportY && row < active.viewportY + this.#terminal.rows;
      if (!inView) this.#terminal.scrollToLine(Math.max(0, row - (this.#terminal.rows >> 1)));
    }
    this.#drawn = "";
    this.#draw();
    this.#say();
  }

  #say(): void {
    this.#tell({ count: this.#matches.length, current: this.#at() + 1 });
  }

  #placesOf({ line, from, to }: Match) {
    const { active } = this.#terminal.buffer;
    return placesOf(active, lineAt(active, line - this.#dropped), from, to);
  }

  /** Puts a mark over every match in view. */
  #draw(): void {
    const { cols, rows, element, buffer } = this.#terminal;
    const { viewportY } = buffer.active;
    const screen = element?.querySelector<HTMLElement>(".xterm-screen");
    const width = Number.parseFloat(screen?.style.width ?? "") / cols;
    const height = Number.parseFloat(screen?.style.height ?? "") / rows;
    const state = [viewportY, cols, rows, width, height].join(" ");
    if (state === this.#drawn || !(width > 0)) return;
    this.#drawn = state;

    const current = this.#matches[this.#at()];
    const marks = new Map<string, HTMLElement>();
    const top = this.#dropped + firstRow(buffer.active, viewportY);
    const bottom = this.#dropped + viewportY + rows;
    let index = firstOf(this.#matches, ({ line }) => line >= top);
    for (let match = this.#matches[index]; match; match = this.#matches[++index]) {
      if (match.line >= bottom) break;
      for (const { row, start, end } of this.#placesOf(match)) {
        if (row < viewportY || row >= viewportY + rows) continue;
        const key = `${match.line} ${match.from} ${this.#dropped + row - match.line}`;
        const mark = this.#marks.get(key) ?? document.createElement("span");
        this.#marks.delete(key);
        marks.set(key, mark);
        const highlighted = match === current;
        for (const [name, value] of Object.entries(
          partAttributes(definition, "match", { highlighted }),
        )) {
          if (value === undefined) mark.removeAttribute(name);
          else if (mark.getAttribute(name) !== value) mark.setAttribute(name, value);
        }
        Object.assign(mark.style, {
          position: "absolute",
          left: `${start * width}px`,
          top: `${(row - viewportY) * height}px`,
          width: `${(end - start) * width}px`,
          height: `${height}px`,
        });
        if (!mark.isConnected) this.#layer.append(mark);
      }
    }
    for (const mark of this.#marks.values()) mark.remove();
    this.#marks = marks;
  }
}
