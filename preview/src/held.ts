/**
 * An application inside another page is in the way of whoever scrolls past it: each of its lists takes the wheel
 * for itself, and the page stands still. While it is held, nothing in it scrolls, so the browser moves the page
 * around it, as smoothly as over any other part of that page.
 */
const kept = new Map<HTMLElement, string>();
let watch: MutationObserver | undefined;
let planned = 0;

const scrolls = (one: HTMLElement) =>
  (one.scrollHeight > one.clientHeight + 1 || one.scrollWidth > one.clientWidth + 1) &&
  /auto|scroll/.test(getComputedStyle(one).overflow);

function holdAll() {
  const root = document.documentElement;
  const found = [...document.body.querySelectorAll<HTMLElement>("*")].filter(scrolls);
  for (const one of [root, ...found]) {
    if (kept.has(one)) continue;
    kept.set(one, one.style.overflow);
    // Hidden, and not clipped, so that the place to which it was scrolled stays.
    one.style.overflow = "hidden";
  }
}

export function holdScrolling(held: boolean) {
  if (held === Boolean(watch)) return;
  if (held) {
    holdAll();
    // What is drawn later has lists of its own.
    watch = new MutationObserver(() => {
      window.clearTimeout(planned);
      planned = window.setTimeout(holdAll, 120);
    });
    watch.observe(document.body, { childList: true, subtree: true });
    return;
  }
  watch?.disconnect();
  watch = undefined;
  window.clearTimeout(planned);
  for (const [one, overflow] of kept) one.style.overflow = overflow;
  kept.clear();
}

/** Whoever has come to the end of a list goes on with the page around it. */
export function passScrollingOn() {
  const rule = new CSSStyleSheet();
  rule.replaceSync("* { overscroll-behavior: auto !important }");
  document.adoptedStyleSheets.push(rule);
}

let resting: Animation[] = [];
/** Stops what goes on for as long as something is live, such as a mark that pulses. */
export function rest() {
  resting.push(
    ...document
      .getAnimations()
      .filter((one) => one.playState === "running" && one.timeline === document.timeline),
  );
  for (const one of resting) one.pause();
}
export function wake() {
  for (const one of resting) one.play();
  resting = [];
}
