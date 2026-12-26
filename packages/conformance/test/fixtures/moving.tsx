import { type ReactNode, useLayoutEffect } from "react";

/** What is wrong with a movement. */
export interface MotionFlaw {
  /** Rules after those of the sample. */
  readonly css?: string;
  readonly unmarked?: boolean;
  readonly withoutTurn?: boolean;
  readonly markStays?: boolean;
  readonly goneAtOnce?: boolean;
  readonly neverLeaves?: boolean;
}

const comes =
  '[data-livery="sample.note"], [data-livery="sample.hint"], [data-livery="sample.entry"]';
const goes = '[data-livery="sample.note"]';

const whenDone = async (element: Element, done: () => void) => {
  for (;;) {
    const running = element
      .getAnimations({ subtree: true })
      .filter(({ playState }) => playState !== "finished");
    if (running.length === 0) break;
    await Promise.allSettled(running.map(({ finished }) => finished));
  }
  done();
};

/** The least that an implementation has to do for the moments of the sample. */
function start(flaw: MotionFlaw): () => void {
  const enter = (root: Element) => {
    const parts = [root, ...root.querySelectorAll(comes)].filter((part) => part.matches(comes));
    for (const [index, part] of (parts as HTMLElement[]).entries()) {
      if (flaw.unmarked) continue;
      if (!flaw.withoutTurn) part.style.setProperty("--livery-index", String(index));
      part.setAttribute("data-entering", "");
      part.setAttribute("data-starting-style", "");
      void getComputedStyle(part).opacity;
      part.removeAttribute("data-starting-style");
      void whenDone(part, () => {
        if (!flaw.markStays) part.removeAttribute("data-entering");
        part.style.removeProperty("--livery-index");
      });
    }
  };
  const leave = (part: HTMLElement, list: Element) => {
    list.append(part);
    part.inert = true;
    part.setAttribute("aria-hidden", "true");
    void getComputedStyle(part).opacity;
    part.setAttribute("data-ending-style", "");
    if (!flaw.neverLeaves) void whenDone(part, () => part.remove());
  };
  const observer = new MutationObserver((records) => {
    for (const { target, addedNodes, removedNodes } of records) {
      for (const node of addedNodes) if (node instanceof Element) enter(node);
      for (const node of removedNodes) {
        if (!(node instanceof HTMLElement) || !node.matches(goes) || flaw.goneAtOnce) continue;
        if (node.inert) continue;
        if (target instanceof Element && target.isConnected) leave(node, target);
      }
    }
    observer.takeRecords();
  });
  observer.observe(document.body, { childList: true, subtree: true });
  enter(document.body);
  return () => observer.disconnect();
}

/** Goes around the sample as `LiveryProvider` goes around a component. */
export function movingWith(flaw: MotionFlaw = {}) {
  // biome-ignore lint/correctness/noComponentHookFactories: called at module level only
  return function Moving({ children }: { readonly children: ReactNode }) {
    useLayoutEffect(() => {
      if (!flaw.css) return start(flaw);
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(flaw.css);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      const stop = start(flaw);
      return () => {
        stop();
        document.adoptedStyleSheets = document.adoptedStyleSheets.filter((one) => one !== sheet);
      };
    }, []);
    return children;
  };
}

/** What a page exports to bring everything to its end. */
export async function settle(): Promise<void> {
  for (const animation of document.getAnimations()) {
    if (animation.effect?.getComputedTiming().endTime === Number.POSITIVE_INFINITY)
      animation.pause();
    else animation.finish();
  }
  await new Promise((resolve) => setTimeout(resolve));
}
