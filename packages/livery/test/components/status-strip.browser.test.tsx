import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";
import { deaf } from "../shared/charts.tsx";

type Items = readonly { readonly status: string; readonly label?: string }[];

const without = (key: string) =>
  deaf("StatusStrip", "keydown", (event) => (event as KeyboardEvent).key === key);

const onlyLast = withProps("StatusStrip", ({ items }) => ({ items: (items as Items).slice(-1) }));

noticesFlaws(suites.statusStrip, {
  scale: {
    "it says it in every row": {
      component: meddled("StatusStrip", (root) => {
        if (!root.closest("table")) return;
        const moment = document.createElement("span");
        moment.dataset.livery = "status-strip.moment";
        root.append(moment);
      }),
      because: "moments in a table",
    },
    "it says it nowhere": {
      component: withProps("StatusStrip", ({ items }) => ({
        items: (items as { start: string }[]).map((item) => ({ ...item, start: "" })),
      })),
      because: "moments",
    },
  },
  semantics: {
    "it has no text for what it shows": {
      component: meddled("StatusStrip", (root) =>
        root.querySelector('[role="slider"]')?.removeAttribute("aria-describedby"),
      ),
      because: "counts by status",
    },
    "it does not say what is missing": {
      component: withProps("StatusStrip", () => ({ slots: undefined })),
      because: "counts by status",
    },
  },
  words: {
    "it takes the words of the project for the status": {
      component: withProps("StatusStrip", ({ items }) => ({
        items: (items as Items).map((item) => ({ ...item, status: "success" })),
      })),
      because: "different words",
    },
    "it leaves out what the project says": {
      component: withProps("StatusStrip", ({ items }) => ({
        items: (items as Items).map((item) => ({ ...item, label: undefined })),
      })),
      because: "what is said about it",
    },
  },
  shapes: {
    "only the colours differ": {
      component: meddled("StatusStrip", (root) => {
        for (const tick of root.querySelectorAll<HTMLElement>("[data-status]")) {
          tick.style.blockSize = "100%";
        }
      }),
      because: "different shapes",
    },
  },
  keyboard: {
    "the arrows do nothing": { component: without("ArrowRight"), because: "after the arrows" },
    "it reads only the last one": { component: onlyLast, because: "after Home" },
  },
  tooltip: {
    "it does nothing for a pointer": {
      component: deaf("StatusStrip", "pointermove"),
      because: "tooltips under the pointer",
    },
  },
  slots: {
    "it only knows what it was given": {
      component: withProps("StatusStrip", () => ({ slots: undefined })),
      because: "empty places",
    },
  },
  crowded: {
    "it shows only the last ones": {
      component: withProps("StatusStrip", ({ items }) => ({ items: (items as Items).slice(-9) })),
      because: "bad ones",
    },
    "it shows all however little room there is": {
      component: meddled("StatusStrip", (root) => {
        const plot = root.querySelector<HTMLElement>('[role="slider"]');
        if (plot) plot.style.minInlineSize = "900px";
      }),
      because: "ticks",
    },
  },
  nothing: {
    "it does not take the words of the project": {
      component: withProps("StatusStrip", () => ({ empty: undefined })),
      because: "The first check runs soon.",
    },
    "it says so before it is loaded": {
      component: withProps("StatusStrip", () => ({ busy: false })),
      because: "“nothing” while loading",
    },
  },
  loading: {
    "it throws the old intervals away": {
      component: withProps("StatusStrip", ({ busy }) => (busy ? { items: [] } : {})),
      because: "old intervals",
    },
    "it does not say so": {
      component: meddled("StatusStrip", (root) => root.removeAttribute("aria-busy")),
      because: "aria-busy",
    },
  },
});
