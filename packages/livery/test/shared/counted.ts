// What makes a page slow can be counted, and a count is the same on every machine: how often
// something is drawn, and how often a script makes the browser lay out the page before its frame.

/** What asks where something is. When something was written before, the page is laid out for it. */
const readers = [
  [Element.prototype, "getBoundingClientRect"],
  [Element.prototype, "getClientRects"],
  [Element.prototype, "getAnimations"],
  [Document.prototype, "getAnimations"],
  [window, "getComputedStyle"],
] as const;
const read = [
  [Element.prototype, ["clientWidth", "clientHeight", "scrollWidth", "scrollHeight", "scrollTop"]],
  [HTMLElement.prototype, ["offsetWidth", "offsetHeight", "offsetTop", "offsetLeft"]],
] as const;
const writers = [
  [Node.prototype, "insertBefore"],
  [Node.prototype, "appendChild"],
  [Node.prototype, "removeChild"],
  [Element.prototype, "setAttribute"],
  [Element.prototype, "removeAttribute"],
  [Element.prototype, "remove"],
  [CSSStyleDeclaration.prototype, "setProperty"],
  [CSSStyleDeclaration.prototype, "removeProperty"],
] as const;

/**
 * Counts how often a script asks where something is after it has changed something, until `stop`.
 * Between frames the browser would lay out the page anyway, so a new frame begins at nothing.
 */
export function countForced(): { readonly count: () => number; readonly stop: () => void } {
  let forced = 0;
  let isWritten = false;
  let isOver = false;
  const undo: (() => void)[] = [];
  const replace = (owner: object, name: string, change: (own: PropertyDescriptor) => object) => {
    const own = Object.getOwnPropertyDescriptor(owner, name);
    if (!own) throw new Error(`There is no ${name}`);
    Object.defineProperty(owner, name, { ...own, ...change(own) });
    undo.push(() => Object.defineProperty(owner, name, own));
  };
  const before = (does: () => void) => (own: PropertyDescriptor) => ({
    value(this: unknown, ...given: unknown[]) {
      does();
      return own.value.apply(this, given);
    },
  });
  const reads = () => {
    if (isWritten) forced++;
    isWritten = false;
  };
  const writes = () => {
    isWritten = true;
  };
  for (const [owner, name] of readers) replace(owner, name, before(reads));
  for (const [owner, name] of writers) replace(owner, name, before(writes));
  for (const [owner, names] of read) {
    for (const name of names) {
      replace(owner, name, (own) => ({
        get(this: unknown) {
          reads();
          return own.get?.call(this);
        },
      }));
    }
  }
  const frame = () => {
    isWritten = false;
    if (!isOver) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return {
    count: () => forced,
    stop() {
      isOver = true;
      for (const one of undo) one();
    },
  };
}
