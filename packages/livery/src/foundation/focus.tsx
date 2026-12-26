import { type RefObject, useEffect, useLayoutEffect, useState } from "react";
import { isLeaving, leavingAround } from "./motion/leaving.ts";

const fields = [
  "input:not([type=hidden])",
  "textarea",
  "select",
  ...["combobox", "listbox", "radio", "checkbox", "switch", "slider", "spinbutton"].map(
    (role) => `[role=${role}]`,
  ),
].join();

/** The first thing in it that a person fills in, if there is one and it can take the focus. */
export function firstField(root: HTMLElement): HTMLElement | undefined {
  return [...root.querySelectorAll<HTMLElement>(fields)].find(
    (field) =>
      field.tabIndex >= 0 &&
      !field.matches(":disabled, [aria-disabled=true], [aria-hidden=true]") &&
      field.closest("[inert]") === null &&
      field.checkVisibility({ visibilityProperty: true }),
  );
}

/**
 * Whether anything in it can take the focus. What scrolls or is read alone needs a stop of its own
 * for the keyboard, and one with a button in it has one already.
 */
export function useHoldsStop(root: RefObject<HTMLElement | null>): boolean {
  const [holds, setHolds] = useState(false);
  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    const look = () =>
      setHolds(
        [...element.querySelectorAll<HTMLElement>("a, button, input, textarea, [tabindex]")].some(
          (one) => one.tabIndex >= 0 && isUsable(one),
        ),
      );
    look();
    const watcher = new MutationObserver(look);
    watcher.observe(element, {
      subtree: true,
      childList: true,
      attributeFilter: ["tabindex", "disabled", "hidden", "href"],
    });
    return () => watcher.disconnect();
  }, [root]);
  return holds;
}

/** Puts the focus on something that cannot be pressed, as the place to go on from. */
function rest(place: HTMLElement): void {
  if (!place.hasAttribute("tabindex")) {
    place.tabIndex = -1;
    place.style.outline = "none";
    place.addEventListener(
      "blur",
      () => {
        place.removeAttribute("tabindex");
        place.style.removeProperty("outline");
      },
      { once: true },
    );
  }
  place.focus({ preventScroll: true });
}

function nobodyHasFocus(): boolean {
  return document.activeElement === null || document.activeElement === document.body;
}

/** What stands above the page and keeps a focus of its own. */
const surfaces = "[data-family=overlay], [data-family=dialog], [role=dialog], [role=menu]";

/** Where something stood that is gone: in what, as which child, and where in it the focus was. */
interface Place {
  readonly parent: Element;
  readonly index: number;
  readonly gone: Element;
}

/** What had the focus last, on the page or in one of the surfaces above it. */
interface Kept {
  readonly element: HTMLElement;
  readonly surface: Element | null;
  place?: Place | undefined;
}

const isUsable = (element: HTMLElement) =>
  !element.matches(":disabled") &&
  element.closest("[inert]") === null &&
  element.checkVisibility({ visibilityProperty: true });

const isSeen = (element: Element | undefined): element is HTMLElement =>
  element instanceof HTMLElement &&
  !element.matches("[aria-hidden=true], [data-base-ui-focus-guard], script, style, template") &&
  element.checkVisibility({ visibilityProperty: true });

/** Something that Enter would press or change. */
const canBePressed = (element: HTMLElement) => element.tabIndex >= 0;

/** What is in an element, without what is only shown until it has left. */
const childrenOf = (parent: Element) => [...parent.children].filter((one) => !isLeaving(one));

/** The place of something that is still seen while it goes. */
function placeOfLeaving(gone: Element): Place | undefined {
  const parent = gone.parentElement;
  if (!parent) return undefined;
  const all = [...parent.children];
  const before = all.slice(0, all.indexOf(gone)).filter((one) => !isLeaving(one));
  return { parent, gone, index: before.length };
}

/** Where an element stood before it was taken out, from what the browser has recorded. */
function placeOf(element: Element, records: readonly MutationRecord[]): Place | undefined {
  const byNode = new Map<Node, MutationRecord>();
  for (const record of records) for (const node of record.removedNodes) byNode.set(node, record);
  let gone: Element | null = element;
  while (gone && !byNode.has(gone)) gone = gone.parentElement;
  const record = gone && byNode.get(gone);
  if (!record || !gone || !(record.target instanceof Element)) return undefined;
  const parent = record.target;
  // The neighbours can be gone as well, when several were taken out at once.
  let before: Node | null = record.previousSibling;
  while (before && before.parentNode !== parent) {
    before = byNode.get(before)?.previousSibling ?? null;
  }
  const children = childrenOf(parent);
  while (before && !(before instanceof Element && !isLeaving(before)))
    before = before.previousSibling;
  return { parent, gone, index: before ? children.indexOf(before) + 1 : 0 };
}

/**
 * The same place in what has come instead: the cell of the next row, when a button in a cell was
 * pressed. Only when both are built alike, and never something that can be pressed.
 */
function sameIn(candidate: HTMLElement, { gone }: Place, element: Element): HTMLElement {
  const steps: Element[] = [];
  for (let step: Element | null = element; step && step !== gone; step = step.parentElement) {
    steps.unshift(step);
  }
  let from: Element = gone;
  let here: Element = candidate;
  let found = candidate;
  for (const step of steps) {
    const next = here.children[[...from.children].indexOf(step)];
    if (!(next instanceof HTMLElement) || next.localName !== step.localName) return candidate;
    if (next.hasAttribute("tabindex") && !canBePressed(next)) found = next;
    [from, here] = [step, next];
  }
  return found;
}

/** What to go on from, for something that is gone or that cannot have the focus any more. */
function spotFor({ element, place }: Kept): HTMLElement | undefined {
  const { parent, index } = place ?? {
    parent: element.parentElement,
    index: element.parentElement ? childrenOf(element.parentElement).indexOf(element) + 1 : 0,
  };
  if (!(parent instanceof HTMLElement) || !parent.isConnected) return undefined;
  const children = childrenOf(parent);
  const near = [...children.slice(index), ...children.slice(0, index).reverse()];
  const candidate = near.find((one) => isSeen(one) && one !== element);
  const spot = candidate && place ? sameIn(candidate as HTMLElement, place, element) : candidate;
  if (spot instanceof HTMLElement && !canBePressed(spot)) return spot;
  return parent === document.body ? undefined : parent;
}

const isGone = ({ element }: Kept) => !element.isConnected || !isUsable(element);

/** Puts the focus on a place, or on what is around it when that cannot have it. */
function goFrom(spot: HTMLElement | undefined): void {
  let next: HTMLElement | null = spot ?? null;
  while (next && next !== document.body && document.activeElement !== next) {
    if (!canBePressed(next)) rest(next);
    if (document.activeElement === next) return;
    next = next.parentElement;
  }
}

/**
 * Finds a place for the focus when what had it is gone: a row that was deleted from its own menu, a
 * notice with the button that closed it, a button that was switched off. Without this the keyboard
 * and the screen reader start again at the top of the page.
 *
 * - It goes to what has taken the place, or else to what stands before it, or around it, and Tab
 *   goes on from there. When there is nothing left, it goes to the main content.
 * - Never to something that can be pressed: Enter pressed twice would press that by mistake.
 * - Behind a surface, such as a menu or a question, the place is kept until the surface is closed.
 * - A component that knows better, such as `Table`, has moved the focus before this looks.
 */
export function useFocusKeeper(): void {
  useEffect(() => {
    /** The last one of each surface, the latest at the end. */
    let kept: Kept[] = [];
    let waiting = false;

    const note = (element: Element | null) => {
      if (!(element instanceof HTMLElement) || element === document.body) return;
      if (element.hasAttribute("data-base-ui-focus-guard")) return;
      const surface = element.closest(surfaces);
      // A surface takes the focus itself when what had it in there is gone. That is no place yet.
      if (element === surface && kept.some((one) => one.surface === surface && isGone(one))) return;
      kept = [...kept.filter((one) => one.surface !== surface), { element, surface }];
    };

    const land = () => {
      waiting = false;
      const { activeElement } = document;
      const isLost =
        nobodyHasFocus() || kept.some((one) => one.surface === activeElement && isGone(one));
      if (!isLost) return;
      let lost = false;
      for (const one of kept.toReversed()) {
        if (one.surface && !one.surface.isConnected) continue;
        lost = true;
        if (one.element.isConnected && isUsable(one.element)) one.element.focus();
        else goFrom(spotFor(one));
        if (!nobodyHasFocus()) break;
      }
      kept = kept.filter(({ surface }) => surface === null || surface.isConnected);
      const main = document.querySelector<HTMLElement>("main, [role=main]");
      if (lost && main && nobodyHasFocus()) rest(main);
    };

    const look = (records: readonly MutationRecord[]) => {
      let lost = false;
      for (const one of kept) {
        const { element, place } = one;
        const leaving = leavingAround(element);
        if (leaving) one.place = placeOfLeaving(leaving) ?? place;
        else if (!element.isConnected && !place?.parent.isConnected) {
          // The place itself can go later, with the list that it was in.
          one.place = placeOf(place?.parent ?? element, records) ?? place;
        }
        lost ||= isGone(one);
      }
      if (!lost || waiting) return;
      waiting = true;
      // A surface gives the focus back after it has left the document, and a component finds its
      // own place while it is drawn. Both come first.
      requestAnimationFrame(() => requestAnimationFrame(land));
    };

    const onFocusIn = ({ target }: FocusEvent) => note(target as Element | null);
    /** Whoever presses beside everything has let go of it, and is not called back. */
    const onFocusOut = ({ target, relatedTarget }: FocusEvent) => {
      if (relatedTarget) return;
      setTimeout(() => {
        const isLeft = target instanceof HTMLElement && target.isConnected && isUsable(target);
        if (isLeft && document.hasFocus() && nobodyHasFocus()) {
          kept = kept.filter(({ element }) => element !== target);
        }
      });
    };

    note(document.activeElement);
    const observer = new MutationObserver(look);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributeFilter: ["disabled", "hidden", "inert"],
    });
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      observer.disconnect();
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);
}

/** When it goes with the focus in it, that goes back to what had it before, if that is there. */
export function useFocusBack(
  root: RefObject<HTMLElement | null>,
  last: RefObject<HTMLElement | undefined>,
): void {
  useLayoutEffect(() => {
    const element = root.current;
    // This runs before the element leaves the document.
    return () => {
      if (!element?.contains(document.activeElement)) return;
      requestAnimationFrame(() => {
        if (nobodyHasFocus() && last.current?.isConnected) last.current.focus();
      });
    };
  }, [root, last]);
}
