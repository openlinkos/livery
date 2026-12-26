import {
  type TerminalElement,
  type TerminalOutput,
  type TerminalRecording,
  type TerminalSettings,
  type TerminalSize,
  terminal,
} from "@openlinkos/livery-spec";
import { expect, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-react";
import { findParts, focusByKeyboard, getPart, mount, settled } from "../mount.ts";
import { defineSuite, recorder } from "../suite.ts";
import { poll } from "../wait.ts";

type Write = Parameters<TerminalOutput>[0];

const label = "Shell on web-01";
const base = {
  label,
  output: (write: Write) => {
    write("web-01 $ uptime\r\n 02:14:07 up 41 days\r\nweb-01 $ ");
  },
  onInput: () => {},
};
const recording: TerminalRecording = {
  columns: 40,
  rows: 6,
  events: [
    [0, "$ "],
    [1, "ls\r\n"],
    [70, "api db\r\n$ "],
  ],
};
const moments = [
  { id: "ls", position: 1, label: "ls" },
  { id: "db", position: 70, label: "psql db" },
];
const wide: TerminalRecording = { columns: 200, rows: 4, events: [[0, "x".repeat(200)]] };
/** The same session in the two versions of a file. In the third each time is that since the last. */
const files = {
  2: [
    { version: 2, width: 40, height: 6, idle_time_limit: 2 },
    [0, "o", "$ "],
    [1, "m", "list"],
    [1, "o", "ls\r\n"],
    [3, "r", "60x8"],
    [3, "m", ""],
    [70, "o", "api db\r\n$ "],
  ],
  3: [
    { version: 3, term: { cols: 40, rows: 6 }, idle_time_limit: 2 },
    [0, "o", "$ "],
    [1, "m", "list"],
    [0, "o", "ls\r\n"],
    [2, "r", "60x8"],
    [0, "m", ""],
    [67, "o", "api db\r\n$ "],
  ],
} as const;
const fileOf = (version: 2 | 3) => files[version].map((line) => JSON.stringify(line)).join("\n");
const red = "\u001B[31mfailed\u001B[0m \u001B[38;2;120;200;255mblue\u001B[0m";
const link = "\u001B]8;;https://example.com/docs\u001B\\the manual\u001B]8;;\u001B\\";

const screen = () => getPart(terminal, "screen");
const input = () => getPart(terminal, "input");
const seek = () => getPart(terminal, "seek") as HTMLInputElement;
const time = () => getPart(terminal, "time").textContent;
const button = (name: string) => {
  const found = [...getPart(terminal, "root").querySelectorAll("button")].find(
    (element) => element.getAttribute("aria-label") === name || element.textContent === name,
  );
  if (!found) throw new Error(`no button “${name}”`);
  return found;
};
/** Picks from a `Select` or a `Combobox`, by what it is called and by what stands there. */
async function pick(name: string, wanted: string | RegExp) {
  await userEvent.click(page.getByRole("combobox", { name }));
  await userEvent.click(page.getByRole("option", { name: wanted }));
}
/** Where one is, in the seconds of the recording. */
const seconds = () => {
  const [minutes = 0, rest = 0] = (time()?.split(" ")[0] ?? "").split(":").map(Number);
  return minutes * 60 + rest;
};
const list = () => screen().querySelector('[role="list"]');
/** The lines that a screen reader finds. */
const lines = () => [...(list()?.children ?? [])].map((line) => line.textContent?.trimEnd() ?? "");
const text = () => lines().join("\n").trim();
const canBeSeen = (element: HTMLElement) =>
  element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
/** Where the letters are drawn: a canvas, or elements, and not the text for screen readers. */
const drawing = () =>
  screen().querySelector("canvas") ??
  [...screen().querySelectorAll<HTMLElement>('[aria-hidden="true"] span')]
    .find((span) => span.textContent?.trim() && canBeSeen(span))
    ?.closest('[aria-hidden="true"]');

/** What draws is loaded only when a terminal needs it. */
const started = () =>
  poll(() => findParts(terminal, "input").length, { message: "a terminal", turns: 200 }).toBe(1);
const written = (words: string | RegExp, message = "what is written") =>
  poll(text, { message, turns: 80 }).toMatch(words);
/** Longer than anything here takes that is not to happen. */
const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 250));

/** Starts a terminal and hands out what writes to it. */
async function start(
  target: Parameters<typeof mount>[0],
  props: object = {},
  terminal?: TerminalSettings,
) {
  let write: Write | undefined;
  const { update } = await mount(
    target,
    "Terminal",
    {
      ...base,
      output: (given: Write) => {
        write = given;
      },
      ...props,
    },
    { terminal },
  );
  await poll(() => write, { message: "something to write with", turns: 200 }).toBeDefined();
  return { write: write as Write, update };
}

/** Runs where the browser has no graphics card to offer, or has run out of places to draw. */
async function withoutWebgl(run: () => Promise<void>) {
  const { getContext } = HTMLCanvasElement.prototype;
  const spy = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (
    this: HTMLCanvasElement,
    ...given: unknown[]
  ) {
    if (given[0] === "webgl2") return null;
    return Reflect.apply(getContext, this, given);
  } as typeof getContext);
  try {
    await run();
  } finally {
    spy.mockRestore();
  }
}

/** Runs with a clipboard that belongs to nobody. */
async function withClipboard(run: (copied: readonly string[]) => Promise<void>, holds = "") {
  const copied = recorder<string>();
  const real = navigator.clipboard;
  const value = {
    writeText: async (text: string) => copied.call(text),
    readText: async () => holds,
  };
  Object.defineProperty(navigator, "clipboard", { configurable: true, value });
  try {
    await run(copied.values);
  } finally {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: real });
  }
}

/** Opens the field and types into it. */
async function find(words: string) {
  await userEvent.click(button("Find in the terminal"));
  await userEvent.keyboard(words);
}
const found = () => getPart(terminal, "found").textContent;
const matches = () => findParts(terminal, "match");
const marked = () => matches().filter((match) => match.hasAttribute("data-highlighted"));

/** Runs and gives the style attributes and style elements that were written meanwhile. */
async function stylesWritten(run: () => Promise<void>) {
  const count = () =>
    document.querySelectorAll("style").length + document.adoptedStyleSheets.length;
  const before = count();
  const spy = vi.spyOn(Element.prototype, "setAttribute");
  try {
    await run();
    const attributes = spy.mock.calls.filter(([name]) => name === "style");
    return { elements: count() - before, attributes: attributes.length };
  } finally {
    spy.mockRestore();
  }
}

export const terminalSuite = defineSuite(terminal, {
  base,
  samples: { recording, moments },
  reach: {
    input: {
      props: {},
      terminal: { textSize: 15, font: "legible", palette: "soft-light", copyOnSelect: true },
      act: started,
    },
    slider: {
      props: { output: (write: Write) => write("a line\r\n".repeat(300)) },
      async act() {
        await started();
        await written("a line");
        await userEvent.hover(screen());
      },
    },
    match: {
      props: { output: (write: Write) => write("api failed\r\ndb failed\r\n") },
      async act() {
        await started();
        await written("db failed");
        await find("failed");
        await poll(() => matches().length, { message: "words that are marked" }).toBe(2);
      },
    },
    highlighted: {
      props: { recording, defaultPosition: 70 },
      async act() {
        await started();
        await written("api db");
        await find("d");
        await poll(() => marked().length, { message: "words that were found last" }).toBe(1);
      },
    },
    find: { act: () => userEvent.click(button("Find in the terminal")) },
    found: { props: { recording }, act: () => find("nowhere") },
    moment: { props: { recording, moments } },
    moments: { props: { recording: fileOf(3) } },
    current: { props: { recording, moments, defaultPosition: 5 } },
  },
  checks: {
    semantics: {
      requires:
        "is a text field with the name that was given, tells how to leave it, and has its lines as a list that is read out without interrupting",
      async run(target) {
        const { write, update } = await start(target);
        expect(input()).toHaveRole("textbox");
        expect(input()).toHaveAccessibleName(label);
        expect(input()).toHaveAccessibleDescription(
          "Press Escape, then Tab to leave the terminal.",
        );
        write("two\r\nlines");
        await written("two\nlines");
        expect(list(), "the lines").toHaveAccessibleName(label);
        const live = () => screen().querySelector("[aria-live]")?.getAttribute("aria-live");
        expect(live(), "how it is read out").toBe("polite");

        const status = screen().parentElement?.querySelector('[role="status"]');
        expect(status?.textContent, "a place for news, before there is any").toBe("");
        await update({ ...base, busy: true });
        expect(status?.textContent, "what is said while it connects").toBe("Connecting");
        const retry = recorder();
        await update({ ...base, error: "The connection is closed.", onRetry: retry.call });
        expect(getPart(terminal, "problem").textContent).toContain("The connection is closed.");
        await userEvent.click(button("Try again"));
        expect(retry.count, "a wish to connect again").toBe(1);
        expect(text(), "what stays").toBe("two\nlines");

        await mount(target, "Terminal", { label, recording });
        await started();
        expect(input()).toHaveAccessibleName(label);
        expect(input()).not.toHaveAccessibleDescription();
        expect(live(), "how a recording is read out").toBe("off");
        expect(seek()).toHaveRole("slider");
        expect(seek()).toHaveAccessibleName("Position");
        expect(seek()).toHaveAttribute("aria-valuetext", "0:00 of 1:10");
      },
    },
    output: {
      requires:
        "tells the size, then asks for the output once and gives it the size, writes it in order, says when it is drawn, and ends it when it goes",
      async run(target) {
        const order: string[] = [];
        let write: Write | undefined;
        const told: unknown[] = [];
        const props = {
          ...base,
          onResize: (size: TerminalSize) => {
            order.push("size");
            told.push(size);
          },
          output: (given: Write, size: () => TerminalSize) => {
            order.push("output");
            told.push(size());
            write = given;
            return () => order.push("end");
          },
        };
        const { update } = await mount(target, "Terminal", props);
        await poll(() => order, { message: "order of calls" }).toEqual(["size", "output"]);
        // A project writes its functions anew at each render.
        await update({
          ...props,
          output: (given: Write, size: () => TerminalSize) => props.output(given, size),
        });
        await pause();
        expect(told[1], "the size that output can ask for").toEqual(told[0]);
        expect(order, "calls after another render").toEqual(["size", "output"]);

        const lines = Array.from({ length: 20_000 }, (_, index) => `line ${index}\r\n`);
        const half = lines.length / 2;
        write?.(lines.slice(0, half).join(""));
        // Two halves of a letter, as they come over a wire.
        const bytes = new TextEncoder().encode(`${lines.slice(half).join("")}节点`);
        write?.(bytes.slice(0, -2));
        const drawn = write?.(bytes.slice(-2));
        await expect(drawn, "the promise of the last piece").resolves.toBeUndefined();
        await written(/line 19998\nline 19999\n节点$/);

        await cleanup();
        expect(order.at(-1), "the last call").toBe("end");
      },
    },
    ending: {
      requires:
        "ends what `output` started, also when it is an `async` function that is not done yet, and takes one that gives nothing to end",
      async run(target) {
        const ended = recorder<string>();
        let goOn = () => {};
        const waiting = new Promise<void>((resolve) => {
          goOn = resolve;
        });
        await mount(target, "Terminal", {
          ...base,
          output: async (write: Write) => {
            await write("first");
            await waiting;
            return () => ended.call("late");
          },
        });
        await written("first");
        await cleanup();
        expect(ended.values, "before there is something to end").toEqual([]);
        goOn();
        await poll(() => ended.values, { message: "what is ended" }).toEqual(["late"]);

        await mount(target, "Terminal", { ...base, output: (write: Write) => write("a line") });
        await written("a line");
        await cleanup();
      },
    },
    typing: {
      requires:
        "gives what is typed and pasted as the program expects it, and nothing when nobody listens",
      async run(target) {
        const typed = recorder<string>();
        const given = () => typed.values.splice(0).join("");
        const { update } = await start(target, { onInput: typed.call });
        await userEvent.click(screen());
        expect(document.activeElement, "the focus after a click").toBe(input());
        await userEvent.keyboard("ls{Enter}{Control>}c{/Control}{ArrowUp}{Tab}");
        expect(given(), "what the keys give").toBe("ls\r\u0003\u001B[A\t");
        const clipboardData = new DataTransfer();
        clipboardData.setData("text/plain", "节点\n2");
        input().dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true }));
        expect(given(), "what is pasted").toBe("节点\r2");

        const locks = { readOnly: true, busy: true, error: "Closed." };
        for (const [name, value] of Object.entries(locks)) {
          await update({ ...base, onInput: typed.call, [name]: value });
          expect(input(), name).toHaveAttribute("readonly");
          await userEvent.keyboard("ls{Enter}");
          input().dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true }));
          expect(given(), `what is given with ${name}`).toBe("");
        }
        await update({ ...base, onInput: typed.call });
        await userEvent.keyboard("ls");
        expect(given(), "what the keys give afterwards").toBe("ls");
      },
    },
    leaving: {
      requires:
        "lets the focus in and out with the keyboard, with Escape and Tab, or with Tab alone when nobody can type, and shows where it is",
      async run(target) {
        const typed = recorder<string>();
        const { update } = await start(target, { onInput: typed.call });
        await userEvent.tab();
        expect(document.activeElement, "the focus after Tab").toBe(input());
        const { outlineStyle, outlineWidth } = getComputedStyle(screen());
        expect(outlineStyle, "the line around the screen").not.toBe("none");
        expect(Number.parseFloat(outlineWidth), "width of the line").toBeGreaterThanOrEqual(1);

        await userEvent.keyboard("{Tab}");
        expect(document.activeElement, "the focus after Tab inside").toBe(input());
        await userEvent.keyboard("{Escape}a{Tab}");
        expect(document.activeElement, "the focus after another key").toBe(input());
        expect(typed.values.join(""), "what the program gets").toBe("\t\u001Ba\t");
        await userEvent.keyboard("{Escape}{Tab}");
        expect(document.activeElement, "the focus after Escape and Tab").not.toBe(input());
        expect(typed.values.at(-1), "the last that the program gets").toBe("\u001B");

        await update({ ...base, readOnly: true });
        await focusByKeyboard(input());
        await userEvent.keyboard("{Tab}");
        expect(document.activeElement, "the focus when nobody can type").not.toBe(input());
      },
    },
    reading: {
      requires: "moves through the lines and copies them with the keyboard when nobody can type",
      async run(target) {
        const { write } = await start(target, { readOnly: true });
        await write(Array.from({ length: 200 }, (_, index) => `line ${index}`).join("\r\n"));
        await written(/line 199$/);
        await focusByKeyboard(input());
        await userEvent.keyboard("{Home}");
        await written(/^line 0\n/, "the lines after Home");
        await userEvent.keyboard("{ArrowDown}");
        await written(/^line 1\n/, "the lines after ArrowDown");
        const page = lines().filter(Boolean).length;
        await userEvent.keyboard("{PageDown}");
        await poll(() => Number(lines()[0]?.replace("line ", "")), {
          message: "the first line after PageDown",
          turns: 80,
        }).toBeGreaterThanOrEqual(page - 1);
        await userEvent.keyboard("{End}");
        await written(/line 199$/, "the lines after End");

        await withClipboard(async (copied) => {
          await userEvent.keyboard("{Control>}a{/Control}{Control>}c{/Control}");
          expect(copied.join("").replaceAll("\r", "").trim(), "what is copied").toMatch(
            /^line 0\nline 1\n[\s\S]*line 199$/,
          );
        });
      },
    },
    size: {
      requires:
        "has as many columns and rows as there is room for, also when the room or the text changes",
      async run(target) {
        const sizes = recorder<TerminalSize>();
        const { write } = await start(target, { onResize: sizes.call });
        await settled();
        const now = () => sizes.values.at(-1) as TerminalSize;
        const fits = (when: string) => {
          const box = screen().getBoundingClientRect();
          const drawn = drawing()?.getBoundingClientRect();
          expect(drawn?.right, `the end of the lines ${when}`).toBeLessThanOrEqual(box.right);
          expect(drawn?.bottom, `the lowest line ${when}`).toBeLessThanOrEqual(box.bottom);
          expect(drawn?.width, `width of the lines ${when}`).toBeGreaterThan(box.width * 0.85);
          expect(drawn?.height, `height of the lines ${when}`).toBeGreaterThan(box.height * 0.85);
        };
        const first = now();
        fits("at first");
        expect(first.columns, "columns").toBeGreaterThan(40);
        write(`${"x".repeat(first.columns)}\r\nnext`);
        await written(new RegExp(`^x{${first.columns}}\nnext$`), "a line as long as the screen");

        await page.viewport(360, 800);
        await poll(() => now().columns, { message: "columns" }).toBeLessThan(first.columns);
        await settled();
        fits("in a narrow window");

        const narrow = now();
        const { dataset, style } = document.documentElement;
        try {
          style.setProperty("--lv-text-code-font-size", "24px");
          dataset.density = "compact";
          await poll(() => now().columns, { message: "columns of larger text" }).toBeLessThan(
            narrow.columns * 0.7,
          );
          await settled();
          fits("with larger text");
        } finally {
          style.removeProperty("--lv-text-code-font-size");
          delete dataset.density;
        }
      },
    },
    policy: {
      requires:
        "keeps to style-src 'self' while it draws, with the graphics card, without it, and after losing it",
      async run(target) {
        const nothing = { elements: 0, attributes: 0 };
        const draw = async () => {
          const { write } = await start(target);
          await write(`${red}\r\n`);
          await written("failed");
          await poll(drawing, { message: "something to see" }).toBeTruthy();
        };
        expect(await stylesWritten(draw), "styles written").toEqual(nothing);
        const canvas = screen().querySelector("canvas");
        const lost = canvas?.getContext("webgl2")?.getExtension("WEBGL_lose_context");
        if (lost) {
          const lose = async () => {
            lost.loseContext();
            await poll(() => canvas?.isConnected, { message: "the lost canvas", turns: 100 }).toBe(
              false,
            );
            await poll(drawing, { message: "something to see afterwards" }).toBeTruthy();
          };
          expect(await stylesWritten(lose), "styles written after a loss").toEqual(nothing);
        }
        await withoutWebgl(async () => {
          expect(await stylesWritten(draw), "styles written without WebGL").toEqual(nothing);
          expect(screen().querySelector("canvas"), "a canvas").toBeNull();
        });
      },
    },
    card: {
      requires: "takes one place on the graphics card at most, and gives it back when it goes",
      async run(target) {
        const places = new Set<WebGL2RenderingContext>();
        const { getContext } = HTMLCanvasElement.prototype;
        const spy = vi
          .spyOn(HTMLCanvasElement.prototype, "getContext")
          .mockImplementation(function (this: HTMLCanvasElement, ...given: unknown[]) {
            const context = Reflect.apply(getContext, this, given);
            if (context instanceof WebGL2RenderingContext) places.add(context);
            return context;
          } as typeof getContext);
        const taken = () => [...places].filter((place) => !place.isContextLost()).length;
        try {
          const { write } = await start(target);
          await write("a line");
          await poll(drawing, { message: "something to see" }).toBeTruthy();
          expect(taken(), "places while it is there").toBeLessThanOrEqual(1);
          await cleanup();
          expect(taken(), "places after it has gone").toBe(0);
        } finally {
          spy.mockRestore();
        }
      },
    },
    colours: {
      requires: "draws with the font and the colours of the style",
      async run(target) {
        await withoutWebgl(async () => {
          const { write } = await start(target);
          await write(red);
          await poll(drawing, { message: "something to see" }).toBeTruthy();
          const word = (text: string) => {
            const spans = [...(drawing()?.querySelectorAll("span") ?? [])];
            const found = spans.find((span) => span.textContent === text);
            if (!found) throw new Error(`“${text}” is not drawn`);
            return getComputedStyle(found);
          };
          const sample = screen().appendChild(document.createElement("i"));
          const drawn = (color: string) => {
            sample.style.color = color;
            return getComputedStyle(sample).color;
          };
          const wanted = drawn("var(--lv-color-terminal-red)");
          const own = drawn("rgb(120 200 255)");
          sample.remove();
          expect(word("failed").color, "the red of a program").toBe(wanted);
          expect(word("blue").color, "a colour of its own").toBe(own);
          expect(word("failed").fontFamily, "the font").toBe(getComputedStyle(screen()).fontFamily);
        });
      },
    },
    finding: {
      requires:
        "finds words on the screen and in the lines that have left it, newest first, marks them where they stand, and goes back and on, while the size stays and the program hears nothing",
      async run(target) {
        const typed = recorder<string>();
        const sizes = recorder<TerminalSize>();
        const { write } = await start(target, { onInput: typed.call, onResize: sizes.call });
        await write(
          `Ready at 9\r\n${"a line\r\n".repeat(200)}not ready\r\n节点 is ready\r\nweb-01 $ `,
        );
        await written(/web-01 \$$/);
        await userEvent.click(screen());
        const told = sizes.count;
        await userEvent.keyboard("{Control>}{Shift>}f{/Shift}{/Control}");
        const field = getPart(terminal, "find").querySelector("input");
        expect(document.activeElement, "the focus after the keys for it").toBe(field);
        await userEvent.keyboard("ready");
        await poll(found, { message: "what is said of the words" }).toBe("3 of 3");
        await poll(() => matches().length, { message: "the words that are marked" }).toBe(2);
        expect(marked().length, "the ones that were found last").toBe(1);

        const columns = sizes.values.at(-1)?.columns ?? 1;
        const lies = (match: HTMLElement | undefined, column: number, length: number) => {
          const box = drawing()?.getBoundingClientRect() ?? new DOMRect();
          const letter = box.width / columns;
          const is = match?.getBoundingClientRect() ?? new DOMRect();
          const where = "where the mark lies, in letters";
          expect((is.left - box.left) / letter, where).toBeCloseTo(column, 0);
          expect(is.width / letter, "how long the mark is, in letters").toBeCloseTo(length, 0);
        };
        // A Chinese letter takes the room of two.
        lies(marked()[0], 8, 5);

        await userEvent.keyboard("{Enter}");
        await poll(found, { message: "after Enter" }).toBe("2 of 3");
        lies(marked()[0], 4, 5);
        await userEvent.keyboard("{Enter}");
        await poll(found, { message: "after another Enter" }).toBe("1 of 3");
        await written(/^Ready at 9/, "the lines after going to the first");
        await poll(() => marked().length, { message: "the first, once it is in view" }).toBe(1);
        await userEvent.click(button("Next match"));
        await poll(found, { message: "after the button to the next" }).toBe("2 of 3");
        await userEvent.click(button("Previous match"));
        await poll(found, { message: "after the button to the one before" }).toBe("1 of 3");

        // What comes later is found as well, and the place stays.
        await write("ready again\r\n");
        await poll(found, { message: "after another line" }).toBe("1 of 4");
        await userEvent.fill(field as HTMLInputElement, "nowhere");
        await poll(found, { message: "without a match" }).toBe("Nothing found");
        expect(matches(), "marks without a match").toEqual([]);

        await userEvent.click(field as HTMLInputElement);
        await userEvent.keyboard("{Escape}");
        expect(findParts(terminal, "find"), "the field after Escape").toEqual([]);
        expect(document.activeElement, "the focus after Escape").toBe(input());
        expect(typed.values, "what the program hears of it").toEqual([]);
        expect(sizes.count, "sizes that are told because of it").toBe(told);
      },
    },
    "finding broken lines": {
      requires: "finds words that a narrow screen has broken in two, and marks both pieces",
      async run(target) {
        const size = { columns: 20, rows: 5 };
        const { write } = await start(target, { fixedSize: size });
        await write("0123456789 abcdefghijklmnop");
        await written("abcdefghi\njklmnop");
        await find("hijkl");
        await poll(found, { message: "what is said of the words" }).toBe("1 of 1");
        await poll(() => marked().length, { message: "the pieces that are marked" }).toBe(2);
        const [first, second] = marked().map((mark) => mark.getBoundingClientRect());
        expect(first?.bottom, "the end of the first piece").toBeCloseTo(second?.top ?? 0, 0);
        expect((first?.width ?? 0) / (second?.width ?? 1), "2 letters beside 3").toBeCloseTo(
          2 / 3,
          1,
        );
      },
    },
    links: {
      requires:
        "shows where a link of a program and an address in plain text lead, and opens them apart from the page",
      async run(target) {
        const { write } = await start(target);
        await write(link);
        const open = vi.spyOn(window, "open").mockReturnValue(null);
        try {
          await userEvent.hover(screen(), { position: { x: 40, y: 22 } });
          await poll(() => screen().querySelector("[title]")?.getAttribute("title"), {
            message: "the address under the pointer",
          }).toBe("https://example.com/docs");
          await userEvent.click(screen(), { position: { x: 40, y: 22 } });
          expect(open.mock.calls, "what is opened").toEqual([
            ["https://example.com/docs", "_blank", "noopener,noreferrer"],
          ]);

          // The full stop and the last bracket belong to the sentence.
          const { write } = await start(target);
          await write("(See https://example.com/a_(b).)\r\n");
          await userEvent.hover(screen(), { position: { x: 120, y: 22 } });
          await poll(() => screen().querySelector("[title]")?.getAttribute("title"), {
            message: "the address in plain text",
          }).toBe("https://example.com/a_(b)");
          await userEvent.click(screen(), { position: { x: 120, y: 22 } });
          expect(open.mock.calls[1]?.[0], "what is opened then").toBe("https://example.com/a_(b)");
        } finally {
          open.mockRestore();
        }
      },
    },
    handle: {
      requires:
        "lets a project give it the focus and paste into it, also before it has started, and never while nobody can type",
      async run(target) {
        const typed = recorder<string>();
        const ref = { current: null as TerminalElement | null };
        const props = { ...base, onInput: typed.call, ref };
        const { update } = await mount(target, "Terminal", props);
        ref.current?.focus();
        await started();
        await poll(() => document.activeElement === input(), {
          message: "the focus that was asked for before the start",
        }).toBe(true);
        ref.current?.paste("ls -l\n");
        expect(typed.values.join(""), "what is pasted").toBe("ls -l\r");
        await update({ ...props, readOnly: true });
        ref.current?.paste("rm");
        expect(typed.values.join(""), "what is pasted while nobody can type").toBe("ls -l\r");

        await mount(target, "Terminal", { label, recording, ref });
        await started();
        ref.current?.play();
        await poll(() => button("Pause").isConnected, {
          message: "the button while it plays",
        }).toBe(true);
        ref.current?.pause();
        await poll(() => button("Play").isConnected, { message: "the button when it stands" }).toBe(
          true,
        );
      },
    },
    person: {
      requires:
        "has the text size, the font and the colours that a person has chosen for terminals, and copies what is selected for one who wants that",
      async run(target) {
        const sizes = recorder<TerminalSize>();
        const typed = recorder<string>();
        const given = { ...base, onResize: sizes.call, onInput: typed.call };
        const { update } = await mount(target, "Terminal", given);
        await started();
        await settled();
        const root = getPart(terminal, "root");
        const look = () => {
          const { fontFamily, fontSize } = getComputedStyle(screen());
          const { palette, font } = root.dataset;
          return { palette, font, fontFamily, fontSize };
        };
        const usual = look();
        const usualSize = sizes.values.at(-1) as TerminalSize;
        const { palette, font } = usual;
        expect({ palette, font }, "what a person has not chosen").toEqual({});

        await update(given, {
          textSize: 20,
          font: "system",
          palette: "contrast",
          copyOnSelect: true,
        });
        await poll(look, { message: "the look for this person" }).toMatchObject({
          palette: "contrast",
          font: "system",
          fontSize: "20px",
        });
        await poll(() => sizes.values.at(-1)?.columns, {
          message: "columns with larger letters",
        }).toBeLessThan(usualSize.columns * 0.8);

        await withClipboard(async (copied) => {
          await written("up 41 days");
          await userEvent.dblClick(screen(), { position: { x: 40, y: 22 } });
          await poll(() => copied.join(""), { message: "what is copied by selecting it" }).toMatch(
            /^[\w-]+$/,
          );
          typed.values.length = 0;
          await userEvent.click(screen(), { button: "right" });
          await poll(() => typed.values.join(""), { message: "what the right button pastes" }).toBe(
            "uptime",
          );
        }, "uptime");
        await update(given, {});
        await poll(look, { message: "the look when it is left to the style" }).toEqual(usual);
      },
    },
    "given size": {
      requires:
        "has the size that it is given, also a later one in its turn, with letters that fit, and tells nobody another",
      async run(target) {
        const size = { columns: 100, rows: 12 };
        let ask = (): TerminalSize => ({ columns: 0, rows: 0 });
        let write: Write | undefined;
        const props = {
          ...base,
          fixedSize: size,
          output: (given: Write, now: () => TerminalSize) => {
            write = given;
            ask = now;
          },
        };
        await mount(target, "Terminal", props);
        await poll(() => write, { message: "something to write with", turns: 200 }).toBeDefined();
        await settled();
        expect(getPart(terminal, "screen"), "what fits").toHaveAttribute("data-fit", "letters");
        expect(ask(), "the size").toEqual(size);
        const width = () => drawing()?.getBoundingClientRect().width ?? 0;
        expect(width(), "width of the lines").toBeLessThanOrEqual(screen().clientWidth);
        write?.("a".repeat(100));
        write?.({ columns: 50, rows: 10 });
        await write?.(`\r\n${"b".repeat(50)}`);
        expect(ask(), "the next size").toEqual({ columns: 50, rows: 10 });
        await written(/a+\n(a+\n)?b{50}$/, "lines of the two sizes");
      },
    },
    recording: {
      requires:
        "plays a recording, stops, goes to any place with the mouse and the keyboard, and faster",
      async run(target) {
        const { update } = await mount(target, "Terminal", { label, recording });
        await started();
        await written(/^\$$/, "the start");
        await userEvent.click(button("Play"));
        await written(/^\$ ls$/, "what comes after a second");
        await userEvent.click(button("Pause"));
        const stopped = seek().value;
        await pause();
        await pause();
        expect(seek().value, "the place after Pause").toBe(stopped);
        const speed = page.getByRole("combobox", { name: "Speed" });
        await expect.element(speed).toHaveTextContent("1×");
        await pick("Speed", "8×");
        await expect.element(speed).toHaveTextContent("8×");
        const before8 = seconds();
        const start = performance.now();
        const rate = () => (seconds() - before8) / ((performance.now() - start) / 1000);
        await userEvent.click(button("Play"));
        await poll(seconds, {
          message: "the place after a while, 8 times as fast",
          turns: 100,
        }).toBeGreaterThan(before8 + 8);
        // Far below 8, because a busy page gets its turns late.
        expect(rate(), "seconds of the recording in one of the clock").toBeGreaterThan(2);
        await userEvent.click(button("Pause"));
        await pick("Speed", "1×");

        await focusByKeyboard(seek());
        await userEvent.keyboard("{End}");
        await written(/^\$ ls\napi db\n\$$/, "the end");
        expect(time()).toBe("1:10 of 1:10");
        await userEvent.keyboard("{ArrowLeft}");
        await written(/^\$ ls$/, "what was there five seconds before the end");
        expect(time()).toBe("1:05 of 1:10");
        await userEvent.keyboard("{Home}");
        await written(/^\$$/, "the start again");

        await focusByKeyboard(input());
        await userEvent.keyboard("{ArrowRight}");
        await written(/^\$ ls$/, "after an arrow key in the terminal");
        await userEvent.keyboard(" ");
        expect(button("Pause"), "after the space key").toBeVisible();
        await userEvent.keyboard(" ");
        expect(button("Play"), "after another").toBeVisible();

        // The same recording, written anew by a render of the project.
        const before = time();
        await update({ label, recording: { ...recording, events: [...recording.events] } });
        await pause();
        expect(time(), "the place after another render").toBe(before);

        await userEvent.click(seek(), { position: { x: seek().clientWidth - 2, y: 12 } });
        await written(/^\$ ls\napi db\n\$$/, "the end, with the mouse");
        await userEvent.click(button("Play"));
        await written(/^\$( ls)?$/, "the start, after the end");
        await userEvent.click(button("Pause"));
      },
    },
    file: {
      requires:
        "plays the text of an asciicast file of version 2 or 3, with its sizes, its marks and its limit for idle time, and says when it is something else",
      async run(target) {
        for (const version of [2, 3] as const) {
          // The recording was cut off while a line was written.
          const text = `${fileOf(version)}\n[1.2, "o", "cut`;
          await mount(target, "Terminal", { label, recording: text });
          await started();
          expect(time(), `length of version ${version}`).toBe("0:00 of 1:10");
          const width = () => drawing()?.getBoundingClientRect().width ?? 0;
          await settled();
          const before = width();
          await focusByKeyboard(seek());
          await userEvent.keyboard("{End}");
          await written(/^\$ ls\napi db\n\$$/, `the end of version ${version}`);
          await poll(() => width() / before, { message: "60 columns after 40" }).toBeCloseTo(
            1.5,
            1,
          );
          // What took 67 seconds takes two.
          const mark = page.getByRole("combobox", { name: "Go to…" });
          const name = () => (mark.query() as HTMLInputElement | null)?.value;
          await poll(name, { message: "name of a mark without words" }).toBe("0:03");
          await userEvent.keyboard("{ArrowLeft}");
          expect(seconds(), "five seconds of playing before the end").toBeLessThanOrEqual(1);
          expect(findParts(terminal, "moment").length, "marks").toBe(2);
        }
        await mount(target, "Terminal", { label, recording: "<!doctype html>" });
        expect(getPart(terminal, "problem").textContent, "about something else").toContain(
          "This recording cannot be read.",
        );
      },
    },
    position: {
      requires:
        "begins where it is told, says where one is, and stays where a project that keeps the position wants it",
      async run(target) {
        const told = recorder<number>();
        const given = { label, recording, onPositionChange: told.call };
        await mount(target, "Terminal", { ...given, defaultPosition: 5 });
        await started();
        await written(/^\$ ls$/, "what stands there at five seconds");
        expect(time(), "where it begins").toBe("0:05 of 1:10");
        expect(told.values, "what is told before anybody did something").toEqual([]);
        await focusByKeyboard(seek());
        await userEvent.keyboard("{End}");
        expect(told.values.at(-1), "what is told at the end").toBe(70);

        const { update } = await mount(target, "Terminal", { ...given, position: 0 });
        await started();
        await written(/^\$$/, "the start");
        await update({ ...given, position: 70 });
        await written(/^\$ ls\napi db\n\$$/, "after another position");
        told.values.length = 0;
        await update({ ...given, position: 65 });
        await written(/^\$ ls$/, "a place before");
        expect(told.values, "what is told of the wish of the project").toEqual([]);

        // It does not take what it is told, so nothing goes on.
        await userEvent.click(button("Play"));
        await poll(() => told.count, {
          message: "what is told while it plays",
          turns: 80,
        }).toBeGreaterThan(5);
        expect(Math.max(...told.values), "the furthest place").toBeLessThan(67);
        await userEvent.click(button("Pause"));
      },
    },
    moments: {
      requires: "marks the moments on the bar and the one that is being played, and leads to each",
      async run(target) {
        const told = recorder<number>();
        await mount(target, "Terminal", {
          label,
          recording,
          moments,
          idleLimit: 2,
          onPositionChange: told.call,
        });
        await started();
        const marks = () => findParts(terminal, "moment");
        const current = () => marks().findIndex((mark) => mark.hasAttribute("data-current"));
        expect(marks().length, "marks on the bar").toBe(2);
        expect(current(), "the one that is played before the first").toBe(-1);
        const bar = seek().getBoundingClientRect();
        const share = (mark: HTMLElement | undefined) => {
          const { left, width } = mark?.getBoundingClientRect() ?? new DOMRect();
          return (left + width / 2 - bar.left) / bar.width;
        };
        // A minute in which nothing happens takes two seconds.
        expect(share(marks()[0]), "where the first mark is on the bar").toBeCloseTo(1 / 3, 1);

        await pick("Go to…", /psql db/);
        await poll(() => told.values[0], { message: "where one is led" }).toBe(70);
        await written(/api db/, "the lines at that moment");
        expect(current(), "the one that is played then").toBe(1);
        await focusByKeyboard(seek());
        await userEvent.keyboard("{PageUp}");
        expect(seconds(), "after Page Up").toBe(1);
        expect(current(), "the one that is played after Page Up").toBe(0);
        await userEvent.keyboard("{PageDown}");
        expect(seconds(), "after Page Down").toBe(70);
      },
    },
    "wide recording": {
      requires: "makes long lines smaller while they can be read, and lets one move along them",
      async run(target) {
        await mount(target, "Terminal", { label, recording: wide });
        await started();
        await written(/^x{200}$/, "a line of 200 letters");
        await settled();
        const width = () => drawing()?.getBoundingClientRect().width ?? 0;
        expect(width() / wide.columns, "width of a letter in pixels").toBeGreaterThan(5);
        const { scrollWidth, clientWidth } = screen();
        expect(scrollWidth, "width of the lines").toBeGreaterThan(clientWidth);
        await focusByKeyboard(input());
        await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
        await poll(() => screen().scrollLeft, { message: "after Shift and →" }).toBeGreaterThan(0);
      },
    },
  },
});
