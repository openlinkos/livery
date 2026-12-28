import { flushSync } from "react-dom";

const later = (time: number) => new Promise<void>((done) => setTimeout(done, time));

/**
 * Makes a change to the page. When the change returns a promise, the page is drawn later, and this answers with a
 * promise for that moment. A router can be done before React has drawn the page, so the page is watched as well.
 */
export function draw(change: () => unknown): Promise<void> | undefined {
  let see = () => {};
  const seen = new Promise<void>((done) => {
    see = done;
  });
  const watch = new MutationObserver(() => see());
  watch.observe(document.body, { childList: true, characterData: true, subtree: true });
  const result = flushSync(change);
  if (!(result instanceof Promise)) {
    watch.disconnect();
    return undefined;
  }
  const orNothing = () => Promise.race([seen, later(1000)]);
  return result.then(orNothing, orNothing).finally(() => watch.disconnect());
}

/** Whether the page is there soon. The old one stands still until then, so it is not waited for long. */
export const soon = (drawn: Promise<void>) =>
  Promise.race([drawn.then(() => true), later(200).then(() => false)]);
