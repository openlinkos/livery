import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { screens } from "@openlinkos/livery-example";
import type { Page } from "playwright";
import { type Mode, settled, sizes, type Width, withPreview } from "./serve.ts";

const axe = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

/** What a style promises in its style.json, for these checks to hold it to. */
export interface Promises {
  /** A pair is a size that follows the width of the window. */
  sizes: (number | [number, number])[];
  weights: number[];
  radii: number[];
  rows: { screen: string; selector: string; count: number };
  mainAction: string;
  longest: number;
}
export interface StyleToMeasure {
  id: string;
  promises: Promises;
  values: Record<string, string>;
}

export interface Result {
  /** The number of the check in spec/checks.md. */
  check: string;
  what: string;
  /** What was measured, in a few words. */
  measured: string;
  wrong: string[];
}

/** The sizes, weights and corners that a screen really shows, what is cut off, and what is too small to hit. */
function inspect({ main, coarse }: { main: string; coarse: boolean }) {
  const sizes = new Set<number>();
  const weights = new Set<number>();
  const radii = new Set<number>();
  const small: string[] = [];
  const cut: string[] = [];
  for (const one of document.querySelectorAll<HTMLElement>("body *")) {
    if (one.closest("svg, script, style") || !one.checkVisibility({ visibilityProperty: true }))
      continue;
    const style = getComputedStyle(one);
    const box = one.getBoundingClientRect();
    if ([...one.childNodes].some((node) => node.nodeType === 3 && node.textContent?.trim())) {
      sizes.add(Math.round(Number.parseFloat(style.fontSize) * 10) / 10);
      weights.add(Number(style.fontWeight));
    }
    const corner = Number.parseFloat(style.borderTopLeftRadius);
    if (
      corner > 0 &&
      !style.borderTopLeftRadius.includes("%") &&
      corner < Math.min(box.width, box.height) / 2 - 0.5
    )
      radii.add(corner);
    if (box.width > 0 && box.right > innerWidth + 1 && getComputedStyle(one).position !== "fixed") {
      let up: HTMLElement | null = one.parentElement;
      while (up && !/auto|scroll|hidden|clip/.test(getComputedStyle(up).overflowX))
        up = up.parentElement;
      if (!up || up === document.body || up === document.documentElement)
        cut.push(
          `${one.className || one.tagName} goes ${Math.round(box.right - innerWidth)}px past the window`,
        );
    }
    if (
      one.matches(
        "a[href], button, input:not([type=range]), select, textarea, [role=checkbox], [role=switch], [role=radio]",
      ) &&
      box.width > 0
    ) {
      // A label is pressed for its field, and so is the frame around an input. A link in a line of text is as high as its line.
      const area = (
        one.closest("label") ??
        (one.matches("input") ? one.parentElement : one) ??
        one
      ).getBoundingClientRect();
      const least = coarse ? 34 : 20;
      const inRow = one.closest("tr, li, p, dd, h1, small");
      if (
        (area.height < least || area.width < least) &&
        !inRow &&
        !one.closest("[aria-hidden=true]") &&
        style.opacity !== "0" &&
        !one.matches("[tabindex='-1']")
      )
        small.push(
          `${one.className || one.tagName} ${Math.round(area.width)}×${Math.round(area.height)}`,
        );
    }
  }
  return {
    sizes: [...sizes],
    weights: [...weights],
    radii: [...radii],
    small: [...new Set(small)],
    cut: [...new Set(cut)].slice(0, 5),
    scrolls: document.documentElement.scrollWidth - innerWidth,
    mains: [...document.querySelectorAll<HTMLElement>(main)].filter(
      (one) =>
        one.checkVisibility({ visibilityProperty: true }) &&
        !one.closest("[role=dialog], [role=alertdialog]"),
    ).length,
  };
}

/**
 * Words that lie on other words. Nothing goes past the window then, and no rule of axe is broken. What stays
 * in place while the page scrolls under it is left out, and so is what a part cuts off at its edge.
 */
function overlaps() {
  const seen: { one: HTMLElement; box: DOMRect; words: string }[] = [];
  for (const one of document.querySelectorAll<HTMLElement>("body *")) {
    const words = [...one.childNodes].filter(
      (node) => node.nodeType === 3 && node.nodeValue?.trim(),
    );
    if (words.length === 0 || one.closest("svg, script, style, [aria-hidden=true]")) continue;
    if (!one.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    const range = document.createRange();
    range.setStartBefore(words[0] as Node);
    range.setEndAfter(words.at(-1) as Node);
    let { left, top, right, bottom } = range.getBoundingClientRect();
    // The box of a line has room over and under its letters, and large type shares that room.
    const letters = Number.parseFloat(getComputedStyle(one).fontSize) * 0.72;
    const room = Math.max(0, ((range.getClientRects()[0]?.height ?? 0) - letters) / 2);
    top += room;
    bottom -= room;
    let stays = false;
    for (let up: HTMLElement | null = one; up; up = up.parentElement) {
      const style = getComputedStyle(up);
      stays ||= style.position === "fixed" || style.position === "sticky";
      if (style.overflow === "visible" && style.clipPath === "none") continue;
      const box = up.getBoundingClientRect();
      if (up === document.body || up === document.documentElement) continue;
      [left, top] = [Math.max(left, box.left), Math.max(top, box.top)];
      [right, bottom] = [Math.min(right, box.right), Math.min(bottom, box.bottom)];
    }
    if (stays || right - left < 4 || bottom - top < 4) continue;
    seen.push({
      one,
      box: new DOMRect(left, top, right - left, bottom - top),
      words: (one.textContent ?? "").trim().slice(0, 24),
    });
  }
  const found: string[] = [];
  seen.forEach(({ one, box, words }, index) => {
    for (const other of seen.slice(index + 1)) {
      const wide = Math.min(box.right, other.box.right) - Math.max(box.left, other.box.left);
      const high = Math.min(box.bottom, other.box.bottom) - Math.max(box.top, other.box.top);
      if (wide > 4 && high > 6 && !one.contains(other.one) && !other.one.contains(one))
        found.push(`"${words}" lies on "${other.words}"`);
    }
  });
  return found.slice(0, 5);
}

/** Contrast of the text and the marks on every ground, by both formulas. Runs in the page, which knows the colours. */
function contrasts(values: Record<string, string>) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  const paint = (...names: string[]) => {
    if (!pen) return [0, 0, 0];
    pen.clearRect(0, 0, 1, 1);
    for (const name of names) {
      const probe = document.createElement("i");
      probe.style.color = `var(${name})`;
      document.body.append(probe);
      pen.fillStyle = getComputedStyle(probe).color;
      probe.remove();
      pen.fillRect(0, 0, 1, 1);
    }
    return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3);
  };
  const light = ([r = 0, g = 0, b = 0]: number[]) => {
    const line = (part: number) =>
      part / 255 <= 0.04045 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4;
    return 0.2126 * line(r) + 0.7152 * line(g) + 0.0722 * line(b);
  };
  const ratio = (one: number[], other: number[]) => {
    const [high = 0, low = 0] = [light(one), light(other)].sort((a, b) => b - a);
    return (high + 0.05) / (low + 0.05);
  };
  const apca = (text: number[], ground: number[]) => {
    const y = ([r = 0, g = 0, b = 0]: number[]) => {
      const sum =
        0.2126729 * (r / 255) ** 2.4 + 0.7151522 * (g / 255) ** 2.4 + 0.072175 * (b / 255) ** 2.4;
      // biome-ignore lint/suspicious/noApproximativeNumericConstant: APCA is defined with this number.
      return sum < 0.022 ? sum + (0.022 - sum) ** 1.414 : sum;
    };
    const [t, g] = [y(text), y(ground)];
    const raw = g > t ? (g ** 0.56 - t ** 0.57) * 1.14 : (g ** 0.65 - t ** 0.62) * 1.14;
    return Math.abs(raw) < 0.1 ? 0 : (Math.abs(raw) - 0.027) * 100;
  };
  const has = (job: string) => job in values;
  const name = (job: string) => values[job] ?? "";
  const grounds = ["ground", "page", "raised"].filter(has);
  const texts = [
    "text",
    "text-with",
    "text-naming",
    "text-waiting",
    "link",
    "success",
    "warning",
    "danger",
    "info",
  ].filter(has);
  const states = [
    "success-mark",
    "warning-mark",
    "danger-mark",
    "info-mark",
    "neutral-mark",
  ].filter(has);
  // A state that is a surface has its word on it. It is held to the contrast of that word.
  const surfaces = has("on-mark");
  const marks = [
    ...(surfaces ? [] : states.filter((one) => one !== "neutral-mark")),
    "data-1",
    "data-2",
    "data-3",
    "data-4",
    "data-5",
    "data-6",
    "focus",
  ].filter(has);
  const pair = (text: string, ground: string, over = "") => {
    const under = over ? paint(name(ground), name(over)) : paint(name(ground));
    return {
      pair: `${text} on ${ground}${over ? " under the pointer" : ""}`,
      ratio: ratio(paint(name(text)), under),
      apca: apca(paint(name(text)), under),
    };
  };
  return {
    text: [
      ...grounds.flatMap((ground) =>
        // A surface over the page can have an ink of its own.
        (ground === "raised" && has("on-raised") ? ["on-raised"] : texts).flatMap((text) => [
          pair(text, ground),
          pair(text, ground, "hover"),
        ]),
      ),
      ...(surfaces ? states.map((state) => pair("on-mark", state)) : []),
      ...(has("on-action") ? [pair("on-action", "action")] : []),
      ...(has("on-chosen") && has("chosen") ? [pair("on-chosen", "chosen")] : []),
    ],
    marks: marks.map((mark) => ({
      pair: `${mark} on page`,
      ratio: ratio(paint(name(mark)), paint(name("page"))),
    })),
  };
}

async function faults(page: Page): Promise<string[]> {
  await page.evaluate(axe);
  return page.evaluate(async () => {
    const { violations } = await (
      window as unknown as {
        axe: {
          run: (
            where: Document,
            options: object,
          ) => Promise<{
            violations: { id: string; nodes: { target: string[]; failureSummary?: string }[] }[];
          }>;
        };
      }
    ).axe.run(document, {
      runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"],
      rules: { region: { enabled: false } },
    });
    // A control behind a bar that stays at the edge of the window can be scrolled free. It is judged there.
    const free = (target: string) => {
      const control = document.querySelector(target);
      control?.scrollIntoView({ block: "center" });
      const box = control?.getBoundingClientRect();
      if (!control || !box || box.width < 24 || box.height < 24) return false;
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      return [-11, 11].every((off) => {
        const there = document.elementFromPoint(x, y + off);
        return there !== null && control.contains(there);
      });
    };
    return violations.flatMap((one) =>
      one.nodes
        .filter(
          (node) =>
            one.id !== "target-size" ||
            !node.failureSummary?.includes("obscured") ||
            !free(node.target.join(" ")),
        )
        .slice(0, 3)
        .map((node) =>
          `${one.id}: ${node.target.join(" ")} ${node.failureSummary?.match(/contrast of [\d.]+/)?.[0] ?? ""}`.trim(),
        ),
    );
  });
}

/** Goes through every screen of the example in one style and holds it to its promises and to the specification. */
export async function measure(style: StyleToMeasure): Promise<Result[]> {
  const results = new Map<string, Result>();
  const note = (check: string, what: string, measured: string, wrong: string[] = []) => {
    const old = results.get(check);
    results.set(check, {
      check,
      what,
      measured: measured || (old?.measured ?? ""),
      wrong: [...(old?.wrong ?? []), ...wrong],
    });
  };
  const seen = { sizes: new Set<number>(), weights: new Set<number>(), radii: new Set<number>() };
  const { promises, values } = style;
  let shown = 0;

  await withPreview(async ({ origin, open }) => {
    const at = (address: string) => `${origin}/view/${style.id}${address}`;
    for (const width of Object.keys(sizes).map(Number) as Width[])
      for (const mode of ["light", "dark"] as Mode[]) {
        const context = await open(width, mode);
        const page = await context.newPage();
        const said: string[] = [];
        page.on("pageerror", (error) => said.push(error.message));
        page.on(
          "console",
          (message) =>
            ["error", "warning"].includes(message.type()) &&
            said.push(message.text().split("\n")[0] ?? ""),
        );
        for (const screen of screens) {
          await page.goto(at(screen.address));
          await settled(page);
          shown += 1;
          const place = `${screen.id} at ${width}, ${mode}`;
          const found = await page.evaluate(inspect, {
            main: promises.mainAction,
            coarse: width === 390,
          });
          for (const key of ["sizes", "weights", "radii"] as const)
            for (const value of found[key]) seen[key].add(value);
          for (const key of ["sizes", "weights", "radii"] as const)
            note(
              "values",
              "Sizes of text, weights and corners are those that the style promises",
              "",
              found[key]
                .filter(
                  (value) =>
                    !promises[key].some((one) =>
                      typeof one === "number"
                        ? Math.abs(one - value) < 0.06
                        : value > one[0] - 0.06 && value < one[1] + 0.06,
                    ),
                )
                .map((value) => `${place}: ${key} ${value}`),
            );
          note(
            "overflow",
            "Nothing goes past the edge of the window",
            "",
            [
              ...found.cut,
              ...(found.scrolls > 1 ? [`the page scrolls sideways by ${found.scrolls}px`] : []),
            ].map((one) => `${place}: ${one}`),
          );
          note(
            "overlap",
            "No words lie on other words",
            "",
            (await page.evaluate(overlaps)).map((one) => `${place}: ${one}`),
          );
          note(
            "main-action",
            "At most one main action on a page",
            "",
            found.mains > 1 ? [`${place}: ${found.mains}`] : [],
          );
          note(
            "targets",
            "Everything that is pressed is large enough",
            "",
            found.small.map((one) => `${place}: ${one}`),
          );
          note(
            "accessibility",
            "The rules of WCAG 2.2 AA that axe can check, contrast included",
            "",
            (await faults(page)).map((one) => `${place}: ${one}`),
          );
        }
        note(
          "console",
          "The browser reports no error and no warning",
          "",
          said.map((one) => `${width}, ${mode}: ${one}`),
        );

        if (width === 1440) {
          const { text, marks } = await page.evaluate(contrasts, values);
          const least = text.reduce((low, one) => (one.ratio < low.ratio ? one : low));
          const quiet = text
            .filter((one) => /^text(-with|-naming)? /.test(one.pair))
            .reduce((low, one) => (one.apca < low.apca ? one : low));
          note(
            `contrast-${mode}`,
            `Text on every ground, ${mode}`,
            `lowest ${least.ratio.toFixed(2)}:1, ${least.pair}; APCA of reading text at least Lc ${quiet.apca.toFixed(0)}, ${quiet.pair}`,
            text
              .filter((one) => one.ratio < 4.5)
              .map((one) => `${one.pair}: ${one.ratio.toFixed(2)}`),
          );
          const faint = marks.filter((one) => one.ratio < 3);
          note(
            `marks-${mode}`,
            `Marks, chart lines and the focus on the page, ${mode}`,
            `lowest ${Math.min(...marks.map((one) => one.ratio)).toFixed(2)}:1${faint.length ? `; under 3:1 and always beside a word: ${faint.map((one) => `${one.pair.split(" ")[0]} ${one.ratio.toFixed(2)}`).join(", ")}` : ""}`,
            faint
              .filter((one) => !/^(success|warning)-mark/.test(one.pair))
              .map((one) => `${one.pair}: ${one.ratio.toFixed(2)}`),
          );
        }

        if (width === 1440 && mode === "light") {
          await page.goto(
            at(screens.find((one) => one.id === promises.rows.screen)?.address ?? "/"),
          );
          await settled(page);
          const rows = await page
            .locator(promises.rows.selector)
            .evaluateAll(
              (all) =>
                all.filter((one) => one.getBoundingClientRect().bottom <= innerHeight + 1).length,
            );
          note(
            "rows",
            "Rows in view at 1440 by 900",
            `${rows}, promised ${promises.rows.count}`,
            Math.abs(rows - promises.rows.count) > 1 ? [`${rows} in view`] : [],
          );

          // The place of an action is told from the end of the title or from a side of the window.
          const places: { id: string; [from: string]: string }[] = [];
          for (const screen of screens.filter((one) => one.recipe === "list")) {
            await page.goto(at(screen.address));
            await settled(page);
            const spot = await page.evaluate((main) => {
              const title = document.querySelector("h1")?.getBoundingClientRect();
              const action = document.querySelector(main)?.getBoundingClientRect();
              const top = Math.round(action?.top ?? 0);
              const { left = 0, right = 0 } = action ?? {};
              return {
                "after the title": `${Math.round(left - (title?.right ?? 0))} at ${top}`,
                "from the left": `${Math.round(left)} at ${top}`,
                "from the right": `${Math.round(innerWidth - right)} at ${top}`,
              };
            }, promises.mainAction);
            places.push({ id: screen.id, ...spot });
          }
          const froms = Object.keys(places[0] ?? {}).filter((from) => from !== "id");
          const same = froms.find((from) => new Set(places.map((one) => one[from])).size === 1);
          note(
            "places",
            "The main action stands in the same place on every list",
            same ? `${places[0]?.[same]}, ${same}` : "",
            same
              ? []
              : places.map((one) => `${one.id}: ${froms.map((from) => `${one[from]} ${from}`)}`),
          );

          const heights = async (address: string) => {
            await page.goto(at(address));
            await settled(page);
            return page.evaluate(() =>
              [...document.querySelectorAll("h1, [role=group]")]
                .filter((one) => one.checkVisibility())
                .map(
                  (one) =>
                    `${one.tagName} ${Math.round(one.getBoundingClientRect().top)}+${Math.round(one.getBoundingClientRect().height)}`,
                )
                .join(", "),
            );
          };
          const [waiting, there] = [
            await heights("/experiments?show=loading"),
            await heights("/experiments"),
          ];
          note(
            "shift",
            "Nothing moves when a list has been loaded",
            there,
            waiting === there ? [] : [`loading ${waiting}, loaded ${there}`],
          );
        }
        await context.close();
      }

    // Movement is looked at with the settings of somebody who has asked for nothing.
    const context = await open(1440, "light");
    const page = await context.newPage();
    for (const [motion, longest] of [
      ["no-preference", promises.longest],
      ["reduce", 1],
    ] as const) {
      await page.emulateMedia({ reducedMotion: motion });
      const times: string[] = [];
      for (const address of [
        "/",
        "/experiments",
        "/experiments/new",
        "/experiments/firn-temperature",
        "/about",
      ]) {
        await page.goto(at(address), { waitUntil: "commit" });
        for (let turn = 0; turn < 6; turn++) {
          times.push(
            ...(await page.evaluate(
              (limit) =>
                document
                  .getAnimations()
                  .filter((one) => one.timeline === document.timeline)
                  .flatMap((one) => {
                    const time = one.effect?.getTiming();
                    const length = Number(time?.duration ?? 0);
                    return length > limit && time?.iterations !== Infinity
                      ? [`${(one as CSSAnimation).animationName ?? "a transition"} ${length}ms`]
                      : [];
                  }),
              longest,
            )),
          );
          await page.waitForTimeout(40);
        }
      }
      note(
        motion === "reduce" ? "reduced-motion" : "durations",
        motion === "reduce"
          ? "Nothing moves for a person who asked for less movement"
          : "No movement is longer than the style promises",
        `limit ${longest}ms`,
        [...new Set(times)],
      );
    }
    await context.close();

    // 200% text: half as many pixels for the same window.
    const zoomed = await open(1440, "light");
    const half = await zoomed.newPage();
    await half.setViewportSize({ width: 720, height: 450 });
    for (const screen of screens) {
      await half.goto(at(screen.address));
      await settled(half);
      const { cut, scrolls } = await half.evaluate(inspect, {
        main: promises.mainAction,
        coarse: false,
      });
      note(
        "zoom",
        "Nothing is cut off at 200% in a window of 1440",
        "",
        [...cut, ...(scrolls > 1 ? [`it scrolls sideways by ${scrolls}px`] : [])].map(
          (one) => `${screen.id}: ${one}`,
        ),
      );
    }
    await zoomed.close();
  });

  const line = (all: Set<number>) => [...all].sort((a, b) => a - b).join(" ");
  const values_ = results.get("values");
  if (values_)
    values_.measured = `sizes ${line(seen.sizes)}; weights ${line(seen.weights)}; corners ${line(seen.radii)}`;
  for (const result of results.values())
    result.measured ||= `${shown} pictures of ${screens.length} screens`;
  return [...results.values()];
}
