import { diff } from "@openlinkos/livery-spec";
import { createElement, type ReactElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { timesTheWork } from "../effort.ts";
import { type AnyProps, findParts, getPart, mount } from "../mount.ts";
import { spoken } from "../shared/spoken.ts";
import { defineSuite } from "../suite.ts";
import { poll } from "../wait.ts";

const lines = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, index) => `setting-${from + index}: on`);

const before = [...lines(0, 20), "image: api:2.3", ...lines(20, 40), "debug: true", ""].join("\n");
const after = [...lines(0, 20), "image: api:2.4", "replicas: 3", ...lines(20, 40), ""].join("\n");
const base = { before, after };

const words = (part: "line" | "insertion" | "deletion" | "change") =>
  findParts(diff, part).map((element) => {
    const text =
      part === "change" ? element : findParts(diff, "text").find((t) => element.contains(t));
    return text?.textContent?.replace(/\n$/, "");
  });
/** The two numbers of each line, as they stand there. */
const numbers = (part: "line" | "insertion" | "deletion") =>
  findParts(diff, part).map((element) =>
    findParts(diff, "number")
      .filter((number) => element.contains(number))
      .map(({ textContent }) => textContent)
      .join("/"),
  );
const folds = () =>
  findParts(diff, "fold").map((fold) => {
    const button = fold.querySelector("button");
    if (!button) throw new Error("a fold without a button");
    return button;
  });
const openFirst = () => userEvent.click(folds()[0] as HTMLElement);

/** Two places of one file, as Git writes it. An editor took the space of the empty line away. */
const patch = `diff --git a/server/limits.ts b/server/limits.ts
index 5d1f3a0..c08b2e7 100644
--- a/server/limits.ts
+++ b/server/limits.ts
@@ -3,4 +3,5 @@
 one
-retention: 30
+retention: 90
+compress: true

 three
@@ -98,3 +99,2 @@ function limitsOf(team: Team) {
 ninety-eight
-ninety-nine
 a hundred
`;
const asPatch = (patch: string) => ({ before: undefined, after: undefined, patch });
const broken = asPatch("this is no patch\nof anything");

const same = { props: { before, after: before } };
const shorter = { props: { before, after: lines(0, 20).join("\n") } };

export const diffSuite = defineSuite(diff, {
  base,
  reach: {
    summary: { props: {} },
    file: { props: asPatch("--- /dev/null\n+++ b/new\n@@ -0,0 +1 @@\n+one\n") },
    problem: { props: broken },
    gap: { props: asPatch(patch) },
    section: { props: asPatch(patch) },
    ending: { props: asPatch("@@ -1 +1 @@\n-one\n+two\n\\ No newline at end of file\n") },
    added: { props: {} },
    removed: { props: {} },
    scroll: { props: {} },
    line: { props: {} },
    insertion: { props: {} },
    deletion: { props: {} },
    number: { props: {} },
    sign: { props: {} },
    text: { props: {} },
    change: { props: {} },
    fold: { props: {} },
    open: { props: {}, act: openFirst },
    overflowing: { props: { before: "", after: lines(0, 200).join("\n") } },
  },
  without: {
    summary: { props: broken },
    added: shorter,
    insertion: shorter,
    removed: same,
    scroll: same,
    number: same,
    sign: same,
    text: same,
  },
  checks: {
    semantics: {
      requires: "is a figure named by its title, and says in words what was added and removed",
      async run(target) {
        const { update } = await mount(target, "Diff", { ...base, title: "compose.yml" });
        expect(getPart(diff, "root")).toHaveRole("figure");
        expect(getPart(diff, "root")).toHaveAccessibleName("compose.yml");
        expect(getPart(diff, "added").textContent, "the summary").toBe("2 added");
        expect(getPart(diff, "removed").textContent, "the summary").toBe("2 removed");
        expect(getPart(diff, "insertion").textContent, "a line that was added").toContain("Added:");
        expect(getPart(diff, "deletion").textContent, "a line that was removed").toContain(
          "Removed:",
        );
        await update(base);
        expect(getPart(diff, "root"), "without a title").toHaveAccessibleName("Changes");
      },
    },
    changes: {
      requires: "shows removed lines before added ones, with their places in the two texts",
      async run(target) {
        await mount(target, "Diff", base);
        expect(words("deletion"), "removed").toEqual(["image: api:2.3", "debug: true"]);
        expect(words("insertion"), "added").toEqual(["image: api:2.4", "replicas: 3"]);
        expect(numbers("deletion"), "places of what was removed").toEqual(["21/", "42/"]);
        expect(numbers("insertion"), "places of what was added").toEqual(["/21", "/22"]);
        expect(numbers("line").at(0), "places of a line in both").toBe("18/18");
        expect(numbers("line").at(-1), "places after a change").toBe("41/42");
        const [removed] = findParts(diff, "deletion");
        const [added] = findParts(diff, "insertion");
        const order = removed?.compareDocumentPosition(added as Node) ?? 0;
        expect(order & Node.DOCUMENT_POSITION_FOLLOWING, "the order").toBeTruthy();
      },
    },
    words: {
      requires: "marks the words that differ in a line that was changed, and none in a new line",
      async run(target) {
        const { update } = await mount(target, "Diff", base);
        expect(words("change"), "marked").toEqual(["3", "4"]);
        await update({ before: "retention: 30\n", after: "Everything is different here\n" });
        expect(words("change"), "marked in lines with little in common").toEqual([]);
      },
    },
    folding: {
      requires: "leaves out lines far from any change, and shows them in their place when asked",
      async run(target) {
        await mount(target, "Diff", base);
        const count = findParts(diff, "line").length;
        expect(count, "unchanged lines around the changes").toBe(9);
        expect(
          folds().map(({ textContent }) => textContent),
          "what is left out",
        ).toEqual(["Unchanged lines: 17", "Unchanged lines: 14"]);
        const [first] = folds();
        expect(first?.getAttribute("aria-expanded"), "at first").toBe("false");
        first?.focus();
        await userEvent.keyboard("{Enter}");
        expect(first?.getAttribute("aria-expanded"), "after Enter").toBe("true");
        expect(document.activeElement, "the focus").toBe(first);
        expect(words("line").slice(0, 2), "what comes").toEqual(["setting-0: on", "setting-1: on"]);
        expect(findParts(diff, "line"), "unchanged lines then").toHaveLength(count + 17);
      },
    },
    "nothing changed": {
      requires: "says so, also when only the way lines end differs",
      async run(target) {
        const { update } = await mount(target, "Diff", { before: "a\nb\n", after: "a\nb\n" });
        expect(getPart(diff, "summary").textContent, "with the same text").toBe("No difference");
        await update({ before: "a\r\nb", after: "a\nb\n" });
        expect(getPart(diff, "summary").textContent, "with other line ends").toBe("No difference");
        await update({ before: "", after: "a\n\nb\n" });
        expect(getPart(diff, "summary").textContent, "with a new text").toBe("3 added");
        for (const line of findParts(diff, "insertion")) {
          expect(line.getBoundingClientRect().height, "the height of a line").toBeGreaterThan(10);
        }
      },
    },
    patch: {
      requires: "shows the lines of a unified diff at their places, and says how many are left out",
      async run(target) {
        const { update } = await mount(target, "Diff", asPatch(patch));
        const told = () => [getPart(diff, "added"), getPart(diff, "removed")].map(spoken);
        expect(told(), "the summary").toEqual(["2 added", "2 removed"]);
        expect(words("deletion"), "removed").toEqual(["retention: 30", "ninety-nine"]);
        expect(words("insertion"), "added").toEqual(["retention: 90", "compress: true"]);
        expect(words("line"), "in both").toEqual(["one", "", "three", "ninety-eight", "a hundred"]);
        expect(numbers("deletion"), "places of what was removed").toEqual(["4/", "99/"]);
        expect(numbers("insertion"), "places of what was added").toEqual(["/4", "/5"]);
        expect(numbers("line"), "places of what is in both").toEqual([
          "3/3",
          "5/6",
          "6/7",
          "98/99",
          "100/100",
        ]);
        expect(words("change"), "marked").toEqual(["30", "90"]);

        expect(findParts(diff, "gap").map(spoken), "what is left out").toEqual([
          "Lines left out: 2",
          "Lines left out: 91 function limitsOf(team: Team) {",
        ]);
        expect(spoken(getPart(diff, "section")), "what the lines belong to").toBe(
          "function limitsOf(team: Team) {",
        );
        const [, gap] = findParts(diff, "gap");
        const [, removed] = findParts(diff, "deletion");
        const order = gap?.compareDocumentPosition(removed as Node) ?? 0;
        expect(order & Node.DOCUMENT_POSITION_FOLLOWING, "the order").toBeTruthy();

        // A server that gives one file at a time leaves out what stands above it.
        const hunks = patch.slice(patch.indexOf("@@"));
        await update(asPatch(hunks.replaceAll("\n", "\r\n")));
        expect(told(), "the summary of hunks alone").toEqual(["2 added", "2 removed"]);
        expect(words("insertion"), "lines that end as on Windows").toEqual([
          "retention: 90",
          "compress: true",
        ]);
        const lines = Array.from({ length: 40 }, (_, index) => ` line ${index}`);
        await update(asPatch(["@@ -1,41 +1,40 @@", "-gone", ...lines].join("\n")));
        expect(folds().map(spoken), "far lines that are in the patch").toEqual([
          "Unchanged lines: 37",
        ]);
      },
    },
    "whole file": {
      requires: "says that a file is new or was removed, that it is no text, and how it ends",
      async run(target) {
        const git = (more: string) => asPatch(`diff --git a/one b/one\n${more}`);
        const added = "new file mode 100644\nindex 0000000..e69de29\n";
        const { update } = await mount(
          target,
          "Diff",
          git(`${added}--- /dev/null\n+++ b/one\n@@ -0,0 +1,2 @@\n+one\n+two\n`),
        );
        const summary = () => spoken(getPart(diff, "summary"));
        expect(spoken(getPart(diff, "file")), "a new file").toBe("New file");
        expect(numbers("insertion"), "places in a new file").toEqual(["/1", "/2"]);
        expect(findParts(diff, "gap"), "left out of a new file").toHaveLength(0);
        expect(findParts(diff, "ending"), "notes on a text with a line break").toHaveLength(0);

        await update(git(added));
        expect(summary(), "a new file with nothing in it").toBe("New file");
        await update(asPatch("--- a/one\n+++ /dev/null\n@@ -1 +0,0 @@\n-one\n"));
        expect(summary(), "a removed file").toBe("Removed file 1 removed");
        await update(git("index 5d1f3a0..c08b2e7 100644\nBinary files a/one and b/one differ\n"));
        expect(summary(), "a picture").toBe("Not a text, so there are no lines to compare");
        for (const nothing of ["", "diff --git a/one b/two\nrename from one\nrename to two\n"]) {
          await update(asPatch(nothing));
          expect(summary(), "without lines").toBe("No difference");
        }

        const none = "\n\\ No newline at end of file\n";
        await update(asPatch(`@@ -1,2 +1,2 @@\n one\n-two${none}+two\n`));
        expect(words("deletion"), "a line that got a line break").toEqual(["two"]);
        expect(words("insertion"), "the line with it").toEqual(["two"]);
        const [note, ...others] = findParts(diff, "ending");
        expect(note && spoken(note), "how the text ends").toBe("No line break at the end");
        expect(others, "other notes").toHaveLength(0);
        const above = note?.previousElementSibling;
        expect(above === findParts(diff, "deletion")[0], "it is said under its line").toBe(true);
      },
    },
    "unreadable patch": {
      requires: "shows a patch that it cannot read as it came, and says so",
      async run(target) {
        const { update } = await mount(target, "Diff", base);
        const wrong = {
          "no patch": "Something went wrong.\n\nTry again later.",
          "no head of a hunk": "--- a/one\n+++ b/one\n-one\n+two",
          "a head that is cut off": "@@ -1,2 +1,2\n one\n-two\n+three",
          "too few lines": "@@ -1,3 +1,3 @@\n one\n-two\n+three",
          "too many lines": "@@ -1 +1 @@\n-two\n+three\n four",
          "a line without a sign": "@@ -1,2 +1,2 @@\none\n-two\n+three",
          "hunks out of order": "@@ -9 +9 @@\n-a\n+b\n@@ -2 +2 @@\n-c\n+d",
          "two files": `${patch}${patch}`,
        };
        for (const [what, text] of Object.entries(wrong)) {
          await update(asPatch(text));
          await poll(() => findParts(diff, "problem").map(spoken).join(), {
            message: `what is said about ${what}`,
          }).toContain("This change could not be read.");
          const shown = words("line").join("\n");
          expect(shown, `what is shown of ${what}`).toBe(text.replace(/\n$/, ""));
          const others = [...findParts(diff, "insertion"), ...findParts(diff, "summary")];
          expect(others, `what is made of ${what}`).toHaveLength(0);
        }
        await update(asPatch(patch));
        await poll(() => findParts(diff, "problem").length, { message: "with a good one" }).toBe(0);
      },
    },
    "long texts": {
      requires: "compares long texts in a moment, whatever they have in common",
      async run(target) {
        const long = lines(0, 30_000);
        const changed = long.with(15_000, "setting-15000: off");
        const { update } = await mount(target, "Diff", {
          before: long.join("\n"),
          after: changed.join("\n"),
        });
        expect(findParts(diff, "line"), "unchanged lines in the page").toHaveLength(6);

        // Nothing is as expensive to compare as texts with nothing in common.
        const others = [lines(0, 2000), lines(5000, 7000)] as const;
        const [before, after] = others.map((text) => text.join("\n"));
        await update({ before, after });
        expect(findParts(diff, "deletion"), "lines that were removed").toHaveLength(2000);
        const showing = (props: AnyProps) => async () => {
          const one = await mount(target, "Diff", { before: "", after: "" });
          return () => one.update(props);
        };
        const comparing = showing({ before, after });
        // As many lines of which all are new: there is nothing to compare, and as much to draw.
        const adding = showing({ before: "", after: others.flat().join("\n") });
        expect(
          await timesTheWork(comparing, adding),
          "times the work of as many lines that are only new",
        ).toBeLessThan(2);

        // The same lines, by somebody who knows already which ones are new. They are made while it is
        // measured, because React needs more time to make an element than to draw it when it is
        // built for development, as here.
        const Plain = () =>
          others.flat().map((text, place) =>
            createElement(
              "div",
              { key: place },
              [place, place, "+", text].map((words, column) =>
                createElement("span", { key: column }, words),
              ),
            ),
          );
        const drawing = async () => {
          let drawn: ReactElement = createElement("div");
          const one = await mount(target, "Diff", base, { around: () => drawn });
          drawn = createElement("div", null, createElement(Plain));
          return () => one.update(base);
        };
        const times = await timesTheWork(comparing, drawing);
        expect(times, "times the work of only drawing these lines").toBeLessThan(6);
      },
    },
    scrolling: {
      requires: "can be scrolled with the keyboard when there are more lines than fit",
      async run(target) {
        const { update } = await mount(target, "Diff", base);
        expect(getPart(diff, "scroll").tabIndex, "a stop where nothing scrolls").toBe(-1);
        await update({ before: "", after: lines(0, 200).join("\n"), title: "new.yml" });
        const box = getPart(diff, "scroll");
        await poll(() => box.tabIndex, { message: "a stop where it scrolls" }).toBe(0);
        expect(box).toHaveAccessibleName("new.yml");
        await userEvent.tab();
        await userEvent.keyboard("{End}");
        await poll(() => box.scrollTop, { message: "after End" }).toBeGreaterThan(0);
      },
    },
  },
});
