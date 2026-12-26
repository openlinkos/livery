import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

noticesFlaws(suites.page, {
  width: {
    "all pages are alike": {
      component: withProps("Page", () => ({ width: "regular" })),
      because: "regular",
    },
    "the content touches the edges": {
      component: meddled("Page", (root, { width }) => {
        if (width === "full") root.style.paddingInline = "0";
      }),
      because: "full, room at the start",
    },
  },
  room: {
    "it does not become narrower": {
      component: meddled("Page", (root) => root.style.setProperty("min-inline-size", "400px")),
      because: "the page",
    },
    "the sides take the room": {
      component: meddled("Page", (root) => root.style.setProperty("padding-inline", "60px")),
      because: "the content",
    },
  },
  order: {
    "the head comes last": {
      component: meddled("Page", (root) => {
        if (root.firstElementChild) root.append(root.firstElementChild);
      }),
      because: "what comes first",
    },
    "one thing is further away": {
      component: meddled("Page", (root) => {
        (root.lastElementChild as HTMLElement | null)?.style.setProperty(
          "margin-block-start",
          "9px",
        );
      }),
      because: "after the second",
    },
  },
  height: {
    "a full page is only as high as it needs": {
      component: withProps("Page", ({ width }) => ({ width: width === "full" ? "wide" : width })),
      because: "400",
    },
    "every page takes the height": {
      component: withProps("Page", () => ({ width: "full" })),
      because: "wide",
    },
  },
  alone: {
    "every page is the main part": {
      component: meddled("Page", (root) => root.setAttribute("role", "main")),
      because: "inside a frame",
    },
    "it is only as high as it needs": {
      component: meddled("Page", (root) => root.style.setProperty("min-block-size", "0")),
      because: "height",
    },
  },
});
