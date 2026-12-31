import type { Page } from "playwright";

/** How a page is watched from its beginning. */
export interface Watching {
  /** How long an answer of the server is held back, so that what stands there before it is seen. */
  wait: number;
  /**
   * The page is being measured. What it wants to do by itself a while later does not happen, such as a message that
   * goes away. A slow machine would see something else than a fast one.
   */
  isHeld?: boolean;
  /** What the page asks the server for waits until it is let go, one request after the other. */
  isInTurn?: boolean;
}

/** What a page has still to do, kept by the page itself, so that nobody waits longer than needed or too short. */
export interface Watch {
  wait: number;
  isHeld: boolean;
  /**
   * What a page does by itself within this time belongs to what somebody sees. While it loads, a part can come almost
   * a second late. After a press half a second is enough, because a message can go away after that.
   */
  patience: number;
  /** Lets the first request go that waits, or the last one, and says how many have waited. */
  next: (which: "first" | "last") => number;
  /** From now on requests go when they come. */
  open: () => void;
  /** Comes back when nothing is on its way, and nothing has changed for this time and for some frames. */
  idle: (wishes: { quiet: number; frames: number; most: number }) => Promise<void>;
}

declare global {
  interface Window {
    __liveryWatch?: Watch;
  }
}

/** Sent into every document before its own scripts, so it knows nothing of this file. */
export function watch({ wait, isHeld = false, isInTurn = false }: Watching) {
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
  /** Requests that wait until they are let go. */
  let waiting: (() => void)[] | undefined = isInTurn ? [] : undefined;
  const self: Watch = {
    wait,
    isHeld,
    patience: 999,
    next: (which) => {
      const many = waiting?.length ?? 0;
      (which === "first" ? waiting?.shift() : waiting?.pop())?.();
      return many;
    },
    open: () => {
      const all = waiting ?? [];
      waiting = undefined;
      for (const go of all) go();
    },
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

  /** Until it is its turn a request is not on its way, and the page can come to rest. */
  const turn = () =>
    new Promise<void>((next) => {
      const go = () => {
        requests++;
        next();
      };
      if (waiting) waiting.push(go);
      else {
        requests++;
        later(next, self.wait);
      }
    });
  window.fetch = async (...words) => {
    await turn();
    try {
      return await real(...words);
    } finally {
      requests--;
      change();
    }
  };
  const { send } = XMLHttpRequest.prototype;
  XMLHttpRequest.prototype.send = function (body) {
    this.addEventListener("loadend", () => {
      requests--;
      change();
    });
    void turn().then(() => send.call(this, body));
  };

  // A search that waits until the last key was pressed, or a size that is measured a moment after the window changed.
  // What is set for later than that is for people, and a chain of timers is a clock.
  const wrapped = (work: TimerHandler, time?: number, ...words: unknown[]): number => {
    const isOwn =
      typeof work === "function" &&
      (time ?? 0) <= self.patience &&
      depth < 4 &&
      performance.now() - asked < 1500;
    if (typeof work === "function" && (time ?? 0) > self.patience)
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
  private readonly scripts = new Set<unknown>();
  private wakes: (() => void)[] = [];
  /** Data that comes through a socket or from a worker cannot be counted, so there it waits longer. */
  quiet = 80;

  constructor(page: Page) {
    page.on("request", (one) => {
      if (one.resourceType() !== "eventsource") this.open.add(one);
      if (one.resourceType() === "script") this.scripts.add(one);
    });
    const end = (one: unknown) => {
      this.open.delete(one);
      this.scripts.delete(one);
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

  get hasScripts() {
    return this.scripts.size > 0;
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
