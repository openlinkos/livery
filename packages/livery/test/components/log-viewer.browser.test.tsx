import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, spoiled, withProps } from "../flaws.tsx";
import { composingFlaws } from "../shared/input-method.tsx";

type Line = { readonly id: string; readonly text: string };
const linesOf = (props: Readonly<Record<string, unknown>>) => props.lines as readonly Line[];

const part = (root: HTMLElement, name: string) =>
  root.querySelector<HTMLElement>(`[data-livery="log-viewer.${name}"]`);

noticesFlaws(suites.logViewer, {
  semantics: {
    "it reads out every line": {
      component: meddled("LogViewer", (root) => part(root, "scroll")?.removeAttribute("aria-live")),
      because: "how it is read out",
    },
    "nobody without a pointer can scroll": {
      component: meddled("LogViewer", (root) => {
        part(root, "scroll")?.setAttribute("tabindex", "-1");
      }),
      because: "after Tab",
    },
    "it is a mere box": {
      component: meddled("LogViewer", (root) => part(root, "scroll")?.removeAttribute("role")),
      because: "log",
    },
  },
  lines: {
    "it shows the status with a colour only": {
      component: spoiled("LogViewer", (root) =>
        part(root, "mark")?.lastElementChild?.replaceChildren(),
      ),
      because: "how bad it is",
    },
    "it shows less than it was given": {
      component: withProps("LogViewer", (props) => ({
        lines: linesOf(props).map((line) => ({ ...line, text: line.text.split("\n")[0] })),
      })),
      because: "the words",
    },
    "it leaves out the parts of a second": {
      component: spoiled("LogViewer", (root) => {
        const time = part(root, "time");
        if (time && time.textContent !== "02:00") time.textContent = "02:00";
      }),
      because: "the time for people",
    },
  },
  "thousands of lines": {
    "spoken words lie where the lines would be": {
      component: spoiled("LogViewer", (root) =>
        root
          .querySelector<HTMLElement>('[data-livery="log-viewer.scroll"]')
          ?.style.setProperty("position", "static"),
      ),
      because: "height of the page",
    },
    "it shows only the first ones": {
      component: withProps("LogViewer", (props) => ({ lines: linesOf(props).slice(0, 1000) })),
      because: "after End",
    },
    "it starts at the end": {
      component: withProps("LogViewer", () => ({ live: true })),
      because: "at the start",
    },
  },
  start: {
    "it always opens at the end": {
      component: withProps("LogViewer", () => ({ startAt: "last" })),
      because: "from the start",
    },
    "it never opens at the end": {
      component: withProps("LogViewer", () => ({ startAt: "first" })),
      because: "from the end",
    },
  },
  following: {
    "it starts at the first line": {
      component: withProps("LogViewer", () => ({ live: false })),
      because: "from the end at the start",
    },
    "it follows, whatever a person reads": {
      component: meddled("LogViewer", (root, props) => {
        const box = part(root, "scroll");
        if (linesOf(props).length === 540) box?.scrollTo(0, box.scrollHeight);
      }),
      because: "what is in view",
    },
    "the focus is lost with the button": {
      component: meddled("LogViewer", (root) => {
        const box = part(root, "scroll");
        box?.addEventListener("focus", () => box.blur());
      }),
      because: "the focus after the button",
    },
  },
  length: {
    "it takes every line for 22 pixels": {
      component: spoiled("LogViewer", (root) => {
        const sizer = root.querySelector<HTMLElement>("[data-livery='log-viewer.scroll'] > div");
        if (sizer) sizer.style.cssText = `height: ${2000 * 22}px; overflow: hidden`;
      }),
      because: "its length, for lines of 46 pixels",
    },
  },
  "earlier lines": {
    "it never asks": {
      component: withProps("LogViewer", () => ({ onLoadMore: undefined })),
      because: "times it asked at the start",
    },
    "it asks at once": {
      component: withProps("LogViewer", () => ({ live: false })),
      because: "times it asked at the end",
    },
    "it loses the place": {
      component: withProps("LogViewer", (props) => ({
        lines: linesOf(props).map((line, index) => ({ ...line, id: String(index) })),
      })),
      because: "what is in view with earlier lines",
    },
  },
  finding: {
    "it leaves the shortcut to the browser": {
      component: meddled("LogViewer", (root) => {
        root.addEventListener("keydown", (event) => {
          if (event.key === "f") event.stopPropagation();
        });
      }),
      because: "after Ctrl and F",
    },
    "it finds only what is drawn": {
      component: withProps("LogViewer", (props) => ({ lines: linesOf(props).slice(-60) })),
      because: "what it says",
    },
    "Enter does nothing": {
      component: meddled("LogViewer", (root) => {
        root.querySelector("input")?.addEventListener("keydown", (event) => {
          if (event.key === "Enter") event.stopPropagation();
        });
      }),
      because: "before it",
    },
  },
  composing: composingFlaws("LogViewer", () =>
    setTimeout(
      () => document.querySelector<HTMLElement>('[aria-label="Next match"]')?.click(),
      100,
    ),
  ),
  "words with signs": {
    "brackets are lost": {
      component: withProps("LogViewer", (props) => ({
        lines: linesOf(props).map((line) => ({ ...line, text: line.text.replace(/[()]/g, "") })),
      })),
      because: "lines",
    },
  },
  copying: {
    "it copies only what is drawn": {
      component: withProps("LogViewer", (props) => ({ lines: linesOf(props).slice(0, 40) })),
      because: "lines",
    },
    "it copies the words alone": {
      component: withProps("LogViewer", (props) => ({
        lines: linesOf(props).map(({ id, text }) => ({ id, text })),
      })),
      because: "a line",
    },
  },
  condition: {
    "it loads in silence": {
      component: withProps("LogViewer", () => ({ busy: false })),
      because: "while loading",
    },
    "it does not say why there is nothing": {
      component: withProps("LogViewer", () => ({ empty: undefined })),
      because: "with nothing",
    },
    "a problem takes the place of the lines": {
      component: withProps("LogViewer", (props) => ({
        lines: props.error ? [] : linesOf(props),
      })),
      because: "lines beside a problem",
    },
    "the button does nothing": {
      component: withProps("LogViewer", () => ({ onRetry: () => {} })),
      because: "after pressing the button",
    },
  },
});
