import type { Page } from "playwright";

/** What a page has still to do, kept by the page itself, so that nobody waits longer than needed or too short. */
export interface Watch {
  /** How long an answer of the server is held back, so that what stands there before it is seen. */
  wait: number;
  /**
   * The page is being measured. What it wants to do by itself in more than half a second does not happen, such as
   * a message that goes away. A slow machine would see something else than a fast one.
   */
  isHeld: boolean;
  /** Comes back when nothing is on its way, and nothing has changed for this time and for some frames. */
  idle: (wishes: { quiet: number; frames: number; most: number }) => Promise<void>;
}

declare global {
  interface Window {
    __liveryWatch?: Watch;
  }
}

/** Sent into every document before its own scripts, so it knows nothing of this file. */
export function watch(wait: number) {
  if (window.__liveryWatch) return;
  const { setTimeout: later, clearTimeout: never, fetch: real, performance } = window;
  let changed = performance.now();
  /** When it was last asked whether the page is idle. What the page begins long after that repeats itself. */
  let asked = changed;
  let requests = 0;
  const timers = new Set<number>();
  let depth = 0;
  const change = () => {
    changed = performance.now();
  };
  const self: Watch = {
    wait,
    isHeld: false,
    idle: ({ quiet, frames, most }) =>
      new Promise((done) => {
        const start = performance.now();
        asked = start;
        let still = 0;
        let last = changed;
        const look = () => {
          const now = performance.now();
          const isOpen =
            requests > 0 ||
            timers.size > 0 ||
            document.readyState !== "complete" ||
            document.fonts.status !== "loaded";
          still = isOpen || changed !== last ? 0 : still + 1;
          last = changed;
          const isQuiet = still >= frames && now - Math.max(changed, start) >= quiet;
          if (isQuiet || now - start > most) done();
          else next();
        };
        // On a machine with much to do a frame takes long, and what the page does in it is still to come. A page that
        // nobody sees draws none at all, and there the clock has to do.
        let isDrawn = true;
        const next = () => {
          let isOver = false;
          const once = (hasFrame: boolean) => {
            if (isOver) return;
            isOver = true;
            isDrawn = hasFrame;
            look();
          };
          requestAnimationFrame(() => later(() => once(true), 0));
          later(() => once(false), isDrawn ? 1000 : 100);
        };
        next();
      }),
  };
  window.__liveryWatch = self;

  const observe = () =>
    new MutationObserver(change).observe(document, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
    });
  observe();

  window.fetch = async (...words) => {
    requests++;
    try {
      await new Promise((next) => later(next, self.wait));
      return await real(...words);
    } finally {
      requests--;
      change();
    }
  };
  const { send } = XMLHttpRequest.prototype;
  XMLHttpRequest.prototype.send = function (body) {
    requests++;
    this.addEventListener("loadend", () => {
      requests--;
      change();
    });
    later(() => send.call(this, body), self.wait);
  };

  // A search that waits until the last key was pressed, or a size that is measured a moment after the window changed.
  // What is set for later than half a second is for people, and a chain of timers is a clock.
  const wrapped = (work: TimerHandler, time?: number, ...words: unknown[]): number => {
    const isOwn =
      typeof work === "function" &&
      (time ?? 0) <= 500 &&
      depth < 4 &&
      performance.now() - asked < 1500;
    if (typeof work === "function" && (time ?? 0) > 500)
      return later(() => {
        if (!self.isHeld) (work as (...words: unknown[]) => void)(...words);
      }, time);
    if (!isOwn) return later(work, time, ...words);
    const level = depth + 1;
    const id = later(() => {
      timers.delete(id);
      const before = depth;
      depth = level;
      try {
        (work as (...words: unknown[]) => void)(...words);
      } finally {
        depth = before;
      }
    }, time);
    timers.add(id);
    return id;
  };
  window.setTimeout = wrapped as typeof window.setTimeout;
  window.clearTimeout = (id) => {
    timers.delete(Number(id));
    never(id);
  };
}

/** Sockets with which a server for development tells that a file has changed. */
const isHot = /hmr|hot|sockjs|livereload|[?&]token=/i;

/** From now on the page stays as it is until something is done with it. */
export const held = (page: Page) =>
  page.evaluate(() => {
    if (window.__liveryWatch) window.__liveryWatch.isHeld = true;
  });

/** Counts what a page is loading. Scripts and pictures are asked for by the browser, and the page does not know. */
export class Loading {
  private readonly open = new Set<unknown>();
  private wakes: (() => void)[] = [];
  /** Data that comes through a socket or from a worker cannot be counted, so there it waits longer. */
  quiet = 80;

  constructor(page: Page) {
    page.on("request", (one) => {
      if (one.resourceType() !== "eventsource") this.open.add(one);
    });
    const end = (one: unknown) => {
      this.open.delete(one);
      if (this.open.size > 0) return;
      for (const wake of this.wakes) wake();
      this.wakes = [];
    };
    page.on("requestfinished", end);
    page.on("requestfailed", end);
    page.on("websocket", (one) => {
      if (!isHot.test(one.url())) this.quiet = 300;
    });
    page.on("worker", () => {
      this.quiet = 300;
    });
  }

  get isDone() {
    return this.open.size === 0;
  }

  /** Forgets what never ends, such as a request that is held open for news. */
  forget() {
    this.open.clear();
  }

  async done(most: number) {
    if (this.isDone) return true;
    return Promise.race([
      new Promise<boolean>((done) => this.wakes.push(() => done(true))),
      new Promise<boolean>((done) => setTimeout(() => done(false), most)),
    ]);
  }
}
