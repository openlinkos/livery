import { draw, soon } from "./draw";

/**
 * How one view gives way to the next. Every movement is that of a plane: it crosses the page from the
 * side on which its place lies, or stretches from the thing that was pressed.
 *
 * - `right`, `left`: another function, further down or further up in the column.
 * - `beside-right`, `beside-left`: another page of the same function.
 * - `open`, `close`: the list draws together and the matter takes the rest, and back.
 * - `next`, `previous`: another matter of the same list.
 * - `mode`: light and dark.
 */
export type Step =
  | "right"
  | "left"
  | "beside-right"
  | "beside-left"
  | "open"
  | "close"
  | "next"
  | "previous"
  | "mode";

let running: ViewTransition | null = null;
let inside = false;

export const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Makes a change to the page and shows it as one of the steps. A second change ends the first at once. A change that
 * takes a moment returns a promise. `then` is called when the page has been drawn anew. When it answers `false`,
 * nothing changed, and nothing moves.
 */
export function move(step: Step | null, change: () => unknown, then: () => boolean = () => true) {
  if (inside) return void change();
  /** Answers with a promise only when the change does, so that everything else is done at once. */
  const make = (): boolean | Promise<boolean> => {
    let drawn: Promise<void> | undefined;
    inside = true;
    try {
      drawn = draw(change);
    } finally {
      inside = false;
    }
    if (!drawn) return then();
    const after = drawn.then(then);
    return soon(drawn).then((inTime) => inTime && after);
  };
  running?.skipTransition();
  if (!step || still() || !document.startViewTransition || document.visibilityState !== "visible")
    return void make();
  const root = document.documentElement;
  root.dataset.docketStep = step;
  const transition = document.startViewTransition(() => {
    const arrive = (moves: boolean) => {
      if (!moves) queueMicrotask(() => transition.skipTransition());
    };
    const drawn = make();
    return typeof drawn === "boolean" ? arrive(drawn) : drawn.then(arrive);
  });
  running = transition;
  const over = () => {
    if (running !== transition) return;
    running = null;
    delete root.dataset.docketStep;
  };
  transition.finished.then(over, over);
  transition.ready.catch(() => undefined);
}

if (typeof window !== "undefined") {
  // While planes move, the browser gives a press to the page as a whole. The movement ends with the
  // press, and what lies under the pointer gets it.
  let cut = false;
  window.addEventListener(
    "pointerdown",
    () => {
      cut = running !== null;
      running?.skipTransition();
    },
    true,
  );
  window.addEventListener(
    "click",
    (event) => {
      if (!cut || !event.isTrusted || event.detail === 0) return;
      cut = false;
      const under = document.elementFromPoint(event.clientX, event.clientY);
      if (!under || under === event.target || !(event.target as Element).contains(under)) return;
      event.preventDefault();
      event.stopPropagation();
      (under as HTMLElement).click();
    },
    true,
  );
}
