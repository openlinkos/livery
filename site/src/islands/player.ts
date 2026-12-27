import type { DemoAct, Shown } from "../model.ts";
import { type Apps, calm } from "./apps.ts";

/** Where the demonstration is. */
export interface State {
  act: number;
  /** The step that the agent is at. -1 is before the first, and as many as there are is after the last. */
  step: number;
}

/** When each part of an act begins, in milliseconds from the start of the demonstration. */
interface Times {
  start: number;
  sent: number;
  steps: number[];
  rest: number;
  end: number;
}

/** How long the agent is at each step: when it builds, and when it replaces. */
const building = [900, 1000, 2000, 1100];
const replacing = [1100, 900, 1200, 1100];
/** So long the finished interface stands before the next sentence. */
const stands = 3600;
/** The sentence is typed between these two, counted from the beginning and from the moment in which it is sent. */
const typing = { from: 250, to: 300 };

function timesOf(acts: DemoAct[]): Times[] {
  let at = 0;
  return acts.map((act, index) => {
    const start = at;
    // A Chinese sentence has fewer signs, and each takes longer to type.
    const sent = start + Math.min(2300, act.says.length * 70) + 400;
    const steps = [sent];
    for (const one of index === 0 ? building : replacing) steps.push((steps.at(-1) ?? 0) + one);
    const rest = steps.pop() ?? sent;
    at = rest + stands;
    return { start, sent, steps, rest, end: at };
  });
}

interface PlayerOptions {
  acts: DemoAct[];
  screens: Shown[];
  apps: Apps;
  /** Over the application, for what the agent counts. */
  marks: HTMLElement;
  /** One line for each act, which grows as the act goes on. */
  lines: HTMLElement[];
  onState: (state: State) => void;
  onPlaying: (playing: boolean) => void;
  onTaken: (taken: boolean) => void;
  /** The project has no interface yet. */
  onEmpty: (empty: boolean) => void;
  /** The application is there, or it did not come and its picture stands for it. */
  onLive: (live: boolean) => void;
  onTyped: (says: string, count: number) => void;
}

/**
 * The clock of the demonstration. It wakes when something changes, such as a letter or a step, and sleeps until the
 * next change, so that nothing runs between two of them. What moves is left to the browser. It stands while nobody
 * sees it, and stops for good when somebody uses the application.
 */
export class Player {
  private readonly on: PlayerOptions;
  private readonly times: Times[];
  private readonly growing: Animation[];
  private now = 0;
  private since = 0;
  private timer = 0;
  private running = false;

  private wants = false;
  private seen = false;
  private hidden = false;
  private taken = false;
  /** It waits for an application that is not loaded yet. */
  private waits = false;
  private round = 0;
  private done = "";
  private typed = "";

  constructor(on: PlayerOptions) {
    this.on = on;
    this.times = timesOf(on.acts);
    this.growing = calm()
      ? []
      : on.lines.map((line, index) => {
          const { start, end } = this.times[index] as Times;
          const grows = [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }];
          const move = line.animate(grows, { duration: end - start, fill: "both" });
          move.pause();
          return move;
        });
  }

  /** The page is there. Who asked the system for less movement sees each act as it ends. */
  begin() {
    const { apps, acts, screens, onLive, onEmpty } = this.on;
    const saves = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    // Who pays for every byte sees the picture, until they press play.
    if (saves) return onLive(false);
    const load = async () => {
      // The page itself is there before anything runs in it.
      if (document.readyState !== "complete")
        await new Promise((done) => window.addEventListener("load", done, { once: true }));
      apps.go(screens[0]?.address ?? "/");
      for (const act of acts) if (!(await apps.load(act.style))) return;
    };
    if (calm()) {
      void load().then(() => this.still(0));
      return;
    }
    this.wants = true;
    onLive(true);
    onEmpty(true);
    this.seek(0);
    void load();
  }
  end() {
    window.clearTimeout(this.timer);
    for (const one of this.growing) one.cancel();
  }

  // ---- what a person does

  see(seen: boolean) {
    this.seen = seen;
    this.run();
  }
  away(hidden: boolean) {
    this.hidden = hidden;
    this.run();
  }
  toggle() {
    if (this.wants) {
      this.wants = false;
      return this.run();
    }
    if (this.taken || this.now === 0) this.start();
    this.wants = true;
    this.run();
  }

  /** Somebody uses the application. It is theirs from here on. */
  take() {
    if (this.taken) return;
    const { apps, onTaken } = this.on;
    this.taken = true;
    this.wants = false;
    apps.stop();
    this.clean();
    onTaken(true);
    this.settle(Math.max(0, this.standing(this.act())));
    this.run();
  }

  /** To an act: it plays from its beginning, or changes the style of what somebody is using. */
  jump(act: number) {
    if (this.taken || calm()) return this.still(act);
    this.wants = true;
    this.seek(this.times[act]?.start ?? 0);
    this.run();
  }

  /** One state on or back, and it stands there: a sentence, and what came of it. */
  step(by: 1 | -1) {
    this.pass();
    const stops = this.times.flatMap((one) => [one.sent, one.rest]);
    const next =
      by > 0
        ? (stops.find((one) => one > this.now + 1) ?? stops[0])
        : (stops.findLast((one) => one < this.now - 1) ?? stops.at(-1));
    this.leave();
    this.wants = false;
    this.seek(next ?? 0);
    this.run();
  }

  // ---- where it is

  private start() {
    const { apps, screens } = this.on;
    this.leave();
    this.on.onLive(true);
    apps.clear();
    apps.go(screens[this.round % screens.length]?.address ?? "/");
    this.seek(0);
  }
  /** The application is not theirs any more. */
  private leave() {
    this.on.apps.hold(true);
    if (!this.taken) return;
    this.taken = false;
    this.on.onTaken(false);
  }

  private act = () =>
    Math.max(
      0,
      this.times.findLastIndex((one) => this.now >= one.start),
    );
  private stepIn(act: number) {
    const time = this.times[act];
    if (!time || this.now < time.sent) return -1;
    if (this.now >= time.rest) return time.steps.length;
    return time.steps.findLastIndex((one) => this.now >= one);
  }
  /** The act of which the style is seen, or -1 while there is none. */
  private standing(act: number) {
    const from = this.times[act]?.steps[act === 0 ? 1 : 2] ?? 0;
    return this.now >= from ? act : act - 1;
  }

  /** Goes to a moment and shows what is there then, without the way to it. */
  private seek(now: number) {
    const { apps, acts, onEmpty, onState } = this.on;
    this.now = now;
    this.since = performance.now();
    this.waits = false;
    this.clean();
    apps.stop();
    const act = this.act();
    const style = acts[this.standing(act)]?.style;
    if (style) void apps.show(style).then(() => this.missing(style));
    else apps.clear();
    onEmpty(!style);
    const step = this.stepIn(act);
    this.done = `${act} ${step}`;
    onState({ act, step });
    this.type(act);
    this.grow();
  }

  /** The end of an act, without the way there. */
  private still(act: number) {
    const { apps, acts, onEmpty, onLive } = this.on;
    const style = acts[act]?.style;
    if (!style) return;
    void apps.show(style, "change").then(() => onLive(apps.isThere(style)));
    onEmpty(false);
    this.settle(act);
  }
  private settle(act: number) {
    const { acts, onState } = this.on;
    this.now = this.times[act]?.rest ?? 0;
    this.done = `${act} ${acts[act]?.steps.length}`;
    onState({ act, step: acts[act]?.steps.length ?? 0 });
    this.type(act);
    this.now = (this.times[act]?.end ?? 1) - 1;
    this.since = performance.now();
    this.grow();
  }
  /** The application did not come. Its picture stands in its place, and nothing plays. */
  private missing(style: string) {
    const { apps, onLive, onEmpty } = this.on;
    if (apps.isThere(style)) return;
    this.wants = false;
    onLive(false);
    onEmpty(false);
    this.run();
  }

  // ---- the clock

  private run() {
    const { apps, onPlaying } = this.on;
    const away = !this.seen || this.hidden;
    onPlaying(this.wants);
    apps.rest(away);
    this.pass();
    window.clearTimeout(this.timer);
    this.running = this.wants && !away && !this.waits;
    if (this.running) {
      this.since = performance.now();
      apps.play();
      this.sleep();
    } else apps.pause();
    this.grow();
  }
  /** Takes the time that went by since the last change. */
  private pass() {
    if (!this.running) return;
    const time = performance.now();
    this.now = Math.min(this.now + time - this.since, this.next() - 1);
    this.since = time;
  }
  private sleep() {
    this.timer = window.setTimeout(this.wake, Math.max(0, this.next() - this.now));
  }
  private wake = () => {
    // It goes to the next change and never past it, so that none is left out on a slow machine.
    this.now = this.next();
    this.since = performance.now();
    if (this.now >= (this.times.at(-1)?.end ?? 0)) {
      this.round += 1;
      this.start();
    } else this.change();
    if (this.running && !this.waits) this.sleep();
  };

  /** When something changes next. */
  private next() {
    const act = this.act();
    const time = this.times[act];
    if (!time) return 0;
    const says = this.on.acts[act]?.says ?? "";
    const letters = this.letters(act);
    const [from, long] = this.typingIn(time);
    const letter = from + ((letters + 0.5) / says.length) * long;
    const all = [...time.steps, time.rest, time.end];
    if (letters < says.length) all.push(letter);
    return Math.min(...all.filter((one) => one > this.now));
  }
  private typingIn = ({ start, sent }: Times) =>
    [start + typing.from, sent - start - typing.from - typing.to] as const;
  private letters(act: number) {
    const says = this.on.acts[act]?.says ?? "";
    const [from, long] = this.typingIn(this.times[act] as Times);
    const share = Math.max(0, Math.min(1, (this.now - from) / long));
    // The half that is added above is a letter here, also after a division.
    return Math.floor(share * says.length + 0.5 + 1e-6);
  }

  private change() {
    const act = this.act();
    const step = this.stepIn(act);
    this.type(act);
    const key = `${act} ${step}`;
    if (key === this.done) return;
    this.done = key;
    this.on.onState({ act, step });
    this.grow();
    void this.cue(act, step);
  }
  private type(act: number) {
    const says = this.on.acts[act]?.says ?? "";
    const letters = this.letters(act);
    const key = `${act} ${letters}`;
    if (key === this.typed) return;
    this.typed = key;
    this.on.onTyped(says, letters);
  }
  /** The line of the present act grows by itself. Those before it are full, and those after it empty. */
  private grow() {
    const act = this.act();
    if (calm())
      for (const [index, line] of this.on.lines.entries())
        line.style.setProperty("transform", `scaleX(${index <= act ? 1 : 0})`);
    for (const [index, move] of this.growing.entries()) {
      const { start, end } = this.times[index] as Times;
      move.currentTime = Math.max(0, Math.min(end - start, this.now - start));
      if (index === act && this.running) move.play();
      else move.pause();
    }
  }

  // ---- what the agent does

  /** What begins with a step. */
  private async cue(act: number, step: number) {
    const { apps, acts, onEmpty } = this.on;
    const style = acts[act]?.style;
    if (!style) return;
    const comes = act === 0 ? 1 : 2;
    if (step === comes) {
      // The sentence was typed while the application was loaded. When it is late, the clock waits for it.
      if (!apps.isThere(style)) {
        this.waits = true;
        this.run();
        await apps.load(style);
        if (!this.waits) return;
        this.waits = false;
        this.missing(style);
        this.run();
      }
      if (!apps.isThere(style)) return;
      onEmpty(false);
      await apps.show(style, act === 0 ? "compose" : "change");
    } else if (step === 3) this.sweep(style);
    else if (step === 0 && act > 0) this.sweep(acts[act - 1]?.style ?? "");
  }

  /** Marks everything that can be pressed or filled in, from left to right, as the command counts it. */
  private sweep(style: string) {
    const { apps, marks } = this.on;
    const scene = apps.sceneOf(style);
    if (!scene) return;
    this.clean();
    const scale = marks.clientWidth / scene.width;
    const boxes = scene.controls.map((at) => {
      const one = document.createElement("i");
      const set = (name: string, value: number) =>
        one.style.setProperty(name, `${(value * scale).toFixed(1)}px`);
      set("left", at.x);
      set("top", at.y);
      set("width", at.width);
      set("height", at.height);
      return { one, delay: (at.x / scene.width) * 520 };
    });
    marks.append(...boxes.map(({ one }) => one));
    for (const { one, delay } of boxes)
      one.animate(
        [
          { opacity: 0, transform: "scale(1.25)" },
          { opacity: 1, transform: "scale(1)", offset: 0.3 },
          { opacity: 1, transform: "scale(1)", offset: 0.6 },
          { opacity: 0, transform: "scale(1)" },
        ],
        { delay, duration: 560, fill: "both", easing: "ease-out" },
      );
    window.setTimeout(() => {
      for (const { one } of boxes) one.remove();
    }, 1300);
  }
  private clean() {
    this.on.marks.replaceChildren();
  }
}
