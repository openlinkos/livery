import { isMover, type Mover, whenAllDone } from "./running.ts";

/** What React has taken out and what is there again until it has left. */
const leaving = new Set<Element>();
export const isLeaving = (node: Node): boolean => node instanceof Element && leaving.has(node);

/** What React has taken out and what is still seen while it goes, around an element. */
export function leavingAround(element: Element): Element | undefined {
  if (leaving.size === 0) return undefined;
  let one: Element | null = element;
  while (one && !leaving.has(one)) one = one.parentElement;
  return one ?? undefined;
}

/** For whoever looks for entries in the page: without those that are only seen until they left. */
export const stillThere = <Found extends Element>(found: Iterable<Found>): Found[] =>
  [...found].filter((element) => leavingAround(element) === undefined);

/** What begins again when it is put into the document a second time: a page, a film, a program. */
const restarts = "iframe, object, embed, video, audio, script";

/** What must not be there twice: an ID, and a field that would be sent with the form. */
function disarm(element: Mover): void {
  for (const one of [element, ...element.querySelectorAll("*")]) {
    // A drawing refers to its own patterns by their IDs.
    if (!(one instanceof SVGElement)) one.removeAttribute("id");
    if (one instanceof HTMLInputElement || one instanceof HTMLTextAreaElement) {
      one.removeAttribute("name");
      one.removeAttribute("required");
    }
  }
  element.setAttribute("inert", "");
  element.setAttribute("aria-hidden", "true");
  element.style.pointerEvents = "none";
}

/**
 * Whether the element that React has taken out can be shown once more. It is the element itself and
 * not a copy, so it looks as it did. React does not know about it any more, and an element that it
 * does not know does not disturb it.
 */
export function canLeave(element: Element): element is Mover {
  return (
    isMover(element) &&
    !element.hasAttribute("data-ending-style") &&
    !element.matches(restarts) &&
    element.querySelector(restarts) === null
  );
}

/** Puts it back to where it stood. */
export function putBack(element: Mover, { target, previousSibling, nextSibling }: MutationRecord) {
  if (nextSibling?.parentNode === target) target.insertBefore(element, nextSibling);
  else if (previousSibling?.parentNode === target) {
    target.insertBefore(element, previousSibling.nextSibling);
  } else target.appendChild(element);
  disarm(element);
  leaving.add(element);
}

export interface Held {
  readonly element: Mover;
  readonly box: DOMRect;
  /** What `box` was measured in, and where that stood. Without it `box` is a place of now. */
  readonly around: Element | undefined;
  readonly outer: DOMRect | undefined;
  /** The widths of the cells of a row, which has none without its table. */
  readonly cells: readonly number[] | undefined;
  readonly floats: boolean;
}

/** The widths of the cells in a list of rows, as the first one has them that is there. */
export function columnsOf(list: Node): readonly number[] | undefined {
  if (!(list instanceof HTMLTableSectionElement)) return undefined;
  const row = [...list.rows].find((one) => !isLeaving(one) && one.cells.length > 1);
  if (!row || getComputedStyle(row).display !== "table-row") return undefined;
  return [...row.cells].map((cell) => cell.getBoundingClientRect().width);
}

/** Reads where it stands. */
export function measureLeaving(
  element: Mover,
  stood?: Readonly<Record<"box" | "outer", DOMRect> & { around: Element }>,
  columns?: readonly number[],
): Held {
  // All that has to be known is known, and the browser does not lay it out once more as a row.
  if (stood && columns?.length === element.children.length) {
    return {
      element,
      box: stood.box,
      around: stood.around,
      outer: stood.outer,
      cells: columns,
      floats: false,
    };
  }
  const { position, display } = getComputedStyle(element);
  return {
    element,
    box: stood?.box ?? element.getBoundingClientRect(),
    around: stood?.around,
    outer: stood?.outer,
    cells:
      display === "table-row"
        ? [...element.children].map((cell) => cell.getBoundingClientRect().width)
        : undefined,
    floats: position === "absolute" || position === "fixed" || element instanceof SVGElement,
  };
}

/** Takes it out of the flow, so that what comes instead has its room at once. */
export function takeOut({ element, box, cells, floats }: Held): void {
  if (floats) return;
  const { style } = element;
  style.position = "absolute";
  style.boxSizing = "border-box";
  style.margin = "0";
  style.inset = "auto";
  style.left = "0";
  style.top = "0";
  style.width = `${box.width}px`;
  style.height = `${box.height}px`;
  style.maxWidth = "none";
  style.maxHeight = "none";
  if (!cells) return;
  style.display = "flex";
  for (const [index, cell] of [...element.children].entries()) {
    if (!(cell instanceof HTMLElement)) continue;
    cell.style.flex = "none";
    cell.style.boxSizing = "border-box";
    cell.style.width = `${cells[index]}px`;
    cell.style.height = "100%";
    cell.style.alignContent = "center";
  }
}

/**
 * How far it is from the place that it had to where it stands without this. It goes along with what
 * it stands in, which can have another place now.
 */
export function wayBack({ element, box, around, outer }: Held): readonly [number, number] {
  const now = element.getBoundingClientRect();
  const { left = 0, top = 0 } = outer ?? {};
  const place = outer && around ? around.getBoundingClientRect() : { left: 0, top: 0 };
  return [box.left - left + place.left - now.left, box.top - top + place.top - now.top];
}

/** Puts it back to the place that it had. */
export function place({ element, floats }: Held, [x, y]: readonly [number, number]): void {
  if (floats) return;
  element.style.left = `${x}px`;
  element.style.top = `${y}px`;
}

/** Lets them go, and takes each out for good when nothing moves in it any more. */
export function leave(elements: readonly Mover[]): void {
  whenAllDone(
    elements.map((element) => ({
      within: () => element,
      done: () => drop(element),
    })),
  );
}

export function drop(element: Element): void {
  element.remove();
  leaving.delete(element);
}

export function dropAll(): void {
  for (const element of leaving) drop(element);
}
