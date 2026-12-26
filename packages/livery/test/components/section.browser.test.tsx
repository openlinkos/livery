import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

const part = (root: Element, name: string) =>
  root.querySelector<HTMLElement>(`[data-livery="section.${name}"]`);

noticesFlaws(suites.section, {
  name: {
    "it has no name": {
      component: meddled("Section", (root) => root.removeAttribute("aria-labelledby")),
      because: "region",
    },
    "it has another name": {
      component: meddled("Section", (root) => {
        root.removeAttribute("aria-labelledby");
        root.setAttribute("aria-label", "Section");
      }),
      because: "accessible name",
    },
  },
  levels: {
    "every heading is of level 2": {
      component: ({ title, children }) => (
        <section>
          <h2 data-livery="section.title">{title as string}</h2>
          {children as string}
        </section>
      ),
      because: "h3",
    },
  },
  distance: {
    "the things touch": {
      component: meddled("Section", (root) => part(root, "content")?.style.setProperty("gap", "0")),
      because: "distance",
    },
  },
  "in another": {
    "all titles are as large": {
      component: meddled("Section", (root) => {
        const title = part(root, "title");
        if (title) title.style.fontSize = "16px";
      }),
      because: "in a section",
    },
  },
  line: {
    "it is as high as what is in it": {
      component: meddled("Section", (root) => {
        const title = part(root, "title");
        if (title) title.style.minBlockSize = "0";
        const head = part(root, "head");
        if (head) head.style.alignItems = "center";
      }),
      because: "beside one with actions",
    },
  },
  alone: {
    "it keeps room for what is not there": {
      component: withProps("Section", ({ children }) => ({ children: children ?? " " })),
      because: "height",
    },
  },
  words: {
    "the actions never go below": {
      component: meddled("Section", (root) =>
        part(root, "head")?.style.setProperty("flex-wrap", "nowrap"),
      ),
      because: "room for the words at 280 pixels",
    },
    "the actions are always below": {
      component: meddled("Section", (root) =>
        part(root, "head")?.style.setProperty("flex-direction", "column"),
      ),
      because: "beside each other at 600 pixels",
    },
  },
});
