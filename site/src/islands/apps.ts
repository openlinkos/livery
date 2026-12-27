import { change, compose, type Scene, sceneOf } from "./moves.ts";

export type Mode = "light" | "dark";
export interface Seen {
  width: number;
  height?: number;
}

interface AppsOptions {
  /** What runs in it, for a screen reader. */
  title: (style: string) => string;
  /** The application is at another address. */
  onAddress?: (address: string) => void;
  /** Somebody presses something in it, or types. */
  onUse?: () => void;
  /** Something in it was pressed: its name, as a screen reader would say it. */
  onPress?: (name: string) => void;
}

interface App {
  frame: HTMLIFrameElement;
  address: string;
  ready: Promise<boolean>;
  there: boolean;
}

const pressable =
  "a[href], button, summary, label, [role=button], [role=checkbox], [role=radio], [role=switch], [role=tab], [role=option], [role^=menuitem]";
const wait = (time: number) => new Promise<void>((done) => window.setTimeout(done, time));
export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The example application in several styles, each in a page of its own and all in the same place. One is seen. The
 * others stay as they are, at the same address, so that another style is there in the moment in which it is chosen.
 */
export class Apps {
  private readonly apps = new Map<string, App>();
  private readonly watch: ResizeObserver;
  private seen: Seen | undefined;
  private shown = "";
  private address = "/";
  private mode: Mode = "light";
  private held = true;
  private resting = false;
  private moves: Animation[] = [];
  private leaving: string | undefined;
  /** Counts what was asked for, so that an older answer is not taken for a newer one. */
  private turn = 0;
  private given: Element | null = null;
  private used = 0;
  private brought = 0;

  private readonly host: HTMLElement;
  private readonly options: AppsOptions;

  constructor(host: HTMLElement, options: AppsOptions) {
    this.host = host;
    this.options = options;
    this.watch = new ResizeObserver(() => this.fit());
    this.watch.observe(host);
    window.addEventListener("message", this.hear);
    document.addEventListener("pointerdown", this.pressedOutside);
    document.addEventListener("focusin", this.note);
    window.addEventListener("blur", this.giveBack);
  }

  end() {
    this.stop();
    this.watch.disconnect();
    window.removeEventListener("message", this.hear);
    document.removeEventListener("pointerdown", this.pressedOutside);
    document.removeEventListener("focusin", this.note);
    window.removeEventListener("blur", this.giveBack);
    for (const { frame } of this.apps.values()) frame.remove();
    this.apps.clear();
  }

  // ---- what is asked of all of them

  setWindow(seen: Seen | undefined) {
    this.seen = seen;
    this.host.dataset.window = (seen?.width ?? 1440) < 640 ? "phone" : "desktop";
    this.fit();
  }

  /** The one that is seen answers in the next picture, and the others when that has been drawn. */
  setMode(mode: Mode) {
    this.mode = mode;
    const seen = this.apps.get(this.shown);
    if (seen) this.paint(seen);
    window.setTimeout(() => {
      for (const app of this.apps.values()) this.paint(app);
    }, 120);
  }

  /** While they are held, the wheel and the finger move the page around them. */
  hold(held: boolean) {
    this.held = held;
    this.say(this.shown, { hold: held });
  }

  /** Nobody sees them, so nothing in them moves. */
  rest(resting: boolean) {
    if (this.resting === resting) return;
    this.resting = resting;
    this.say(this.shown, { rest: resting });
  }

  /** Brings all of them to an address. */
  go(address: string) {
    this.address = address;
    this.brought = Date.now();
    for (const [style, app] of this.apps)
      if (app.there && app.address !== address) {
        app.address = address;
        this.say(style, { go: address });
      }
  }

  // ---- one of them

  /** Resolves when it can be seen: true, or false when it did not come. */
  load(style: string): Promise<boolean> {
    const known = this.apps.get(style);
    if (known) return known.ready;
    this.brought = Date.now();
    const frame = document.createElement("iframe");
    frame.className = "site-app";
    frame.title = this.options.title(style);
    frame.src = `/view/${style}${this.address}`;
    frame.inert = true;
    const app: App = { frame, address: this.address, there: false, ready: Promise.resolve(false) };
    app.ready = new Promise<boolean>((done) => {
      frame.addEventListener("load", () => void this.drawn(style, app).then(done), { once: true });
      window.setTimeout(() => done(false), 20_000);
    });
    this.apps.set(style, app);
    this.host.append(frame);
    return app.ready;
  }

  isThere = (style: string) => this.apps.get(style)?.there ?? false;
  frameOf = (style: string) => this.apps.get(style)?.frame;

  sceneOf(style: string): Scene | undefined {
    const view = this.isThere(style) && this.frameOf(style)?.contentWindow;
    return view ? sceneOf(view) : undefined;
  }

  /** Takes all of them out of sight. */
  clear() {
    this.stop();
    this.turn += 1;
    for (const { frame } of this.apps.values()) {
      delete frame.dataset.shown;
      frame.inert = true;
    }
    this.shown = "";
  }

  /**
   * Shows one of them. `change` moves what the old one says to where the new one says it, `compose` lets it come
   * into being, and `cut` shows it at once.
   */
  async show(style: string, how: "cut" | "change" | "compose" = "cut"): Promise<Animation[]> {
    const turn = ++this.turn;
    const there = await this.load(style);
    if (!there || turn !== this.turn) return [];
    const app = this.apps.get(style);
    if (!app) return [];
    this.stop();
    this.paint(app);
    const before = this.shown;
    if (app.address !== this.address) {
      app.address = this.address;
      this.say(style, { go: this.address });
      await this.quiet(app);
      if (turn !== this.turn) return [];
    }
    const moves = how !== "cut" && !calm();
    const old = moves && how === "change" && before !== style ? this.sceneOf(before) : undefined;
    const next = moves ? this.sceneOf(style) : undefined;

    for (const [name, one] of this.apps) {
      one.frame.toggleAttribute("data-shown", name === style);
      one.frame.toggleAttribute("data-leaving", old !== undefined && name === before);
      one.frame.inert = name !== style;
      if (name !== style) this.say(name, { rest: true });
    }
    this.shown = style;
    this.say(style, { rest: this.resting, hold: this.held });
    if (!next) return [];

    if (old) {
      this.leaving = before;
      this.moves = [
        ...change(old, next),
        app.frame.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: "ease" }),
      ];
    } else {
      this.moves = [
        ...compose(next, how === "compose" ? { frame: 0, page: 1000 } : { frame: 0, page: 80 }),
        app.frame.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease" }),
      ];
    }
    const mine = this.moves;
    void Promise.all(mine.map((one) => one.finished.catch(() => undefined))).then(() => {
      if (this.moves === mine) this.stop();
    });
    return mine;
  }

  /** Puts everything that moves in its place at once. */
  stop() {
    const moves = this.moves;
    this.moves = [];
    for (const one of moves) one.cancel();
    if (this.leaving) this.apps.get(this.leaving)?.frame.removeAttribute("data-leaving");
    this.leaving = undefined;
  }
  pause() {
    for (const one of this.moves) if (one.playState === "running") one.pause();
  }
  play() {
    for (const one of this.moves) if (one.playState === "paused") one.play();
  }

  // ---- inside

  private say(style: string, what: object) {
    const app = this.apps.get(style);
    if (app?.there) app.frame.contentWindow?.postMessage(what, window.location.origin);
  }

  private paint({ frame }: App) {
    const root = frame.contentDocument?.documentElement;
    if (root && root.dataset.mode !== this.mode) root.dataset.mode = this.mode;
  }

  /** The size of the page in it does not depend on the room, and its scale does. It is set here because a strict policy refuses styles in the markup. */
  private fit() {
    const room = { width: this.host.clientWidth, height: this.host.clientHeight };
    if (room.width === 0) return;
    const { width = room.width, height } = this.seen ?? {};
    // A narrow page on a narrow stage takes all of it, as it would on a phone.
    const whole = height === undefined || (room.width < 640 && width < 640);
    const scale = Math.min(1, room.width / width, whole ? 1 : room.height / height);
    const set = (name: string, value: string) => this.host.style.setProperty(name, value);
    set("--app-width", `${width}px`);
    set("--app-height", `${whole ? room.height / scale : height}px`);
    set("--app-scale", String(scale));
  }

  /** The application has drawn itself. Its own way of coming in is ended, because nobody saw it begin. */
  private async drawn(style: string, app: App) {
    const { frame } = app;
    const page = () => frame.contentDocument;
    for (const end = Date.now() + 12_000; Date.now() < end; await wait(30)) {
      if (!frame.isConnected) return false;
      if (page()?.body?.querySelector("h1, h2, main, form, [data-part]")) break;
    }
    if (!page()?.body?.querySelector("h1, h2, main, form, [data-part]")) return false;
    this.paint(app);
    await page()?.fonts?.ready;
    app.there = true;
    await this.quiet(app);
    const use = () => {
      this.used = Date.now();
      if (this.held) this.hold(false);
      this.options.onUse?.();
    };
    for (const type of ["pointerdown", "keydown"] as const)
      frame.contentWindow?.addEventListener(type, use, { capture: true });
    frame.contentWindow?.addEventListener("click", ({ target }) => {
      const one = (target as Element).closest?.(pressable);
      const label = one?.getAttribute("aria-labelledby");
      const named = label ? page()?.getElementById(label) : one;
      const name = one?.getAttribute("aria-label") || named?.textContent?.trim();
      if (name) this.options.onPress?.(name.slice(0, 60));
    });
    if (style !== this.shown) this.say(style, { rest: true });
    return true;
  }

  /** Waits until React has drawn, and ends every movement that has an end. */
  private async quiet({ frame }: App) {
    await wait(50);
    for (const one of frame.contentDocument?.getAnimations() ?? [])
      if (one.timeline === frame.contentDocument?.timeline)
        if (Number.isFinite(one.effect?.getComputedTiming().endTime)) one.finish();
  }

  private hear = ({ origin, source, data }: MessageEvent) => {
    if (origin !== window.location.origin || typeof data?.at !== "string") return;
    const found = [...this.apps].find(([, { frame }]) => frame.contentWindow === source);
    if (!found) return;
    const [style, app] = found;
    app.address = data.at;
    if (style !== this.shown || data.at === this.address) return;
    this.address = data.at;
    this.options.onAddress?.(data.at);
  };

  private pressedOutside = ({ target }: PointerEvent) => {
    if (!this.held && target instanceof Node && !this.host.contains(target)) this.hold(true);
  };

  // A page can put the focus on something when it opens. Here that would take it from what was pressed.
  private note = ({ target }: FocusEvent) => {
    if (target instanceof Element && target.localName !== "iframe") this.given = target;
  };
  private giveBack = () => {
    window.setTimeout(() => {
      const now = document.activeElement;
      if (now?.localName !== "iframe" || !this.host.contains(now)) return;
      // The keyboard went into it by Tab, or a press did: then it belongs there.
      if (Date.now() - this.used < 1000 || !this.moved()) return;
      if (this.given instanceof HTMLElement) this.given.focus({ preventScroll: true });
      else (now as HTMLIFrameElement).blur();
    });
  };
  /** It was brought to another address a moment ago, and not by whoever has the focus. */
  private moved = () => Date.now() - this.brought < 1500;
}
