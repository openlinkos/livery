import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { diffLines } from "diff";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

const all = (root: HTMLElement, name: string) => [
  ...root.querySelectorAll<HTMLElement>(`[data-livery="diff.${name}"]`),
];

noticesFlaws(suites.diff, {
  semantics: {
    "the colour alone tells what was added": {
      component: meddled("Diff", (root) => {
        for (const hidden of root.querySelectorAll("[data-livery-hidden]")) hidden.remove();
      }),
      because: "a line that was added",
    },
    "it has no name": {
      component: withProps("Diff", () => ({ title: undefined })),
      because: "compose.yml",
    },
  },
  changes: {
    "it goes the wrong way round": {
      component: withProps("Diff", ({ before, after }) => ({ before: after, after: before })),
      because: "removed",
    },
    "it counts lines from 0": {
      component: meddled("Diff", (root) => {
        for (const number of all(root, "number")) {
          if (number.textContent) number.textContent = String(Number(number.textContent) - 1);
        }
      }),
      because: "places of what was removed",
    },
  },
  words: {
    "it marks nothing": {
      component: meddled("Diff", (root) => {
        for (const change of all(root, "change")) change.removeAttribute("data-livery");
      }),
      because: "marked",
    },
    "it marks what has nothing in common": {
      component: withProps("Diff", ({ before, after }) => ({
        after: String(after).replace("Everything is different here", "retention: 60"),
        before,
      })),
      because: "marked in lines with little in common",
    },
  },
  folding: {
    "it shows every line": {
      component: withProps("Diff", ({ before, after }) => ({
        // With changes everywhere nothing is far from one.
        before: String(before)
          .replace("setting-10", "setting-x")
          .replace("setting-30", "setting-y"),
        after,
      })),
      because: "unchanged lines around the changes",
    },
    "the button does not say that it is open": {
      component: meddled("Diff", (root) => {
        for (const button of root.querySelectorAll("button")) {
          button.removeAttribute("aria-expanded");
        }
      }),
      because: "at first",
    },
  },
  "nothing changed": {
    "it is silent": {
      component: meddled("Diff", (root) => {
        const [summary] = all(root, "summary");
        if (summary?.textContent === "No difference") summary.replaceChildren();
      }),
      because: "with the same text",
    },
    "the way lines end counts": {
      component: withProps("Diff", ({ before, after }) => ({
        before: String(before).replaceAll("\r", " "),
        after,
      })),
      because: "with other line ends",
    },
    "empty lines have no height": {
      component: meddled("Diff", (root) => {
        for (const line of all(root, "insertion")) line.style.blockSize = "0";
      }),
      because: "the height of a line",
    },
  },
  patch: {
    "it counts from the first line of the patch": {
      component: withProps("Diff", ({ patch }) => ({
        patch: String(patch).replace("@@ -3,4 +3,5 @@", "@@ -1,4 +1,5 @@"),
      })),
      because: "places of what was removed",
    },
    "it does not show where lines are left out": {
      component: meddled("Diff", (root) => {
        for (const gap of all(root, "gap")) gap.removeAttribute("data-livery");
      }),
      because: "what is left out",
    },
    "it does not know lines that end as on Windows": {
      component: withProps("Diff", ({ patch }) => ({
        patch: String(patch).replaceAll("\r", " "),
      })),
      because: "lines that end as on Windows",
    },
  },
  "whole file": {
    "it is silent about a new file": {
      component: meddled("Diff", (root) => all(root, "file")[0]?.remove()),
      because: "file",
    },
    "it says that an empty new file is no difference": {
      component: meddled("Diff", (root) => {
        const [summary] = all(root, "summary");
        if (summary?.textContent === "New file") summary.append(" No difference");
      }),
      because: "a new file with nothing in it",
    },
    "it says nothing of the missing line break": {
      component: withProps("Diff", ({ patch }) => ({
        patch: String(patch).replaceAll("\n\\ No newline at end of file", ""),
      })),
      because: "how the text ends",
    },
  },
  "unreadable patch": {
    "it takes it for a patch without a change": {
      component: withProps("Diff", ({ patch }) => ({
        patch: String(patch).replace("Something went wrong.\n\nTry again later.", ""),
      })),
      because: "what is said about no patch",
    },
    "it shows nothing of it": {
      component: meddled("Diff", (root) => {
        if (all(root, "problem").length > 0) all(root, "line")[0]?.remove();
      }),
      because: "what is shown of no patch",
    },
  },
  "long texts": {
    "it shows every line": {
      component: withProps("Diff", ({ before, after }) => ({
        before: String(before).split("\n").slice(14_990).join("\n"),
        after: String(after).split("\n").slice(14_999).join("\n"),
      })),
      because: "unchanged lines in the page",
    },
    "it looks for common lines where there are none": {
      component: withProps("Diff", ({ before, after }) => {
        // As the library does it by itself: with each line that differs, every step takes longer.
        diffLines(String(before), String(after), { maxEditLength: 3000 });
        return { before, after };
      }),
      // It is measured against two things, and which of them shows it first depends on the machine.
      because: "times the work of",
    },
  },
  scrolling: {
    "it is always a stop": {
      component: meddled("Diff", (root) => all(root, "scroll")[0]?.setAttribute("tabindex", "0")),
      because: "a stop where nothing scrolls",
    },
    "it grows without end": {
      component: meddled("Diff", (root) => {
        all(root, "scroll")[0]?.style.setProperty("max-block-size", "none");
      }),
      because: "a stop where it scrolls",
    },
  },
});
