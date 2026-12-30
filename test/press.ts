import { readFileSync } from "node:fs";
import type { Page } from "playwright";
import { screens } from "../example/src/routes.ts";
import type { Served, Width } from "../preview/scripts/serve.ts";

/**
 * Presses everything in the example application of a style that looks as if it could be pressed, and says
 * what had no effect. An effect is another address, another page, a file, a message, the focus somewhere
 * else, or any change of what is shown. It begins at every screen and at every component, and goes on from
 * whatever a press has opened.
 */
export interface Pressed {
  /** How many things were pressed. */
  presses: number;
  /** In how many states of the application something was pressed. */
  states: number;
  /** What had no effect, or was an error: where, what, and how it was reached. */
  wrong: string[];
}

interface Thing {
  key: string;
  /**
   * How it is pressed: a pointer, a pointer and an arrow key on a scale, a pointer on a strip of values, or
   * words for a field.
   */
  how: "pointer" | "scale" | "strip" | "words" | "keyboard" | "look";
  x: number;
  y: number;
  /** Two places along a scale or a strip. At one of them at least there is another value than the present one. */
  along: { x: number; y: number }[];
  what: string;
}

interface Step {
  key: string;
}

interface State {
  address: string;
  steps: Step[];
}

/** Runs in the page. It is one function, because the page gets its source and nothing around it. */
function inThePage() {
  const pressable =
    "a[href], button, input, select, textarea, summary, [role=button], [role=link], [role=checkbox], [role=radio], [role=switch], [role=tab], [role=menuitem], [role=menuitemradio], [role=menuitemcheckbox], [role=option], [role=slider]";
  const said = (one: Element | null): string =>
    (one?.textContent ?? "").replace(/\s+/g, " ").trim();
  const nameOf = (one: Element): string => {
    const label = one.getAttribute("aria-label");
    if (label) return label;
    const by = one.getAttribute("aria-labelledby");
    if (by)
      return by
        .split(" ")
        .map((id) => said(document.getElementById(id)))
        .join(" ");
    const field = one as HTMLInputElement;
    if (field.labels?.length) return said(field.labels[0] ?? null);
    return said(one) || one.getAttribute("title") || field.placeholder || "";
  };
  const patternOf = (path: string) =>
    path
      .split("?")[0]
      ?.replace(/^\/view\/[^/]+/, "")
      .replace(
        /^(\/(?:experiments|flights|stock|orders|team|field-parties|samples))\/(?!new$)[^/]+/,
        "$1/:one",
      ) ?? "";
  const seen = (one: Element) => {
    const box = one.getBoundingClientRect();
    return (
      box.width > 1 &&
      box.height > 1 &&
      one.checkVisibility({ visibilityProperty: true, opacityProperty: true })
    );
  };
  const off = (one: Element) =>
    one.matches(":disabled, [aria-disabled=true], [data-disabled]") ||
    one.closest("[inert], [data-press-not]") !== null;
  /** What has its effect already, such as the tab that is open or the page that is shown. */
  const taken =
    "[role=radio][aria-checked=true], [role=tab][aria-selected=true], input[type=radio]:checked, [aria-current]:not([aria-current=false])";
  const chosen = (one: Element) =>
    one.matches(taken) ||
    (one.matches("a[href]") && (one as HTMLAnchorElement).href === location.href.split("#")[0]) ||
    (one.matches("label") && one.querySelector(taken) !== null);
  const kindOf = (one: Element) =>
    `${one.getAttribute("role") ?? one.tagName.toLowerCase()}.${one.getAttribute("class")?.split(" ")[0] ?? ""}`;

  /** A point of it that a finger would hit, or nothing when something lies over all of it. */
  const pointOf = (one: Element) => {
    const box = one.getBoundingClientRect();
    const [left, right] = [Math.max(box.left, 0), Math.min(box.right, window.innerWidth)];
    const [top, bottom] = [Math.max(box.top, 0), Math.min(box.bottom, window.innerHeight)];
    for (const down of [0.5, 0.25, 0.75, 0.1, 0.9])
      for (const across of [0.5, 0.25, 0.75, 0.05, 0.95, 0.4, 0.6]) {
        const x = left + (right - left) * across;
        const y = top + (bottom - top) * down;
        const hit = document.elementFromPoint(x, y);
        if (!hit || !one.contains(hit)) continue;
        // A row holds buttons of its own, and they are pressed by themselves.
        const inner = hit.closest(pressable);
        if (inner && inner !== one && one.contains(inner)) continue;
        return { x, y };
      }
    return undefined;
  };

  /** Two places along a scale. The one of a slider is its track, and what has the role is only the knob on it. */
  const alongOf = (one: Element) => {
    let track = one;
    while (track.getBoundingClientRect().width < 60 && track.parentElement)
      track = track.parentElement;
    const box = track.getBoundingClientRect();
    return [0.3, 0.7]
      .map((share) => ({ x: box.left + box.width * share, y: box.top + box.height / 2 }))
      .filter(({ x, y }) => {
        const hit = document.elementFromPoint(x, y);
        return hit !== null && (track.contains(hit) || hit.contains(track));
      });
  };
  /** Values side by side that are drawn as one image. One that belongs to a row is pressed with the row. */
  const isStrip = (one: Element) => {
    if (!one.matches("[role=img]") || one.childElementCount < 8 || one.closest(pressable))
      return false;
    return !one.parentElement || getComputedStyle(one.parentElement).cursor !== "pointer";
  };
  /**
   * What lies around the knob of a scale is pressed with the scale, at two places. In its middle the scale can stand
   * already, and then a press there rightly changes nothing.
   */
  const isTrack = (one: Element) =>
    said(one) === "" && one.querySelector("[role=slider], input[type=range]") !== null;

  const things = () => {
    // While something lies over the page, only what can be hit is there.
    const layer = document.querySelector(
      "[role=dialog], [role=alertdialog], [role=menu], [role=listbox]",
    );
    const reached = (one: Element) => !layer || layer.contains(one) || pointOf(one) !== undefined;
    const strips = [...document.querySelectorAll("[role=img]")].filter(isStrip);
    const known = [...document.querySelectorAll(pressable), ...strips];
    const pointed = [...document.body.querySelectorAll("*")].filter(
      (one) =>
        !known.includes(one) &&
        !isTrack(one) &&
        getComputedStyle(one).cursor === "pointer" &&
        (!one.parentElement || getComputedStyle(one.parentElement).cursor !== "pointer") &&
        !one.closest(pressable),
    );
    const places = new Map<string, number>();
    return [...known, ...pointed].flatMap((one) => {
      if (off(one) || chosen(one) || !seen(one) || !reached(one)) return [];
      const field = one.matches("input, textarea") ? (one as HTMLInputElement) : undefined;
      const type = field?.type ?? "";
      // A field that a component keeps for the form has no name and cannot be reached.
      if (field?.matches("[tabindex='-1'], [aria-hidden=true]")) return [];
      const link = one.matches("a[href]") ? (one as HTMLAnchorElement).getAttribute("href") : null;
      // The days of a calendar are one thing, apart from the one that is chosen.
      const name = one.closest("[role=grid]")
        ? `day${one.closest("[aria-selected=true]") ? " that is chosen" : ""}`
        : nameOf(one)
            .replace(/\d[\d.,:]*/g, "#")
            .slice(0, 80);
      const at = link
        ? `link ${kindOf(one)} to ${link.replace(/^\/view\/[^/]+/, "")}`
        : `${patternOf(location.pathname)} ${kindOf(one)} "${name}"`;
      const place = places.get(at) ?? 0;
      places.set(at, place + 1);
      if (place > 1 && one.closest("[role=grid]")) return [];
      const outside = link !== null && /^[a-z]+:/.test(link) && !link.startsWith(location.origin);
      const how = outside
        ? "look"
        : strips.includes(one)
          ? "strip"
          : type === "range" || one.matches("[role=slider]")
            ? "scale"
            : field && !["checkbox", "radio", "button", "submit"].includes(type)
              ? "words"
              : "pointer";
      return [{ one, how, key: link ? at : `${at}${place ? ` ${place}` : ""}`, name }];
    });
  };

  /** Everything that is shown, as text. What changes by pointing or by having the focus is left out. */
  const print = (withHints = false) => {
    const copy = document.documentElement.cloneNode(true) as HTMLElement;
    const hints = withHints ? "" : ", [role=tooltip], [class*=tooltip], [class*=hint]";
    for (const one of copy.querySelectorAll(`script, link, style${hints}`)) one.remove();
    const pointing =
      /^(data-(focused|pressed|highlighted|popup-open|touched|hover.*|starting-style|ending-style|press-.*)|tabindex|aria-describedby)$/;
    for (const one of [copy, ...copy.querySelectorAll("*")])
      for (const { name } of [...one.attributes])
        if (pointing.test(name)) one.removeAttribute(name);
    const fields = [...document.querySelectorAll<HTMLInputElement>("input, textarea, select")].map(
      (one) => `${one.value}${one.checked}${one.indeterminate}`,
    );
    const scrolled = [
      document.scrollingElement,
      ...document.querySelectorAll("main, article, form, [class]"),
    ]
      .filter((one) => one && one.scrollHeight > one.clientHeight + 4)
      .map((one) => Math.round((one?.scrollTop ?? 0) / 8));
    return `${copy.outerHTML}\n${fields.join("|")}\n${scrolled.join()}`;
  };

  // What is copied is not seen in the page.
  let copies = 0;
  const board = navigator.clipboard;
  if (board) {
    const write = board.writeText.bind(board);
    board.writeText = (words: string) => {
      copies += 1;
      return write(words);
    };
  }

  let pressed: Element | undefined;
  const api = {
    list: () => things().map(({ key, how }) => ({ key, how })),
    /** Brings it into view, and says where it is pressed. */
    find(key: string) {
      const found = things().find((one) => one.key === key);
      if (!found) return undefined;
      pressed = found.one;
      const isRead = found.how === "scale" || found.how === "strip";
      const near = pointOf(found.one);
      // Of a row at the edge of the window a few pixels can be seen. Chromium gives a tap on the last seven to the
      // page itself, and a person moves the row into the window before pressing it.
      const { top, bottom, height } = found.one.getBoundingClientRect();
      const left = Math.min(bottom, window.innerHeight) - Math.max(top, 0);
      const isCut = left < Math.min(height, 24) - 1;
      if (!near || isCut || (isRead && alongOf(found.one).length < 2))
        found.one.scrollIntoView({ block: "center", inline: "center" });
      const point = pointOf(found.one);
      return {
        key,
        how: point || found.how !== "pointer" ? found.how : "keyboard",
        what: found.name,
        x: point?.x ?? 0,
        y: point?.y ?? 0,
        along: isRead ? alongOf(found.one) : [],
      };
    },
    focusOn: () => (pressed as HTMLElement | undefined)?.focus(),
    look: () => `${print()}\n${copies}`,
    /** What is read from a scale is often in a hint. */
    read: () => print(true),
    /** The focus counts when it went somewhere else than to the thing that was pressed. */
    focus() {
      const one = document.activeElement;
      if (!one || one === document.body || !pressed) return "";
      if (one === pressed || pressed.contains(one) || one.contains(pressed)) return "";
      return `${kindOf(one)} ${nameOf(one).slice(0, 40)}`;
    },
    layer: () =>
      document.querySelector("[role=dialog], [role=alertdialog], [role=menu], [role=listbox]") !==
      null,
  };
  (window as unknown as { presses: typeof api }).presses = api;
}

declare global {
  interface Window {
    presses: {
      list: () => { key: string; how: Thing["how"] }[];
      find: (key: string) => Thing | undefined;
      focusOn: () => void;
      look: () => string;
      read: () => string;
      focus: () => string;
      layer: () => boolean;
    };
  }
}

const frames = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );

export async function pressEverything(
  served: Served,
  style: string,
  width: Width,
  { workers = 4, only }: { workers?: number; only?: RegExp } = {},
): Promise<Pressed> {
  const manifest = JSON.parse(readFileSync(`styles/${style}/style.json`, "utf8")) as Record<
    "components" | "own",
    Record<string, unknown>
  >;
  const root = `${served.origin}/view/${style}`;
  const queue: State[] = [
    ...screens.map((one) => one.address),
    ...Object.keys({ ...manifest.components, ...manifest.own }).map((name) => `/parts/${name}`),
  ]
    .filter((one) => !only || only.test(one))
    .map((address) => ({ address, steps: [] }));
  const known = new Set(queue.map((one) => one.address));
  const seen = new Set<string>();
  const wrong: string[] = [];
  let presses = 0;
  let states = 0;
  let busy = 0;

  const visit = async (page: Page, state: State, note: { event: string; error: string }) => {
    const press = async (key: string): Promise<{ thing: Thing; effect: string } | undefined> => {
      const thing = await page.evaluate((one) => window.presses.find(one), key);
      if (!thing) return undefined;
      await frames(page);
      note.event = "";
      if (thing.how === "pointer" && width === 1440) {
        await page.mouse.move(thing.x, thing.y);
        await frames(page);
      }
      // The pointer comes first. With the focus on it a scale shows a value already, and may have moved.
      if (thing.how === "scale" || thing.how === "strip") {
        const url = page.url();
        const read = () => page.evaluate(() => window.presses.read());
        let isShown = false;
        for (const { x, y } of thing.along) {
          const first = await read();
          if (width === 390) await page.touchscreen.tap(x, y);
          else await page.mouse.click(x, y);
          // The value has to be there when the finger is gone again, and as long as somebody reads it.
          await page.waitForTimeout(450);
          if (page.url() !== url) return { thing, effect: "address" };
          isShown = (await read()) !== first;
          if (isShown) break;
        }
        if (!isShown) return { thing, effect: "" };
        if (thing.how === "strip") return { thing, effect: "shown" };
      }
      if (thing.how === "scale" || thing.how === "words" || thing.how === "keyboard")
        await page.evaluate(() => window.presses.focusOn());
      const before = { look: await page.evaluate(() => window.presses.look()), url: page.url() };
      if (thing.how === "look") return { thing, effect: "outside" };
      if (thing.how === "scale") {
        const value = () =>
          page.evaluate(() => {
            const one = document.activeElement;
            return `${one?.getAttribute("aria-valuetext")} ${(one as HTMLInputElement)?.value}`;
          });
        const first = await value();
        await page.keyboard.press("ArrowLeft");
        if ((await value()) === first) await page.keyboard.press("ArrowRight");
      } else if (thing.how === "words") {
        await page.keyboard.type("7");
        await page.keyboard.press("ArrowUp");
      } else if (thing.how === "keyboard") await page.keyboard.press("Enter");
      else if (width === 390) await page.touchscreen.tap(thing.x, thing.y);
      else await page.mouse.click(thing.x, thing.y);
      for (const wait of [0, 40, 120, 300, 700]) {
        await page.waitForTimeout(wait);
        // Without an answer the page itself is being changed for another one.
        const there = await frames(page).then(
          () => true,
          () => false,
        );
        if (!there) return { thing, effect: "address" };
        if (note.event) return { thing, effect: note.event };
        if (page.url() !== before.url) return { thing, effect: "address" };
        const after = await page
          .evaluate(() => ({ look: window.presses.look(), focus: window.presses.focus() }))
          .catch(() => undefined);
        if (!after) return { thing, effect: "address" };
        if (after.look !== before.look) return { thing, effect: "shown" };
        if (after.focus) return { thing, effect: "focus" };
      }
      return { thing, effect: "" };
    };
    /** A link may lead to another document. Until that one is there, the page cannot be asked. */
    const once = async <T>(ask: () => Promise<T>): Promise<T> => {
      for (let more = 40; ; more -= 1)
        try {
          return await ask();
        } catch (error) {
          const moving = /context was destroyed|interrupted by another|undefined/.test(`${error}`);
          if (!moving || more === 0) throw error;
          await page.waitForTimeout(100);
        }
    };
    const begin = async () => {
      await once(() => page.goto(root + state.address));
      await page.locator("h1:visible, main:visible, [role=dialog]:visible").first().waitFor();
      await page.waitForTimeout(state.address.startsWith("/parts/") ? 120 : 30);
      await frames(page);
      for (const { key } of state.steps) {
        if (!(await press(key))) return false;
        await page.waitForTimeout(60);
      }
      return true;
    };
    const way = [state.address, ...state.steps.map((one) => one.key)].join(" > ");
    const list = () => once(() => page.evaluate(() => window.presses.list()));

    try {
      if (!(await begin())) return;
      if (note.error) wrong.push(`${way}: ${note.error}`);
      note.error = "";
      const here = (await list()).filter((one) => !seen.has(one.key));
      if (here.length > 0) states += 1;
      let fresh = true;
      for (const { key } of here) {
        if (seen.has(key)) continue;
        seen.add(key);
        if (!fresh && !(await begin())) return;
        fresh = false;
        const done = await press(key);
        if (!done) continue;
        presses += 1;
        if (process.env.PRESSES) console.log(`${way} | ${key} | ${done.effect}`);
        const isRead = done.thing.along.length > 0 || /scale|strip/.test(done.thing.how);
        const lacks = isRead ? "shows no value where it is pressed" : "does nothing";
        if (!done.effect) wrong.push(`${way}: "${done.thing.what}" ${lacks} (${key})`);
        if (note.error) wrong.push(`${way} > ${key}: ${note.error}`);
        note.error = "";
        if (done.effect === "outside") {
          fresh = true;
          continue;
        }
        await page.waitForLoadState();
        await page.waitForTimeout(60);
        const address = page.url().startsWith(root)
          ? page.url().slice(root.length).split("#")[0] || "/"
          : "";
        if (address && !known.has(address)) {
          known.add(address);
          queue.push({ address, steps: [] });
        }
        // An address outside of the example belongs to the project, and is not followed.
        if (!address) continue;
        const more = (await list()).some((one) => !seen.has(one.key));
        if (more && state.steps.length < 5)
          queue.push({ address: state.address, steps: [...state.steps, { key }] });
      }
    } catch (error) {
      wrong.push(`${way}: ${error instanceof Error ? error.message.split("\n")[0] : error}`);
    }
  };

  const work = async () => {
    const context = await served.open(width, "light", {
      acceptDownloads: true,
      permissions: ["clipboard-read", "clipboard-write"],
    });
    await context.addInitScript(inThePage);
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const note = { event: "", error: "" };
    page.on("download", () => {
      note.event = "file";
    });
    page.on("filechooser", () => {
      note.event = "choice of a file";
    });
    context.on("page", (other) => {
      note.event = "window";
      void other.close();
    });
    page.on("pageerror", (error) => {
      note.error = error.message;
    });
    for (;;) {
      // What an address shows is pressed first, so that the longer way to the same thing is not taken.
      const at = queue.findIndex((one) => one.steps.length === 0);
      const state = queue.splice(Math.max(0, at), 1)[0];
      if (!state) {
        if (busy === 0) break;
        await new Promise((done) => setTimeout(done, 50));
        continue;
      }
      busy += 1;
      await visit(page, state, note);
      busy -= 1;
    }
    await context.close();
  };
  await Promise.all(Array.from({ length: workers }, work));
  return { presses, states, wrong };
}
