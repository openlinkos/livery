import type { Browser, Page } from "playwright";
import type { Stop } from "./explore.ts";
import type { Measured, Room } from "./measure.ts";
import { type Box, Pictures } from "./picture.ts";
import type { Cause, Places } from "./places.ts";
import { ask, desktop, drawn, type Mode, phone } from "./visit.ts";

export interface Finding extends Measured {
  /** Where it was seen first. */
  on: string;
  address: string;
  widths: Set<number>;
  modes: Set<Mode>;
  /** Every place at which the same cause was seen. */
  places: Set<string>;
  cause: Cause;
  picture?: Buffer;
}

/** Widths between a phone and a large window, a finger apart. */
export const sweep = Array.from({ length: 28 }, (_, at) => 1440 - at * 40);
const stateWidths = [1440, 1280, 1024, 768, 640, 480, 390, 360];

export interface InspectOptions {
  browser: Browser;
  places: Places;
  /** Values of the style that text can be written in. */
  values: string[];
  mainAction?: string | undefined;
  /** How many findings get a picture. */
  pictures?: number;
}

/** The small window of the sweep that a large one is compared with. */
const small = 400;

/**
 * What a large window makes narrower than the small one, when that is so for everything that fills the small one.
 * A narrow form or a card for signing in is as wide in both. Columns beside each other fill the window.
 */
function narrower(width: number, wide: Room, narrow: Room) {
  if (width < 1000 || wide.across > width / 2) return undefined;
  const both = Object.entries(narrow.things).flatMap(([ref, before]) => {
    const now = wide.things[Number(ref)];
    return now !== undefined && before >= small / 2 ? [{ ref: Number(ref), before, now }] : [];
  });
  if (both.length < 2 || both.some((one) => one.now > one.before + 1)) return undefined;
  const middle = both.sort((one, other) => one.now / one.before - other.now / other.before)[
    Math.floor(both.length / 2)
  ];
  // A fifth less is more than the padding of a card takes that has the whole width on a phone.
  if (!middle || middle.now > 0.8 * middle.before) return undefined;
  return { refs: both.map((one) => one.ref), ...middle };
}

/** A menu has its own way of moving the focus, and closes when it loses it. */
const isMenu = ({ kind, seen }: Stop) =>
  kind === "layer" && seen.layers.some((one) => /menu|listbox/.test(one));

/** Measures what it is shown, and reports the same cause once. */
export class Inspector {
  readonly found = new Map<string, Finding>();
  private readonly pictures: Pictures;
  private readonly hovered = new Set<string>();
  private readonly focused = new Set<string>();
  private readonly options: InspectOptions;

  constructor(options: InspectOptions) {
    this.options = options;
    this.pictures = new Pictures(options.browser);
  }

  private async add(stop: Stop, measured: Measured[], width: number, mode: Mode) {
    const { page } = stop.opened;
    for (const one of measured) {
      const known = this.found.get(one.key);
      if (known) {
        known.widths.add(width);
        known.modes.add(mode);
        known.places.add(stop.name);
        continue;
      }
      const entry: Finding = {
        ...one,
        on: stop.name,
        address: stop.address,
        widths: new Set([width]),
        modes: new Set([mode]),
        places: new Set([stop.name]),
        cause: {},
      };
      this.found.set(one.key, entry);
      const properties = one.properties ?? [];
      const where = await ask(page, "where", one.ref, properties);
      // What goes behind a bar has done nothing wrong. The bar is named in the measurement.
      if (one.rule !== "focus-covered")
        entry.cause = await this.options.places.causeOf(where, properties);
      const taken = [...this.found.values()].filter((it) => it.picture).length;
      if (taken < (this.options.pictures ?? 40)) {
        // Only while it has the focus does the bar lie over it.
        if (one.rule === "focus-covered") {
          await ask(page, "top");
          await ask(page, "focus", one.ref);
        }
        const picture = await this.pictureOf(page, one.ref).catch(() => undefined);
        if (picture) entry.picture = picture;
      }
    }
  }

  /** A part of the page around an element, with a frame around it. */
  private async pictureOf(page: Page, ref: number): Promise<Buffer | undefined> {
    const at = await page.evaluate(() => [scrollX, scrollY] as const);
    let box = await ask(page, "box", ref);
    const size = page.viewportSize() ?? desktop;
    if (!box) return undefined;
    if (box.y < 0 || box.y + Math.min(box.height, 200) > size.height || box.x < 0) {
      box = await ask(page, "box", ref, true);
      if (!box) return undefined;
    }
    const [wide, high] = [
      Math.min(size.width, Math.max(480, Math.min(box.width + 160, 900))),
      Math.min(size.height, Math.max(200, Math.min(box.height + 120, 600))),
    ];
    const clip: Box = {
      x: Math.max(
        0,
        Math.min(size.width - wide, box.x + Math.min(box.width, wide - 80) / 2 - wide / 2),
      ),
      y: Math.max(
        0,
        Math.min(size.height - high, box.y + Math.min(box.height, high - 60) / 2 - high / 2),
      ),
      width: wide,
      height: high,
    };
    const picture = await page.screenshot({ clip });
    await page.evaluate(([x, y]) => scrollTo(x, y), at);
    const { width, height } = box;
    return this.pictures.framed(picture, { x: box.x - clip.x, y: box.y - clip.y, width, height });
  }

  private async geometry(stop: Stop, width: number) {
    const { page } = stop.opened;
    const isPhone = stop.device.phone;
    const { mainAction } = this.options;
    await this.add(
      stop,
      await ask(page, "geometry", { phone: isPhone, mainAction }),
      width,
      "light",
    );
    await this.add(stop, await ask(page, "marks"), width, "light");
  }

  /** Contrast in one state. Text on a picture is compared with the picture. */
  private async contrastOf(page: Page, state: "rest" | "hover" | "focus", within?: number) {
    const { found, unknown } = await ask(page, "contrast", {
      ...(within !== undefined && { within }),
      state,
      values: this.options.values,
    });
    const rule = state === "rest" ? "contrast" : `contrast-${state}`;
    for (const { ref, least, ink } of unknown.slice(0, state === "rest" ? 60 : 6)) {
      const clip = await ask(page, "spot", ref);
      if (!clip) continue;
      await ask(page, "hide", ref, true);
      await drawn(page);
      const ground = await page.screenshot({ clip });
      await ask(page, "hide", ref, false);
      const ratio = await this.pictures.contrastOn(ground, ink);
      if (ratio >= least - 0.05) continue;
      const measured = `${ratio.toFixed(2)}:1 where its ground is worst`;
      found.push(await ask(page, "describe", ref, rule, measured, `${least}:1`));
    }
    return found;
  }

  private async contrast(stop: Stop, width: number, mode: Mode) {
    const { page } = stop.opened;
    const found = await this.contrastOf(page, "rest");
    if (stop.kind === "page") await ask(page, "top");
    await this.add(stop, found, width, mode);
    return new Set(found.map((one) => one.key.replace(/^contrast /, "")));
  }

  /** Every kind of control and row once on each ground, with the real pointer over it. */
  private async hover(stop: Stop, width: number, mode: Mode, atRest: Set<string>) {
    const { page } = stop.opened;
    for (const one of await ask(page, "hoverable")) {
      const key = `${mode} ${one.key}`;
      if (this.hovered.has(key)) continue;
      const at = await ask(page, "aim", one.ref);
      if (!at) continue;
      this.hovered.add(key);
      await page.mouse.move(at.x, at.y);
      await drawn(page);
      const found = await this.contrastOf(page, "hover", one.ref);
      const own = found.filter((it) => !atRest.has(it.key.replace(/^contrast-hover /, "")));
      await this.add(stop, own, width, mode);
    }
    await page.mouse.move(0, 0);
    await drawn(page);
  }

  /** Every kind of control once on each ground: whether one can see that it has the focus, and read it then. */
  private async focus(stop: Stop, width: number, mode: Mode, atRest: Set<string>) {
    const { page } = stop.opened;
    if (isMenu(stop)) return;
    // A browser shows the focus when the keyboard was used last.
    await page.keyboard.press("F9");
    const size = page.viewportSize() ?? desktop;
    for (const one of await ask(page, "focusable")) {
      const key = `${mode} ${one.key}`;
      if (this.focused.has(key)) continue;
      this.focused.add(key);
      const at = await ask(page, "focus", one.ref);
      if (!at?.visible) continue;
      const [left, top] = [Math.max(0, at.box.x - 8), Math.max(0, at.box.y - 8)];
      const clip = {
        x: left,
        y: top,
        width: Math.min(size.width, at.box.x + at.box.width + 8) - left,
        height: Math.min(size.height, at.box.y + at.box.height + 8, top + 400) - top,
      };
      if (clip.width < 4 || clip.height < 4) continue;
      await drawn(page);
      const found = await this.contrastOf(page, "focus", one.ref);
      const after = await page.screenshot({ clip });
      await ask(page, "blur");
      await drawn(page);
      const before = await page.screenshot({ clip });
      const { strong, any, most } = await this.pictures.apart(before, after);
      // A line of one pixel along half of the edge is the least that one finds without looking for it.
      const needed = Math.min(at.box.width, 400) + Math.min(at.box.height, 400);
      if (strong < needed) {
        const measured =
          any === 0
            ? "No pixel changes when it gets the focus"
            : `${any} pixels change, the strongest by ${most.toFixed(1)}:1, and ${strong} by 3:1 or more`;
        await this.add(
          stop,
          [
            await ask(
              page,
              "describe",
              one.ref,
              "focus-style",
              measured,
              `${Math.round(needed)} pixels that change by 3:1`,
            ),
          ],
          width,
          mode,
        );
      }
      const own = found.filter((it) => !atRest.has(it.key.replace(/^contrast-focus /, "")));
      await this.add(stop, own, width, mode);
    }
  }

  private async resize(stop: Stop, width: number, height: number) {
    await stop.opened.page.setViewportSize({ width, height });
    await drawn(stop.opened.page);
    // Components that measure their own width draw themselves anew after that.
    await stop.opened.page.waitForTimeout(40);
    await drawn(stop.opened.page);
  }

  async look(stop: Stop) {
    const { page } = stop.opened;
    const { device, kind } = stop;
    await this.add(stop, await ask(page, "shifts"), device.width, "light");
    for (const mode of ["light", "dark"] as const) {
      if (mode === "dark") {
        await page.emulateMedia({ colorScheme: "dark" });
        await drawn(page);
      }
      const atRest = await this.contrast(stop, device.width, mode);
      if (!device.phone) await this.hover(stop, device.width, mode, atRest);
      await this.focus(stop, device.width, mode, atRest);
    }
    await page.emulateMedia({ colorScheme: "light" });
    await drawn(page);
    if (kind === "page" || (kind === "layer" && !isMenu(stop)))
      await this.add(stop, await ask(page, "covered"), device.width, "light");
    await this.report(stop);
    if (device.phone) {
      await this.geometry(stop, device.width);
      if (kind === "page") await this.long(stop, [phone.width]);
      return;
    }
    const layers = stop.seen.layers.length;
    const rooms = new Map<number, Room>();
    for (const width of kind === "page" ? sweep : stateWidths) {
      if (width !== device.width)
        await this.resize(stop, width, width < 700 ? phone.height : device.height);
      // Some surfaces close when the window changes. The phone looks at them by itself.
      if (kind === "layer" && (await ask(page, "seen")).layers.length < layers) break;
      await this.geometry(stop, width);
      if (kind === "page" && (width >= 1000 || width === small))
        rooms.set(width, await ask(page, "room"));
    }
    await this.squeezed(stop, rooms);
    if (kind === "page") await this.long(stop, [360, 768, 1440]);
  }

  private async squeezed(stop: Stop, rooms: Map<number, Room>) {
    const narrow = rooms.get(small);
    for (const [width, wide] of narrow ? rooms : []) {
      const less = narrower(width, wide, narrow as Room);
      if (!less) continue;
      const measured = `The page stands in ${Math.round(wide.across)} of ${width}px, and what has ${Math.round(less.before)}px in a window of ${small} has ${Math.round(less.now)}px`;
      if (stop.opened.page.viewportSize()?.width !== width)
        await this.resize(stop, width, desktop.height);
      await this.add(
        stop,
        await ask(stop.opened.page, "squeezed", less.refs, measured),
        width,
        "light",
      );
    }
  }

  /** The same measurements with names of sixty letters, for what they alone break. */
  private async long(stop: Stop, widths: number[]) {
    const { page } = stop.opened;
    for (const width of widths) {
      if (page.viewportSize()?.width !== width)
        await this.resize(stop, width, width < 700 ? phone.height : desktop.height);
      if ((await ask(page, "lengthen")) === 0) return;
      await drawn(page);
      const after = (await ask(page, "geometry", { phone: false }))
        .filter(
          (one) => /^(truncated|overlap|overflow)$/.test(one.rule) && !this.found.has(one.key),
        )
        .map((one) => ({
          ...one,
          rule: "long-name",
          key: one.key.replace(/^\S+/, "long-name"),
        }));
      await this.add(stop, after, width, "light");
    }
  }

  private async report(stop: Stop) {
    // What was not sent on purpose fails in the application.
    const isHeld = stop.opened.held().length > 0;
    const errors = stop.opened
      .errors()
      .filter((one) => !isHeld || !/fetch|network|abort/i.test(one));
    for (const words of new Set(errors))
      await this.add(
        stop,
        [
          {
            rule: "page-error",
            key: `page-error ${words}`,
            ref: 0,
            element: "The page",
            measured: words,
            required: "No error",
          },
        ],
        stop.device.width,
        "light",
      );
  }
}
