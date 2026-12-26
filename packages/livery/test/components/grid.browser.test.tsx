import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

noticesFlaws(suites.grid, {
  columns: {
    "there are always three": {
      component: withProps("Grid", () => ({ columns: "3" })),
      because: "beside each other at 1200 pixels",
    },
    "one column is wider": {
      component: meddled("Grid", (root, { columns }) => {
        const others = `repeat(${Number(columns) - 1}, 1fr)`;
        root.style.gridTemplateColumns = `2fr ${others}`;
      }),
      because: "difference",
    },
  },
  room: {
    "the number never changes": {
      component: meddled("Grid", (root, { columns }) => {
        root.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
      }),
      because: "beside each other at 60 pixels",
    },
    "a column is wider than the room": {
      component: meddled("Grid", (root) => {
        root.style.gridTemplateColumns = "repeat(auto-fill, minmax(410px, 1fr))";
      }),
      because: "room at the end",
    },
  },
  order: {
    "the last line fills the width": {
      component: meddled("Grid", (root) => {
        const last = root.lastElementChild as HTMLElement | null;
        last?.style.setProperty("grid-column", "1 / -1");
      }),
      because: "the width of the fourth",
    },
    "it always begins on the left": {
      component: meddled("Grid", (root) => root.style.setProperty("direction", "ltr")),
      because: "rtl",
    },
  },
  gap: {
    "close is more than normal": {
      component: withProps("Grid", ({ gap }) => ({ gap: gap === "close" ? "wide" : gap })),
      because: "normal, after close",
    },
    "the lines touch": {
      component: meddled("Grid", (root) => root.style.setProperty("row-gap", "0")),
      because: "tight",
    },
  },
  nothing: {
    "an empty one still counts": {
      component: meddled("Grid", (root) => root.style.setProperty("display", "grid")),
      because: "distance around an empty one",
    },
  },
});
