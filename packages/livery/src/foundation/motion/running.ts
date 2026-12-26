/** An element that can move: of a page, or of a drawing. */
export type Mover = HTMLElement | SVGElement;

export const isMover = (node: unknown): node is Mover =>
  node instanceof HTMLElement || node instanceof SVGElement;

/** What comes to an end by itself. A dot that beats for ever does not hold anything up. */
const comesToAnEnd = ({ effect, playState }: Animation) =>
  playState !== "finished" &&
  playState !== "idle" &&
  playState !== "paused" &&
  effect?.getComputedTiming().endTime !== Number.POSITIVE_INFINITY;

const targetOf = ({ effect }: Animation): Element | null =>
  effect instanceof KeyframeEffect ? effect.target : null;

/** Everything on the page that moves and comes to an end. */
const allRunning = (): Animation[] => document.getAnimations().filter(comesToAnEnd);

export interface Wait {
  /** Where something moves: in it, in its pseudo-elements or in what stands in it. */
  readonly within: () => Element | null;
  readonly done: () => void;
}

/**
 * What moves in each of them. The browser is asked once, however many they are: it goes through all
 * movements of the page for every question.
 */
function runningIn(elements: readonly (Element | null)[]): ReadonlyMap<Element, Animation[]> {
  const found = new Map<Element, Animation[]>();
  for (const element of elements) if (element) found.set(element, []);
  const [only] = found.keys();
  if (!only) return found;
  const running =
    found.size > 1 ? allRunning() : only.getAnimations({ subtree: true }).filter(comesToAnEnd);
  for (const animation of running) {
    for (let one = targetOf(animation); one; one = one.parentElement) {
      found.get(one)?.push(animation);
    }
  }
  return found;
}

/** The movements that something waits for, so that all of them can be brought to their end. */
const waits = new Set<Wait>();
export const isWaiting = () => waits.size > 0;

/** Those of them of which something has ended just now. */
const due = new Set<Wait>();

/**
 * Asks for all of them what still moves, and only then lets any of them do what it waited for. To
 * ask makes the browser work out the styles and the layout, and what is done makes both of them old:
 * thirty rows that end together would cost thirty layouts.
 */
function look(asked: readonly Wait[]): void {
  const places = asked.map((wait) => ({ wait, element: wait.within() }));
  const moving = runningIn(places.map(({ element }) => element));
  const found = places.map(({ wait, element }) => ({
    wait,
    running: (element && moving.get(element)) ?? [],
  }));
  for (const { wait, running } of found) {
    if (running.length > 0) {
      waits.add(wait);
      // One that is broken off can have been replaced by another.
      void Promise.allSettled(running.map(({ finished }) => finished)).then(() => lookSoon(wait));
    } else waits.delete(wait);
  }
  for (const { wait, running } of found) if (running.length === 0) wait.done();
}

function lookSoon(wait: Wait): void {
  due.add(wait);
  if (due.size > 1) return;
  queueMicrotask(() => {
    const asked = [...due];
    due.clear();
    look(asked);
  });
}

/**
 * Calls back when everything has ended that moves there. It looks at the animations that the
 * browser runs, whoever wrote them, so there is no time to agree on. Without any, it calls at once.
 */
export function whenDone(within: Wait["within"], done: Wait["done"]): void {
  look([{ within, done }]);
}

/** The same for several at once, which costs as much as one of them. */
export const whenAllDone = look;

const nextTask = () =>
  new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });

/** Brings everything that moves to its end: what goes is gone, and what comes is there. */
export async function settle(): Promise<void> {
  // The end of one movement can start another, but not for ever.
  for (let round = 0; round < 10; round++) {
    await nextTask();
    (
      document as { activeViewTransition?: ViewTransition | null }
    ).activeViewTransition?.skipTransition();
    const running = allRunning();
    if (running.length === 0 && !isWaiting()) break;
    for (const animation of running) animation.finish();
  }
  // React draws what follows from the end.
  await nextTask();
  // What repeats would be another picture every time.
  for (const animation of document.getAnimations()) {
    if (comesToAnEnd(animation) || animation.playState !== "running") continue;
    animation.pause();
    animation.currentTime = 0;
  }
}
