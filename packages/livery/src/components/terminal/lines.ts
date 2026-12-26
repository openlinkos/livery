import type { IBuffer, IBufferLine } from "@xterm/xterm";

/** One line of text as a program wrote it. On a narrow screen it can take several rows. */
export interface Line {
  /** The number of its first row in the buffer. */
  readonly first: number;
  /** The text of each of its rows. */
  readonly rows: readonly string[];
}

/** Longer than this, a line is not looked at as a whole for one row of it. */
const most = 2048;

/** The first row of the line that a row belongs to. */
export function firstRow(buffer: IBuffer, row: number): number {
  let first = row;
  while (first > 0 && buffer.getLine(first)?.isWrapped) first--;
  return first;
}

/** The line that begins with a row. */
export function lineAt(buffer: IBuffer, first: number): Line {
  const rows: string[] = [];
  let line = buffer.getLine(first);
  for (let row = first; line; row++) {
    const next = buffer.getLine(row + 1);
    const goesOn = next?.isWrapped === true;
    rows.push(textOf(line, goesOn ? next : undefined));
    line = goesOn ? next : undefined;
  }
  return { first, rows };
}

/**
 * The part of a line around one of its rows in which an address can stand: it goes on over the end of
 * a row, and never over a space.
 */
export function stretchAt(buffer: IBuffer, row: number): Line {
  const read = (at: number) => {
    const line = buffer.getLine(at);
    const next = buffer.getLine(at + 1);
    return line && textOf(line, next?.isWrapped ? next : undefined);
  };
  const rows = [read(row) ?? ""];
  let first = row;
  let length = 0;
  while (first > 0 && length < most && buffer.getLine(first)?.isWrapped) {
    const before = read(--first) ?? "";
    rows.unshift(before);
    length += before.length;
    if (before.includes(" ")) break;
  }
  length = 0;
  for (let next = row + 1; length < most && buffer.getLine(next)?.isWrapped; next++) {
    const after = read(next) ?? "";
    rows.push(after);
    length += after.length;
    if (after.includes(" ")) break;
  }
  return { first, rows };
}

function textOf(line: IBufferLine, next: IBufferLine | undefined): string {
  const text = line.translateToString(next === undefined);
  // A letter that takes two columns goes to the next row when only one is left, and leaves it empty.
  const left =
    next?.getCell(0)?.getWidth() === 2 && line.getCell(line.length - 1)?.getChars() === "";
  return left ? text.slice(0, -1) : text;
}

/** Where a piece of a line is on the screen: a row and the columns in it, the last one not included. */
export interface Place {
  readonly row: number;
  readonly start: number;
  readonly end: number;
}

/** Where the letters from one place in the text of a line to another are drawn, one for each row. */
export function placesOf(
  buffer: IBuffer,
  { first, rows }: Line,
  from: number,
  to: number,
): Place[] {
  const places: Place[] = [];
  let before = 0;
  for (const [index, text] of rows.entries()) {
    const start = Math.max(0, from - before);
    const end = Math.min(text.length, to - before);
    if (start < end) places.push(columnsOf(buffer, first + index, start, end));
    before += text.length;
    if (before >= to) break;
  }
  return places;
}

/** A letter can take two columns, and several signs can stand in one. */
function columnsOf(buffer: IBuffer, row: number, from: number, to: number): Place {
  const line = buffer.getLine(row);
  let cell = line?.getCell(0);
  let read = 0;
  let start = -1;
  for (let column = 0; line && column < line.length; column++) {
    cell = line.getCell(column, cell);
    if (!cell || cell.getWidth() === 0) continue;
    read += cell.getChars().length || 1;
    if (start < 0 && read > from) start = column;
    if (read >= to) return { row, start, end: column + cell.getWidth() };
  }
  return { row, start: Math.max(0, start), end: line?.length ?? 0 };
}
