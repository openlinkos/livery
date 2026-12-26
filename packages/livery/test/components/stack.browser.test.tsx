import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

noticesFlaws(suites.stack, {
  order: {
    "they stand beside each other": {
      component: meddled("Stack", (root) => root.style.setProperty("flex-direction", "row")),
      because: "300",
    },
    "they are only as wide as they need": {
      component: withProps("Stack", () => ({ align: "start" })),
      because: "300",
    },
  },
  gap: {
    "all distances are alike": {
      component: withProps("Stack", () => ({ gap: "normal" })),
      because: "none",
    },
    "tight is more than close": {
      component: withProps("Stack", ({ gap }) => ({ gap: gap === "tight" ? "wide" : gap })),
      because: "close, after tight",
    },
  },
  align: {
    "start is always on the left": {
      component: meddled("Stack", (root, { align }) => {
        const [thing] = root.children as HTMLCollectionOf<HTMLElement>;
        if (align === "start" && thing) thing.style.marginInlineEnd = "auto";
        if (align === "start" && thing) root.style.direction = "ltr";
      }),
      because: "start, rtl",
    },
    "they always stand in the middle": {
      component: withProps("Stack", () => ({ align: "center" })),
      because: "start, ltr",
    },
  },
  nothing: {
    "an empty one still counts": {
      component: meddled("Stack", (root) => root.style.setProperty("display", "flex")),
      because: "distance around an empty one",
    },
  },
});
