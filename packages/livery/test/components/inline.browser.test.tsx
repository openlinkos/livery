import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

noticesFlaws(suites.inline, {
  order: {
    "they stand under each other": {
      component: meddled("Inline", (root) => root.style.setProperty("flex-direction", "column")),
      because: "lines, ltr",
    },
    "it always runs from left to right": {
      component: meddled("Inline", (root) => {
        if (getComputedStyle(root).direction === "rtl") root.style.flexDirection = "row-reverse";
      }),
      because: "the first, rtl",
    },
  },
  wrap: {
    "it never begins a new line": {
      component: meddled("Inline", (root) => root.style.setProperty("flex-wrap", "nowrap")),
      because: "lines",
    },
    "something long sticks out": {
      component: meddled("Inline", (root) => {
        for (const thing of root.children as HTMLCollectionOf<HTMLElement>) {
          thing.style.flexShrink = "0";
        }
      }),
      because: "room at the end",
    },
    "the lines touch": {
      component: meddled("Inline", (root) => root.style.setProperty("row-gap", "0")),
      because: "distance between lines",
    },
  },
  gap: {
    "all distances are alike": {
      component: withProps("Inline", () => ({ gap: "normal" })),
      because: "none",
    },
    "tight is more than close": {
      component: withProps("Inline", ({ gap }) => ({ gap: gap === "tight" ? "wide" : gap })),
      because: "close, after tight",
    },
  },
  align: {
    "they always stand in the middle": {
      component: withProps("Inline", () => ({ align: "center" })),
      because: "start",
    },
    "baseline is the same as the end": {
      component: withProps("Inline", ({ align }) => ({
        align: align === "baseline" ? "end" : align,
      })),
      because: "baseline, below it",
    },
  },
  distribute: {
    "the room is always at the end": {
      component: withProps("Inline", () => ({ distribute: "start" })),
      because: "end, before it",
    },
    "between is the same as the end": {
      component: withProps("Inline", ({ distribute }) => ({
        distribute: distribute === "between" ? "end" : distribute,
      })),
      because: "between, before it",
    },
  },
  nothing: {
    "an empty one still counts": {
      component: meddled("Inline", (root) => root.style.setProperty("display", "flex")),
      because: "distance around an empty one",
    },
  },
});
