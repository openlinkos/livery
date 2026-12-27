import type { DemoAct, Shown } from "../model.ts";
import { type Apps, calm } from "./apps.ts";

/**
 * The clock of the demonstration on the first page: what is said, what the agent does, and when the application comes
 * into being or changes. All of its times stand at the top.
 */

/** Where the demonstration is. */
export interface State {
  act: number;
  /** The step that the agent is at. -1 is before the first, and as many as there are is after the last. */
  step: number;
}
/** With this step of an act its style is seen: when an interface is built, and when one gets another style. */
const comes = (act: number) => (act === 0 ? 1 : 2);
/** The act of which the style is seen, or -1 while the project has no interface. */
export const actSeen = ({ act, step }: State) => (step >= comes(act) ? act : act - 1);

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
const replacing = [1000, 800, 1200, 1100];
/** So long the finished interface stands before the next sentence, and so long when the page has just been opened. */
const stands = 3600;
const opening = 700;
/** The sentence is typed between these two, counted from the beginning and from the moment in which it is sent. */
const typing = { from: 250, to: 300 };

function timesOf(acts: DemoAct[]): Times[] {
  let at = 0;
  return acts.map((act, index) => {
    const start = at;
    // A Chinese sentence has fewer signs, and each takes longer to type.
    const sent = start + Math.min(1900, act.says.length * 60) + 400;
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
  /** The application is there, or its picture stands for it. */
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
  private near = false;
  private hidden = false;
  private taken = false;
  /** It waits for an application that is not loaded yet. */
  private waits = false;
  private loads = false;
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

  /**
   * The page was written as the first act ends, with a picture of the finished interface, and the demonstration goes on
   * from there: a visitor sees an interface at once, and next how it gets another style. Who asked the system for less
   * movement sees each act as it ends.
   */
  begin() {
    this.settle(0);
    // Who pays for every byte sees the picture, until they press play.
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    void this.load();
    if (calm()) return;
    this.now = (this.times[0]?.end ?? 0) - opening;
    this.wants = true;
    this.run();
  }
  /** Loads the application in every style. The first one takes the place of its picture, and nobody sees when. */
  private load() {
    const { apps, acts, screens } = this.on;
    if (this.loads) return;
    this.loads = true;
    apps.go(screens[0]?.address ?? "/");
    for (const { style } of acts)
      void apps.load(style).then(() => this.seen() === style && this.see(style));
  }
  end() {
    window.clearTimeout(this.timer);
    for (const one of this.growing) one.cancel();
  }

  // ---- what a person does

  /** It is in sight, or it is not. */
  come(near: boolean) {
    this.near = near;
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
    this.load();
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
    this.settle(Math.max(0, actSeen(this.state())));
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
  private state = (): State => ({ act: this.act(), step: this.stepIn(this.act()) });
  /** The style that is seen now, or none while the project has no interface. */
  private seen = () => this.on.acts[actSeen(this.state())]?.style;

  /** Goes to a moment and shows what is there then, without the way to it. */
  private seek(now: number) {
    const { apps, onEmpty, onState } = this.on;
    this.now = now;
    this.since = performance.now();
    this.waits = false;
    this.clean();
    apps.stop();
    const state = this.state();
    const style = this.seen();
    if (style) this.see(style);
    else apps.clear();
    onEmpty(!style);
    this.done = `${state.act} ${state.step}`;
    onState(state);
    this.type(state.act);
    this.grow();
  }

  /** The end of an act, without the way there. */
  private still(act: number) {
    const style = this.on.acts[act]?.style;
    if (!style) return;
    this.on.onEmpty(false);
    this.settle(act);
    this.see(style, "change");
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
  /** Shows the application in a style, and its picture until it is there or when it does not come. */
  private see(style: string, how: "cut" | "change" = "cut") {
    const { apps, onLive } = this.on;
    onLive(apps.isThere(style));
    void apps.show(style, how).then(() => {
      if (this.seen() !== style) return;
      onLive(apps.isThere(style));
      if (!apps.isThere(style)) this.missing();
    });
  }
  /** The application did not come. Its picture stands in its place, and nothing plays. */
  private missing() {
    this.wants = false;
    this.on.onLive(false);
    this.on.onEmpty(false);
    this.run();
  }

  // ---- the clock

  private run() {
    const { apps, onPlaying } = this.on;
    const away = !this.near || this.hidden;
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
    const { apps, acts, onEmpty, onLive } = this.on;
    const style = acts[act]?.style;
    if (!style) return;
    if (step === comes(act)) {
      // The sentence was typed while the application was loaded. When it is late, the clock waits for it, and for the
      // one that it takes the place of.
      const needed = [acts[act - 1]?.style, style].filter((one) => one !== undefined);
      if (!needed.every(apps.isThere)) {
        this.waits = true;
        this.run();
        await Promise.all(needed.map((one) => apps.load(one)));
        if (!this.waits) return;
        this.waits = false;
        if (!apps.isThere(style)) return this.missing();
        this.run();
      }
      onEmpty(false);
      onLive(true);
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
