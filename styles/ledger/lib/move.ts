import { draw, soon } from "./draw";

/**
 * Movement between places. It says where something came from or went to, takes about a third of a
 * second, and gives way to the next one at once. What is done with the keyboard does not move, and
 * nothing moves for a person who asked the system for less movement.
 */
export type Move =
  | { kind: "none" }
  /** Another page: from the side of its function in the bar, or from above or below in the menu. */
  | { kind: "page"; way: 1 | -1; down: boolean }
  /** An object opened from its list: its name travels to the head of its page. */
  | { kind: "open" }
  /** Another object of the same list. */
  | { kind: "swap" }
  /** Back to the list. */
  | { kind: "close" }
  /** Light and dark: the new one spreads from the button. */
  | { kind: "mode" };

let byPointer = false;
let pointed: Element | null = null;
let origin = { x: 0, y: 0 };
let running: ViewTransition | null = null;
let changing = false;
let early = false;

if (typeof window !== "undefined") {
  window.addEventListener(
    "pointerdown",
    (event) => {
      byPointer = true;
      pointed = event.target as Element;
      origin = { x: event.clientX, y: event.clientY };
      early = running !== null;
      running?.skipTransition();
    },
    true,
  );
  // While something moves, the browser gives a press to whatever lies behind it. The movement ends, and
  // the press goes to what was seen under the pointer.
  window.addEventListener(
    "click",
    (event) => {
      if (!early || !event.isTrusted || event.detail === 0) return;
      early = false;
      if (Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > 6) return;
      const meant = document.elementFromPoint(event.clientX, event.clientY);
      const got = event.target as Element;
      if (!meant || meant === got || !got.contains(meant)) return;
      event.stopPropagation();
      event.preventDefault();
      pointed = meant;
      meant.dispatchEvent(
        new MouseEvent("click", {
          bubbles: true,
          cancelable: true,
          view: window,
          detail: 1,
          clientX: event.clientX,
          clientY: event.clientY,
        }),
      );
    },
    true,
  );
  window.addEventListener("keydown", () => (byPointer = false), true);
}

export const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const objectHead = () =>
  document.querySelector<HTMLElement>("[data-ledger-object] [data-ledger-name]");
const objectSheet = () => document.querySelector("[data-ledger-object]");

/**
 * Makes a change to the page and shows how the page got there. A change that takes a moment returns a promise.
 * When `happened` says that nothing changed, nothing moves.
 */
export function move(step: Move, change: () => unknown, happened: () => boolean = () => true) {
  if (changing || step.kind === "none") return void change();
  const make = () => {
    changing = true;
    try {
      return draw(change);
    } finally {
      changing = false;
    }
  };
  if (
    !byPointer ||
    !document.startViewTransition ||
    document.visibilityState !== "visible" ||
    still()
  ) {
    return void make();
  }
  running?.skipTransition();
  const root = document.documentElement;
  const travelling =
    step.kind === "open"
      ? (pointed?.closest("tr, li, a")?.querySelector<HTMLElement>("[data-ledger-name]") ?? null)
      : null;
  const name = (element: HTMLElement | null, value: string) => {
    if (element) element.style.viewTransitionName = value;
  };
  root.dataset.ledgerMove = step.kind;
  root.style.setProperty("--across", String(step.kind === "page" && !step.down ? step.way : 0));
  root.style.setProperty("--along", String(step.kind === "page" && step.down ? step.way : 0));
  root.style.setProperty("--from-x", `${origin.x}px`);
  root.style.setProperty("--from-y", `${origin.y}px`);
  name(travelling, "ledger-name");
  const transition = document.startViewTransition(() => {
    const before = objectSheet();
    const arrive = (inTime: boolean) => {
      name(travelling, "");
      const after = objectSheet();
      // A form is a dialog, which comes by itself.
      const inPlace = step.kind !== "page" && step.kind !== "mode" && !before && !after;
      if (!inTime || inPlace || !happened()) {
        queueMicrotask(() => transition.skipTransition());
        return;
      }
      if (travelling) name(objectHead(), "ledger-name");
    };
    const drawn = make();
    return drawn ? soon(drawn).then(arrive) : arrive(true);
  });
  running = transition;
  const done = () => {
    name(objectHead(), "");
    if (running !== transition) return;
    running = null;
    delete root.dataset.ledgerMove;
  };
  transition.finished.then(done, done);
  transition.ready.catch(() => undefined);
}
