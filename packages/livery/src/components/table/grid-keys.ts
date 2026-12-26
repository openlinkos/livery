import { partSelector, table } from "@openlinkos/livery-spec/runtime";
import {
  type FocusEvent,
  type KeyboardEvent,
  type RefObject,
  useLayoutEffect,
  useRef,
} from "react";
import { controlsIn, isOfInputMethod, stillThere, useOneStop } from "../../foundation/index.ts";
import { actsOf } from "./Row.tsx";

/**
 * Moves the focus through a table with the keys of the ARIA grid pattern. The whole table is one
 * stop of the Tab key, whatever stands in its cells.
 *
 * A stop is what an arrow key leads to: every control in a cell, or the cell itself when it has
 * none. When the line with the focus goes away, the cell that takes its place gets it and not a
 * control in it: whoever deletes with Enter would delete the next one with a second press.
 *
 * The project's controls keep their own `tabindex`: see `useOneStop`.
 *
 * What an open row shows is one stop as well, however much is in it. In there the keys belong to
 * what the project has put there. Tab goes in, through it and then out of the table, and Escape goes
 * back to the stop.
 */
interface Place {
  /** 0 is the header, 1 the first line below it. */
  readonly line: number;
  readonly cell: number;
  /** Which control of the cell, or -1 for the cell itself although it has some. */
  readonly stop: number;
}

interface GridKeys {
  readonly grid: RefObject<HTMLTableElement | null>;
  /** How many lines there are below the header, whether they are drawn or not. */
  readonly lines: number;
  /** Has to draw a line, so that it can be focused. Called when the focus moves to it. */
  readonly draw: (line: number) => void;
  /**
   * The line to go to when the one with the focus is hidden: the row that was closed over it. 0 when
   * there is none, because the row is gone.
   */
  readonly instead: () => number;
  /** Chooses the row of a line, or ends that. `range`: with all rows since the last choice. */
  readonly choose?: ((line: number, range: boolean) => void) | undefined;
  readonly chooseAll?: (() => void) | undefined;
  /** The first cell that a person comes to with the Tab key. */
  readonly start: number;
}

const pickerSelector = partSelector(table, "picker");
const detailSelector = partSelector(table, "detail");
const contentSelector = partSelector(table, "content");

/** Controls that need the arrow keys, letters or Escape for themselves. */
const editors =
  'input:not([type="checkbox"], [type="radio"], [type="button"]), select, textarea, ' +
  '[contenteditable="true"], [role="combobox"], [role="slider"], [role="spinbutton"]';

/** What the arrow keys stop at in a cell. */
function stopsIn(cell: HTMLElement): readonly HTMLElement[] {
  if (cell.matches(contentSelector)) return [cell];
  const found = controlsIn(cell).filter((element) => !element.matches(editors));
  return found.length > 0 ? found : [cell];
}

function lineAt(grid: HTMLTableElement, line: number): HTMLTableRowElement | undefined {
  if (line === 0) return grid.tHead?.rows[0];
  return stillThere(grid.tBodies[0]?.rows ?? []).find(
    (row) => row.dataset.index === String(line - 1),
  );
}

/** The cell of this table that something stands in. What stands under a row can hold a table too. */
function cellAround(grid: HTMLTableElement, element: Element): HTMLTableCellElement | undefined {
  let cell = element.closest<HTMLTableCellElement>("td, th");
  while (cell && cell.closest("table") !== grid) {
    cell = cell.closest("table")?.parentElement?.closest<HTMLTableCellElement>("td, th") ?? null;
  }
  return cell ?? undefined;
}

/** What the browser passes over with one Tab: a table in there, or the control itself. */
function outermost(content: HTMLElement, control: HTMLElement): HTMLElement {
  let found = control;
  for (let one = control; one !== content && one.parentElement; one = one.parentElement) {
    if (one.matches('[role="grid"], [role="treegrid"]')) found = one;
  }
  return found;
}

function placeOf(grid: HTMLTableElement, element: Element): Place | undefined {
  const cell = cellAround(grid, element);
  const row = cell?.closest("tr");
  if (!cell || !row) return undefined;
  const line = row.dataset.index === undefined ? 0 : Number(row.dataset.index) + 1;
  const stops = stopsIn(cell);
  const stop = stops.findIndex((one) => one.contains(element));
  const isCell = element === cell && stops[0] !== cell;
  return { line, cell: cell.cellIndex, stop: isCell ? -1 : Math.max(0, stop) };
}

export function useGridKeys({ grid, lines, draw, instead, choose, chooseAll, start }: GridKeys) {
  const place = useRef<Place>({ line: 0, cell: start, stop: 0 });
  /** Where the focus has to go as soon as the line is drawn. */
  const wanted = useRef<Place>(undefined);
  const inside = useRef(false);
  const { cameIn, leave, onFocusCapture } = useOneStop(grid);
  /** The space bar was used here when it went down, so nobody else gets it when it comes up. */
  const spaceUsed = useRef(false);

  const focus = ({ line, cell, stop }: Place): boolean => {
    const row = grid.current && lineAt(grid.current, line);
    const target = row?.cells[Math.min(cell, row.cells.length - 1)];
    if (!target) return false;
    const stops = stopsIn(target);
    const element = stops[Math.min(stop, stops.length - 1)] ?? target;
    element.focus({ preventScroll: true });
    // The first column can be held at the start, over the others.
    const held = row.querySelector<HTMLElement>("th");
    const covers = held && getComputedStyle(held).position === "sticky";
    const box = grid.current?.parentElement;
    if (box) box.style.scrollPaddingInlineStart = covers ? `${held.offsetWidth}px` : "";
    // Unlike the browser's own way, this keeps clear of what is held at the edges.
    target.scrollIntoView({ block: "nearest", inline: "nearest" });
    return true;
  };

  const go = (next: Place) => {
    const line = Math.min(Math.max(next.line, 0), lines);
    const to = { ...next, line };
    draw(line);
    if (!focus(to)) wanted.current = to;
  };

  // After every drawing: rows move, come and go under the focus.
  useLayoutEffect(() => {
    const table = grid.current;
    if (!table) return;
    const to = wanted.current;
    if (to) {
      if (focus(to)) wanted.current = undefined;
      return;
    }
    const { activeElement, body } = table.ownerDocument;
    if (inside.current && (activeElement === body || !activeElement)) {
      go({ ...place.current, line: instead() || place.current.line, stop: -1 });
    } else if (activeElement && table.contains(activeElement)) {
      keep(table, activeElement);
    }
  });

  /** Remembers where the focus is. Going on from a line with a single cell keeps the column. */
  const keep = (table: HTMLTableElement, element: Element) => {
    const now = placeOf(table, element);
    if (!now) return undefined;
    const isAlone = now.line > 0 && cellAround(table, element)?.closest("tr")?.cells.length === 1;
    place.current = isAlone ? { ...place.current, line: now.line } : now;
    return now;
  };

  const onFocus = (event: FocusEvent<HTMLTableElement>) => {
    const table = grid.current;
    const { target } = event;
    // What a cell opens, such as a menu, is inside for React and not in the table. When its row goes
    // with it, the focus was here all the same.
    inside.current = true;
    if (!table?.contains(target)) return;
    if (cameIn(event)) return go(place.current);
    const now = keep(table, target);
    if (now) draw(now.line);
  };

  const onBlur = (event: FocusEvent<HTMLTableElement>) => {
    if (grid.current?.contains(event.relatedTarget)) return;
    inside.current = false;
    wanted.current = undefined;
  };

  const sideways = (step: number) => {
    const { line, cell, stop } = place.current;
    const row = grid.current && lineAt(grid.current, line);
    if (!row || row.cells.length === 1) return;
    const here = row.cells[cell];
    const count = here ? stopsIn(here).length : 1;
    if (stop + step >= 0 && stop + step < count) return go({ line, cell, stop: stop + step });
    const next = row.cells[cell + step];
    if (next) go({ line, cell: cell + step, stop: step > 0 ? 0 : stopsIn(next).length - 1 });
  };

  const page = () => {
    const table = grid.current;
    const line = table && lineAt(table, place.current.line);
    const box = table?.parentElement;
    if (!line || !box) return 1;
    const row = line.matches(detailSelector) ? line.previousElementSibling : line;
    return Math.max(1, Math.floor(box.clientHeight / (row as HTMLElement).offsetHeight) - 2);
  };

  /**
   * Tab goes from an open row to the first control in what it shows, and through these. The browser
   * does most of it. Says whether the focus stays in the table.
   */
  const goThrough = (cell: HTMLElement, event: KeyboardEvent<HTMLTableElement>): boolean => {
    const target = event.target as HTMLElement;
    const isInside = cell.matches(contentSelector);
    const under = cell.closest("tr")?.nextElementSibling;
    const content = isInside
      ? cell
      : under?.matches(detailSelector) && under.querySelector<HTMLElement>(contentSelector);
    if (!content || (event.shiftKey && target === cell) || (event.shiftKey && !isInside))
      return false;
    const inside = controlsIn(content);
    if (!isInside) {
      const [first] = inside;
      if (first) event.preventDefault();
      first?.focus();
      return first !== undefined;
    }
    if (target === cell) return inside.length > 0;
    // A table in there is one stop for its part, whatever stands in it.
    const stop = outermost(content, target);
    const where = event.shiftKey
      ? Node.DOCUMENT_POSITION_PRECEDING
      : Node.DOCUMENT_POSITION_FOLLOWING;
    if (inside.some((one) => !stop.contains(one) && stop.compareDocumentPosition(one) & where)) {
      return true;
    }
    // Whatever has the focus in there need not know that the focus goes away from all of it.
    event.stopPropagation();
    if (!event.shiftKey) return false;
    event.preventDefault();
    content.focus();
    return true;
  };

  /** Scrolls through what is higher than the room, before the focus goes on. */
  const readOn = (cell: HTMLElement, step: number): boolean => {
    const box = grid.current?.parentElement;
    if (!box || !cell.matches(contentSelector)) return false;
    const room = box.getBoundingClientRect();
    const { top, bottom } = cell.getBoundingClientRect();
    const head = grid.current?.tHead?.offsetHeight ?? 0;
    const hidden = step > 0 ? bottom - room.bottom : room.top + head - top;
    if (hidden <= 1) return false;
    box.scrollTop += step * Math.min(hidden, (room.height - head) / 2);
    return true;
  };

  const onKeyDownCapture = (event: KeyboardEvent<HTMLTableElement>) => {
    const table = grid.current;
    const target = event.target as HTMLElement;
    if (!table?.contains(target) || isOfInputMethod(event)) return;
    const { key, shiftKey } = event;
    const cell = cellAround(table, target);
    if (key === "Tab") {
      if (!cell || !goThrough(cell, event)) leave(shiftKey);
      return;
    }
    const isDetail = cell?.matches(contentSelector);
    if (isDetail && target !== cell) return;
    if (target.matches(editors)) {
      if (key === "Escape") cell?.focus();
      return;
    }

    const { line, cell: column, stop } = place.current;
    const command = event.ctrlKey || event.metaKey;
    const forward = getComputedStyle(table).direction === "rtl" ? "ArrowLeft" : "ArrowRight";
    const end = Number.MAX_SAFE_INTEGER;
    const onCell = target === cell;
    const moves: Record<string, () => unknown> = {
      ArrowUp: () =>
        (!command && cell && readOn(cell, -1)) ||
        go({ line: command ? 0 : line - 1, cell: column, stop: Math.max(0, stop) }),
      ArrowDown: () =>
        (!command && cell && readOn(cell, 1)) ||
        go({ line: command ? lines : line + 1, cell: column, stop: Math.max(0, stop) }),
      ArrowLeft: () => sideways(forward === "ArrowLeft" ? 1 : -1),
      ArrowRight: () => sideways(forward === "ArrowRight" ? 1 : -1),
      Home: () => go({ line: command ? 0 : line, cell: 0, stop: 0 }),
      End: () => go({ line: command ? lines : line, cell: end, stop: end }),
      PageUp: () => go({ line: line - page(), cell: column, stop }),
      PageDown: () => go({ line: line + page(), cell: column, stop }),
    };
    let act = event.altKey ? undefined : moves[key];
    if (key === "a" && command && chooseAll) act = chooseAll;
    // On the box of the row as well, which knows nothing of Shift.
    const box = cell?.matches(pickerSelector);
    if (key === " " && choose && !isDetail && line > 0 && (onCell || box || target.matches("a"))) {
      spaceUsed.current = true;
      // A key that is held down comes again and again.
      act = () => event.repeat || choose(line, shiftKey);
    }
    if (key === "Enter" && onCell) {
      const editor = cell?.querySelector<HTMLElement>(editors);
      const row = target.closest("tr");
      const opener = row && line > 0 && actsOf(row);
      if (isDetail) act = () => controlsIn(target)[0]?.focus();
      else if (editor) act = () => editor.focus();
      else if (stop < 0) act = () => go({ line, cell: column, stop: 0 });
      else if (opener) act = () => opener.click();
    }
    if (!act) return;
    // Before the control sees it: a button that opens a menu would open it at an arrow key.
    event.preventDefault();
    event.stopPropagation();
    act();
  };

  /** A box is ticked when the space bar comes up. Here the row is chosen by then. */
  const onKeyUpCapture = (event: KeyboardEvent<HTMLTableElement>) => {
    if (event.key !== " " || !spaceUsed.current) return;
    spaceUsed.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  /** What stands under a row hears Escape first: it may close something of its own with it. */
  const onKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
    const table = grid.current;
    const target = event.target as HTMLElement;
    if (event.key !== "Escape" || event.defaultPrevented || !table?.contains(target)) return;
    const cell = cellAround(table, target);
    if (cell?.matches(contentSelector) && cell !== target) cell.focus();
  };

  return { onFocus, onFocusCapture, onBlur, onKeyDown, onKeyDownCapture, onKeyUpCapture };
}
