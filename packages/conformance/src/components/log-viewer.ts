import { emptyState, type LogLine, logViewer } from "@openlinkos/livery-spec";
import { type CSSProperties, createElement, type ReactElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled } from "../mount.ts";
import { withClipboard } from "../shared/clipboard.ts";
import { endsOfWords, enterWord } from "../shared/input-method.ts";
import { defineSuite, recorder } from "../suite.ts";
import { poll } from "../wait.ts";

const minute = (index: number) => new Date(Date.UTC(2026, 4, 4, 2, 0, index)).toISOString();
const statuses = ["neutral", "info", "success", "warning", "danger"] as const;

const few: readonly LogLine[] = statuses.map((status, index) => ({
  id: `few-${index}`,
  text: `request ${index} answered`,
  at: minute(index),
  source: "api",
  status,
}));
const many = (from: number, to: number): readonly LogLine[] =>
  Array.from({ length: to - from }, (_, index) => ({
    id: `line-${from + index}`,
    text: `line ${from + index}${(from + index) % 100 === 0 ? " Timeout" : ""}`,
  }));

const base = { label: "Log of api", lines: few };

const box = () => getPart(logViewer, "scroll");
const field = () => {
  const input = getPart(logViewer, "find").querySelector("input");
  if (!input) throw new Error("no field to find something");
  return input;
};
const fromEnd = () => box().scrollHeight - box().scrollTop - box().clientHeight;
const button = (name: string) => {
  const found = [...getPart(logViewer, "root").querySelectorAll("button")].find(
    (element) => element.getAttribute("aria-label") === name || element.textContent === name,
  );
  if (!found) throw new Error(`no button “${name}”`);
  return found;
};
/** The words of the line at the upper edge of the view, and how far above the edge it starts. */
const topLine = () => {
  const edge = box().getBoundingClientRect().top;
  const line = findParts(logViewer, "line").find(
    (element) => element.getBoundingClientRect().bottom > edge + 1,
  );
  return { text: line?.textContent, offset: (line?.getBoundingClientRect().top ?? 0) - edge };
};
const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 150));
const scrollTo = async (top: number) => {
  box().scrollTop = top;
  await pause();
};
const find = async (words: string) => {
  await userEvent.click(field());
  await userEvent.keyboard(words);
  await settled();
};
const found = () => getPart(logViewer, "found").querySelector('[role="status"]')?.textContent;
const highlighted = () => {
  const line = findParts(logViewer, "line").find((element) =>
    element.hasAttribute("data-highlighted"),
  );
  return line && getPartIn(line);
};
const getPartIn = (line: HTMLElement) =>
  findParts(logViewer, "text").find((text) => line.contains(text))?.textContent;

const findRequest = () => find("request");

export const logViewerSuite = defineSuite(logViewer, {
  base,
  apart: { startAt: { props: { lines: many(0, 200) } } },
  reach: {
    found: { props: {}, act: findRequest },
    match: { props: {}, act: findRequest },
    highlighted: { props: {}, act: findRequest },
    mark: { props: {} },
    time: { props: {} },
    source: { props: {} },
    // More than fit, and few enough that all of them are drawn.
    jump: { props: { lines: many(0, 34) }, act: pause },
  },
  checks: {
    semantics: {
      requires: "is a log with a name that can have the focus, and does not read out every line",
      async run(target) {
        await mount(target, "LogViewer", base);
        expect(box()).toHaveRole("log");
        expect(box()).toHaveAccessibleName("Log of api");
        expect(box().getAttribute("aria-live"), "how it is read out").toBe("off");
        await userEvent.click(button("Copy all lines"));
        await userEvent.tab();
        expect(document.activeElement, "after Tab").toBe(box());
      },
    },
    lines: {
      requires: "says how bad a line is in words, when it was written, and leaves codes out",
      async run(target) {
        const text = "\u001B[31;1mrefused\u001B[0m \u001B]0;title\u0007by db\n  at 10%\r  at 90%";
        const lines = [{ ...few[4], text, id: "codes" } as LogLine];
        await mount(target, "LogViewer", { ...base, lines });
        const [line] = findParts(logViewer, "line");
        expect(getPart(logViewer, "text").textContent, "the words").toBe("refused by db\n  at 90%");
        expect(line?.textContent, "how bad it is").toContain("Error");
        const time = getPart(logViewer, "time");
        expect(time.getAttribute("datetime"), "the time for machines").toBe(minute(4));
        expect(time.textContent, "the time for people").toMatch(/^\d\d:\d\d:04\.000$/);
      },
    },
    "thousands of lines": {
      requires:
        "draws the lines in view and not the others, and scrolls through all of them in itself",
      async run(target) {
        const last = { id: "last", text: "line 49999", status: "danger" } as const;
        await mount(target, "LogViewer", { ...base, lines: [...many(0, 49_999), last] });
        await pause();
        expect(findParts(logViewer, "line").length, "lines in the page").toBeLessThan(150);
        expect(topLine().text, "at the start").toBe("line 0 Timeout");
        box().focus();
        await userEvent.keyboard("{End}");
        await poll(() => findParts(logViewer, "line").at(-1)?.textContent, {
          message: "after End",
        }).toContain("line 49999");
        // The words that are only spoken lie somewhere as well.
        const { scrollHeight } = document.documentElement;
        expect(scrollHeight, "height of the page").toBeLessThanOrEqual(window.innerHeight + 1);
      },
    },
    start: {
      requires: "opens at the first line, or at the last one when `startAt` says so",
      async run(target) {
        await mount(target, "LogViewer", { ...base, lines: many(0, 500) });
        await pause();
        expect(box().scrollTop, "from the start").toBe(0);
        await mount(target, "LogViewer", { ...base, startAt: "last", lines: many(0, 500) });
        await poll(fromEnd, { message: "from the end" }).toBeLessThan(2);
      },
    },
    following: {
      requires: "starts at the end of a live log and follows it, until a person scrolls away",
      async run(target) {
        const props = { ...base, live: true, lines: many(0, 500) };
        const { update } = await mount(target, "LogViewer", props);
        await poll(fromEnd, { message: "from the end at the start" }).toBeLessThan(2);
        await update({ ...props, lines: many(0, 510) });
        await poll(fromEnd, { message: "from the end with new lines" }).toBeLessThan(2);
        const last = () => findParts(logViewer, "line").at(-1)?.textContent;
        await poll(last, { message: "the last line" }).toBe("line 509");
        expect(findParts(logViewer, "jump"), "a button to the end at the end").toHaveLength(0);

        const { width } = box().getBoundingClientRect();
        await scrollTo(3000);
        const before = topLine();
        await update({ ...props, lines: many(0, 540) });
        await pause();
        expect(topLine(), "what is in view").toEqual(before);
        expect(getPart(logViewer, "jump").textContent, "the button").toBe("New lines: 30");
        expect(box().getBoundingClientRect().width, "the width beside the button").toBe(width);
        await userEvent.click(button("New lines: 30"));
        await poll(fromEnd, { message: "from the end after the button" }).toBeLessThan(2);
        expect(document.activeElement, "the focus after the button").toBe(box());
        await update({ ...props, lines: many(0, 545) });
        await poll(last, { message: "the last line, following again" }).toBe("line 544");
      },
    },
    length: {
      requires:
        "knows how long the log is before the lines are drawn, however high a style makes them",
      async run(target) {
        for (const height of ["1lh", "44px"]) {
          const around = (tested: ReactElement) =>
            createElement(
              "div",
              {
                style: {
                  "--lv-text-code-line-height": height === "1lh" ? undefined : height,
                } as CSSProperties,
              },
              tested,
            );
          await mount(target, "LogViewer", { ...base, lines: many(0, 2000) }, { around });
          await pause();
          await scrollTo(1);
          const drawn = findParts(logViewer, "line");
          const [first, last] = [drawn[0], drawn.at(-1)].map((line) =>
            line?.getBoundingClientRect(),
          );
          const each = ((last?.bottom ?? 0) - (first?.top ?? 0)) / drawn.length;
          expect(
            box().scrollHeight / each / 2000,
            `its length, for lines of ${Math.round(each)} pixels`,
          ).toBeCloseTo(1, 1);
        }
      },
    },
    "earlier lines": {
      requires:
        "asks for earlier lines once when the first comes into view, and keeps the place when lines are added or dropped at the start",
      async run(target) {
        const calls = recorder<void>();
        const props = { ...base, live: true, onLoadMore: calls.call };
        const { update } = await mount(target, "LogViewer", { ...props, lines: many(500, 1000) });
        await pause();
        expect(calls.count, "times it asked at the end").toBe(0);
        await scrollTo(60);
        await scrollTo(40);
        expect(calls.count, "times it asked at the start").toBe(1);
        const before = topLine();
        await update({ ...props, lines: many(300, 1000) });
        await pause();
        const after = topLine();
        expect(after.text, "what is in view with earlier lines").toBe(before.text);
        expect(Math.abs(after.offset - before.offset), "how far it moved").toBeLessThan(1.5);
        await update({ ...props, lines: many(400, 1000) });
        await pause();
        expect(topLine().text, "what is in view with fewer lines").toBe(before.text);
      },
    },
    finding: {
      requires:
        "finds words in lines that are not drawn, marks them, and goes from one line to the next",
      async run(target) {
        await mount(target, "LogViewer", { ...base, live: true, lines: many(0, 1000) });
        await pause();
        await userEvent.click(box());
        await userEvent.keyboard("{Control>}f{/Control}");
        expect(document.activeElement, "after Ctrl and F").toBe(field());
        await userEvent.keyboard("timeout");
        await poll(found, { message: "what it says" }).toBe("10 of 10 lines");
        await poll(highlighted, { message: "the newest" }).toBe("line 900 Timeout");
        expect(getPart(logViewer, "match").textContent, "what is marked").toBe("Timeout");
        await userEvent.keyboard("{Shift>}{Enter}{/Shift}");
        await poll(highlighted, { message: "before it" }).toBe("line 800 Timeout");
        expect(found(), "which it is").toBe("9 of 10 lines");
        await userEvent.click(button("Next match"));
        await userEvent.click(button("Next match"));
        await poll(highlighted, { message: "after the last" }).toBe("line 0 Timeout");
        await userEvent.click(field());
        await userEvent.keyboard("s");
        await poll(found, { message: "with other words" }).toBe("Nothing found");
        await userEvent.keyboard("{Escape}");
        expect(field().value, "after Escape").toBe("");
        expect(findParts(logViewer, "match"), "marks after Escape").toHaveLength(0);
      },
    },
    composing: {
      requires: "stays at the line it found on the Enter that ends a Chinese or Japanese word",
      async run(target) {
        const lines = ["启动", "完成", "启动"].map((text, index) => ({ id: `${index}`, text }));
        for (const first of endsOfWords) {
          await mount(target, "LogViewer", { ...base, lines });
          await pause();
          await enterWord(field(), "启动", first);
          await poll(found, { message: "what it says" }).toMatch(/2 lines$/);
          await pause();
          expect(found(), `which it is after Enter, ${first}`).toBe("2 of 2 lines");
        }
      },
    },
    "words with signs": {
      requires: "takes what is typed as it is, not as a pattern",
      async run(target) {
        const lines = [
          { id: "1", text: "GET /v2 (a+b) 200" },
          { id: "2", text: "GET /v2 aab 200" },
        ];
        await mount(target, "LogViewer", { ...base, lines });
        await find("(a+b)");
        await poll(found, { message: "lines" }).toBe("1 of 1 lines");
      },
    },
    copying: {
      requires: "copies all lines with their time and source, also those that are not drawn",
      async run(target) {
        await withClipboard(async (written) => {
          const lines = [...few, ...many(0, 1000)];
          await mount(target, "LogViewer", { ...base, lines });
          await userEvent.click(button("Copy all lines"));
          await poll(() => written.length, { message: "texts" }).toBe(1);
          const copied = written[0]?.split("\n");
          expect(copied?.length, "lines").toBe(1005);
          expect(copied?.[1], "a line").toBe(`${minute(1)} api request 1 answered`);
        });
      },
    },
    condition: {
      requires: "says that it loads, why it failed and that there is nothing, and keeps the lines",
      async run(target) {
        const retries = recorder<void>();
        const none = { ...base, lines: [] };
        const { update } = await mount(target, "LogViewer", { ...none, busy: true });
        const status = getPart(logViewer, "root").querySelector('[role="status"]');
        expect(status?.textContent, "while loading").toBe("Loading");
        await update({ ...none, empty: "The job has not started." });
        expect(getPart(emptyState, "root").textContent, "with nothing").toContain(
          "The job has not started.",
        );
        await update({ ...base, error: "The connection was lost.", onRetry: retries.call });
        const problem = getPart(logViewer, "problem");
        expect(problem.textContent, "the problem").toContain("The connection was lost.");
        expect(findParts(logViewer, "line"), "lines beside a problem").toHaveLength(few.length);
        await userEvent.click(button("Try again"));
        expect(retries.count, "after pressing the button").toBe(1);
      },
    },
  },
});
