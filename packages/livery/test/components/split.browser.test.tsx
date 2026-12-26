import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

const part = (root: Element, name: "main" | "side") =>
  root.querySelector<HTMLElement>(`[data-livery="split.${name}"]`);

noticesFlaws(suites.split, {
  sides: {
    "the side part is always at the end": {
      component: withProps("Split", () => ({ sidePosition: "end" })),
      because: "start, ltr",
    },
    "start is always on the left": {
      component: meddled("Split", (root) => root.style.setProperty("direction", "ltr")),
      because: "rtl",
    },
  },
  width: {
    "it is always a third": {
      component: withProps("Split", () => ({ sideWidth: "third" })),
      because: "quarter",
    },
  },
  room: {
    "they always stand beside each other": {
      component: meddled("Split", (root) => root.style.setProperty("flex-wrap", "nowrap")),
      because: "start, below",
    },
    "the main part is always the upper one": {
      component: meddled("Split", (root, { sidePosition }) => {
        if (sidePosition === "start") root.style.setProperty("flex-wrap", "wrap-reverse");
      }),
      because: "start, below",
    },
    "the side part stays narrow": {
      component: meddled("Split", (root) =>
        part(root, "side")?.style.setProperty("flex-grow", "0"),
      ),
      because: "width of the side part",
    },
  },
  gap: {
    "normal is more than section": {
      component: withProps("Split", ({ gap }) => ({ gap: gap === "normal" ? "section" : gap })),
      because: "wide, after normal",
    },
  },
  several: {
    "they touch": {
      component: meddled("Split", (root) => part(root, "main")?.style.setProperty("gap", "0")),
      because: "normal, in the part main",
    },
  },
  focus: {
    "the main part always comes first": {
      component: meddled("Split", (root, { sidePosition }) => {
        if (sidePosition !== "start") return;
        const [main, side] = [part(root, "main"), part(root, "side")];
        if (main && side) side.before(main);
      }),
      because: "start, 1200 pixels",
    },
  },
});
