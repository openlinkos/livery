import type { Browser, Page } from "playwright";
import { elementOf, keyOf, type Missing, measuredOf, together } from "./arrivals.ts";
import type { Stop } from "./explore.ts";
import type { Measured, Room } from "./measure.ts";
import { type Box, Pictures } from "./picture.ts";
import type { Cause, Place, Places } from "./places.ts";
import { ruleOf } from "./rules.ts";
import {
  ask,
  type Device,
  desktop,
  drawn,
  type Mode,
  type Opened,
  phone,
  resize,
} from "./visit.ts";

/** What was measured at a place, in words. */
type Words = Pick<Measured, "element" | "measured" | "required" | "hint">;

/** One of the places at which a cause was seen. */
export interface Spot {
  address: string;
  /** When it was visited. */
  order: number;
  widths: Set<number>;
  modes: Set<Mode>;
  /** What is said when this place speaks for the others. */
  words: Words;
}

export interface Finding extends Measured {
  /** Where it was seen first. */
  on: string;
  address: string;
  /** Those of all places. */
  widths: Set<number>;
  modes: Set<Mode>;
  /** Every place at which the same cause was seen, by its name. */
  places: Map<string, Spot>;
  /** That of the first place. */
  order: number;
  cause: Cause;
  picture?: Buffer;
}

/** A finding as it can be written into a file. */
export type Written = Omit<Finding, "widths" | "modes" | "places" | "picture"> & {
  places: [string, Omit<Spot, "widths" | "modes"> & { widths: number[]; modes: Mode[] }][];
  picture?: string;
};
export const written = ({ widths: _, modes: __, places, picture, ...one }: Finding): Written => ({
  ...one,
  places: [...places].map(([name, { widths, modes, ...spot }]) => [
    name,
    { ...spot, widths: [...widths], modes: [...modes] },
  ]),
  ...(picture && { picture: picture.toString("base64") }),
});
export const readBack = ({ places: all, picture, ...one }: Written): Finding => {
  const places = new Map(
    all.map(([name, { widths, modes, ...spot }]) => [
      name,
      { ...spot, widths: new Set(widths), modes: new Set(modes) },
    ]),
  );
  return {
    ...one,
    places,
    ...everyOf({ places }),
    ...(picture && { picture: Buffer.from(picture, "base64") }),
  };
};

/** What an earlier run has seen on the pages that are not opened again. */
export interface Before {
  findings: Finding[];
  missing: Missing[];
  /** On which page every kind of control was tried. */
  taken: Record<string, string>;
}

/**
 * A finding without the pages that are opened again, or nothing when it was on no other. The first of those that are
 * left speaks for them now. Nobody has looked there for its cause, so only what holds for that page as well is said of
 * it, and no picture shows it.
 */
export function without(
  finding: Finding,
  isAgain: (address: string) => boolean,
  hasRun: (file: string, address: string) => boolean,
): Finding | undefined {
  const places = new Map([...finding.places].filter(([, one]) => !isAgain(one.address)));
  const [first] = [...places].sort((one, other) => one[1].order - other[1].order);
  if (!first) return undefined;
  const [on, { address, order, words }] = first;
  if (on === finding.on) return { ...finding, places };
  const { picture: _, cause, hint: __, ...rest } = finding;
  const { at, selector, usedIn } = cause;
  const isRight = (one: Place | undefined) => one && hasRun(one.file, address);
  return {
    ...rest,
    ...words,
    on,
    address,
    order,
    places,
    cause: {
      // The rule of a style sheet is what the places have in common.
      ...((selector || isRight(at)) && { at }),
      ...(selector && { selector }),
      ...(isRight(usedIn) && { usedIn }),
    },
  };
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
  /** The style by its name, and the fonts that it brings. */
  style: string;
  fonts: string[];
  /** Nothing of it is on a page that is opened now. */
  before?: Before | undefined;
  /** Called with a page after it was given another size, because that can change what stands on it. */
  resized?: ((page: Page, address: string) => Promise<void>) | undefined;
}

/** The widths and modes of all places. */
function everyOf({ places }: Pick<Finding, "places">): Pick<Finding, "widths" | "modes"> {
  const all = [...places.values()];
  return {
    widths: new Set(all.flatMap((one) => [...one.widths])),
    modes: new Set(modes.filter((mode) => all.some((one) => one.modes.has(mode)))),
  };
}

/** How many findings get a picture. */
const mostPictures = 100;

/** Rules that names of sixty letters can break. */
const atRest = ["truncated", "overlap", "overflow"];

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

const modes = ["light", "dark"] as const;
const tried = ["hover", "focus"] as const;
/** The controls of one page that are tried there, for each way of trying them and each mode. */
type Tries = Map<string, { ref: number; key: string }[]>;

const wordsOf = (one: Missing, style: string) => ({
  element: elementOf(one, style),
  measured: measuredOf(one),
});

/** Every finding once, in the order of the pages. */
export function inOrder({ findings, missing: files }: Before, style: string): Finding[] {
  const keys = new Set(findings.map((one) => one.key));
  /** What breaks with the names as they are is no matter of long names. */
  const isKnownAtRest = ({ rule, key }: Finding) =>
    rule === "long-name" &&
    atRest.some((one) => keys.has(`${one} ${key.replace(/^long-name /, "")}`));
  const missing = new Map(files.map((one) => [keyOf(one), wordsOf(one, style)]));
  return findings
    .filter((one) => !isKnownAtRest(one))
    .map((one) => ({ ...one, ...everyOf(one), ...missing.get(one.key) }))
    .sort((one, other) => one.order - other.order || (one.key < other.key ? -1 : 1))
    .map((one, at) => {
      const { picture, ...rest } = one;
      return at < mostPictures && picture ? { ...rest, picture } : rest;
    });
}

/**
 * Measures what it is shown, and reports the same cause once. Many pages are looked at side by side, and the first
 * one in their order speaks for the others, not the one that was ready first.
 */
export class Inspector {
  private readonly all = new Map<string, Finding>();
  private readonly pictures: Pictures;
  /** Files that did not come, from every page. A finding names all that have its cause. */
  private missing: Missing[] = [];
  /** Kinds of controls that a page before this one tries, with the address of that page. */
  private readonly taken = new Map<string, string>();
  private readonly tries = new Map<number, Tries>();
  private readonly options: InspectOptions;

  constructor(options: InspectOptions) {
    this.options = options;
    this.pictures = new Pictures(options.browser);
    const { findings = [], missing = [], taken = {} } = options.before ?? {};
    for (const one of findings) this.all.set(one.key, one);
    this.missing = missing;
    this.taken = new Map(Object.entries(taken));
  }

  /** Everything that was found. `inOrder` puts it together for a report. */
  get found(): Before {
    const { missing, taken } = this;
    return { findings: [...this.all.values()], missing, taken: Object.fromEntries(taken) };
  }

  /**
   * Reads which controls a page has, while others are read too. When the page has its turn, it takes those that no
   * page before it has.
   */
  async read({ page }: Opened, { phone: isPhone }: Device): Promise<(stop: Stop) => void> {
    const here: Tries = new Map();
    for (const mode of modes) {
      if (mode === "dark") {
        await page.emulateMedia({ colorScheme: mode });
        await drawn(page);
      }
      if (!isPhone) here.set(`hover ${mode}`, await ask(page, "hoverable"));
      here.set(`focus ${mode}`, await ask(page, "focusable"));
    }
    await page.emulateMedia({ colorScheme: "light" });
    await drawn(page);
    return (stop) => {
      const own: Tries = new Map();
      for (const [way, controls] of here) {
        if (way.startsWith("focus") && isMenu(stop)) continue;
        const left = controls.filter(({ key }) => {
          const name = `${way} ${key}`;
          if (this.taken.has(name)) return false;
          this.taken.set(name, stop.address);
          return true;
        });
        own.set(way, left);
      }
      this.tries.set(stop.order, own);
    };
  }

  private triesOf(stop: Stop, way: (typeof tried)[number], mode: Mode) {
    return this.tries.get(stop.order)?.get(`${way} ${mode}`) ?? [];
  }

  private async add(stop: Stop, measured: Measured[], width: number, mode: Mode) {
    const { page } = stop.opened;
    const { name, address, order } = stop;
    for (const one of measured) {
      // What holds for a page as a whole is another matter on every page.
      const key = ruleOf(one.rule).ofPage ? `${one.key} ${address}` : one.key;
      const known = this.all.get(key);
      const places = known?.places ?? new Map<string, Spot>();
      const { element, required, hint } = one;
      const spot: Spot = places.get(name) ?? {
        address,
        order,
        widths: new Set(),
        modes: new Set(),
        words: { element, measured: one.measured, required, ...(hint && { hint }) },
      };
      places.set(name, spot);
      spot.widths.add(width);
      spot.modes.add(mode);
      if (known && known.order <= order) continue;
      const entry: Finding = {
        ...one,
        key,
        on: name,
        address,
        widths: spot.widths,
        modes: spot.modes,
        places,
        order,
        cause: {},
      };
      this.all.set(key, entry);
      // A file that did not come stands at no place of the page, so there is nothing to find or to picture.
      if (one.ref < 0) continue;
      const properties = one.properties ?? [];
      const where = await ask(page, "where", one.ref, properties);
      // What goes behind a bar has done nothing wrong. The bar is named in the measurement.
      if (one.rule !== "focus-covered")
        entry.cause = await this.options.places.causeOf(where, properties);
      const before = [...this.all.values()].filter((it) => it.order < order).length;
      if (before < mostPictures) {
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
  private async hover(stop: Stop, width: number, mode: Mode, before: Set<string>) {
    const { page } = stop.opened;
    const all = this.triesOf(stop, "hover", mode);
    if (all.length === 0) return;
    for (const one of all) {
      const at = await ask(page, "aim", one.ref);
      if (!at) continue;
      await page.mouse.move(at.x, at.y);
      await drawn(page);
      const found = await this.contrastOf(page, "hover", one.ref);
      const own = found.filter((it) => !before.has(it.key.replace(/^contrast-hover /, "")));
      await this.add(stop, own, width, mode);
    }
    await page.mouse.move(0, 0);
    await drawn(page);
  }

  /**
   * Where it stands when the page has come to rest. The focus can scroll the page, and a surface that hangs on a
   * button is put back beside it only after that.
   */
  private async placed(page: Page, ref: number, first: Box): Promise<Box> {
    let box = first;
    for (let [frames, still] = [0, 0]; frames < 12 && still < 2; frames++) {
      await drawn(page);
      const now = await ask(page, "box", ref);
      if (!now) break;
      still = now.x === box.x && now.y === box.y ? still + 1 : 0;
      box = now;
    }
    return box;
  }

  /** Every kind of control once on each ground: whether one can see that it has the focus, and read it then. */
  private async focus(stop: Stop, width: number, mode: Mode, before: Set<string>) {
    const { page } = stop.opened;
    const all = this.triesOf(stop, "focus", mode);
    if (all.length === 0) return;
    // A browser shows the focus when the keyboard was used last.
    await page.keyboard.press("F9");
    const size = page.viewportSize() ?? desktop;
    for (const one of all) {
      const at = await ask(page, "focus", one.ref);
      if (!at?.visible) continue;
      const box = await this.placed(page, one.ref, at.box);
      const [left, top] = [Math.max(0, box.x - 8), Math.max(0, box.y - 8)];
      const clip = {
        x: left,
        y: top,
        width: Math.min(size.width, box.x + box.width + 8) - left,
        height: Math.min(size.height, box.y + box.height + 8, top + 400) - top,
      };
      if (clip.width < 4 || clip.height < 4) continue;
      const found = await this.contrastOf(page, "focus", one.ref);
      const after = await page.screenshot({ clip });
      await ask(page, "blur");
      await drawn(page);
      const without = await page.screenshot({ clip });
      const { strong, any, most } = await this.pictures.apart(without, after);
      // A line of one pixel along half of the edge is the least that one finds without looking for it.
      const needed = Math.min(box.width, 400) + Math.min(box.height, 400);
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
      const own = found.filter((it) => !before.has(it.key.replace(/^contrast-focus /, "")));
      await this.add(stop, own, width, mode);
    }
  }

  private async resize({ opened, address }: Stop, width: number, height: number) {
    const isBack = await resize(opened.page, width, height);
    await this.options.resized?.(opened.page, address);
    return isBack;
  }

  async look(stop: Stop) {
    const { page } = stop.opened;
    const { device, kind } = stop;
    for (const opened of [stop.opened, ...(stop.other ? [stop.other] : [])])
      await this.add({ ...stop, opened }, await ask(opened.page, "shifts"), device.width, "light");
    await stop.other?.close();
    await this.arrived(stop);
    for (const mode of modes) {
      if (mode === "dark") {
        await page.emulateMedia({ colorScheme: "dark" });
        await drawn(page);
      }
      const before = await this.contrast(stop, device.width, mode);
      if (!device.phone) await this.hover(stop, device.width, mode, before);
      await this.focus(stop, device.width, mode, before);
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
      const isBack =
        width === device.width ||
        (await this.resize(stop, width, width < 700 ? phone.height : device.height));
      // Some surfaces close when the window changes. The phone looks at them by itself.
      if (!isBack) break;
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
      if ((await ask(page, "lengthen", stop.isObject)) === 0) return;
      await drawn(page);
      // A part that measures its words does it when they come or when it gets another width. These came past it.
      await this.resize(stop, width - 1, page.viewportSize()?.height ?? desktop.height);
      await this.resize(stop, width, page.viewportSize()?.height ?? desktop.height);
      const after = (await ask(page, "geometry", { phone: false }))
        .filter((one) => atRest.includes(one.rule) && !this.all.has(one.key))
        .map((one) => ({
          ...one,
          rule: "long-name",
          key: one.key.replace(/^\S+/, "long-name"),
        }));
      await this.add(stop, after, width, "light");
    }
  }

  /** What the page needs and has not got. Whatever is measured on it after this is measured without it. */
  private async arrived(stop: Stop) {
    const all = await stop.opened.missing(this.options.fonts);
    this.missing = together([...this.missing, ...all]);
    const measured = all.map((one) => ({
      rule: one.rule,
      key: keyOf(one),
      ref: -1,
      ...wordsOf(one, this.options.style),
      required: one.rule === "font-missing" ? "The font file" : "The file",
      ...(one.hint && { hint: one.hint }),
    }));
    await this.add(stop, measured, stop.device.width, "light");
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
