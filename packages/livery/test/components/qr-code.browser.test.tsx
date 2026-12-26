import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

/** The first picture stays, whatever comes later. */
let first: unknown;

noticesFlaws(suites.qrCode, {
  read: {
    "it is light on dark": {
      component: meddled<SVGSVGElement>("QrCode", (root) => {
        root.querySelector("rect")?.setAttribute("fill", "black");
        root.querySelector("path")?.setAttribute("fill", "white");
      }),
      because: "nothing",
    },
    "it takes the colours of the page": {
      component: meddled<SVGSVGElement>("QrCode", (root) => {
        root.querySelector("rect")?.setAttribute("fill", "var(--lv-color-surface-page)");
        root.querySelector("path")?.setAttribute("fill", "var(--lv-color-text-default)");
      }),
      because: "dark",
    },
    "it writes what is not English wrong": {
      component: withProps("QrCode", ({ value }) => ({
        value: String(value).replaceAll(/[^ -~]/g, "?"),
      })),
      because: "短",
    },
  },
  "too long": {
    "it draws only the beginning": {
      component: withProps("QrCode", ({ value }) => ({ value: String(value).slice(0, 200) })),
      because: "what is read",
    },
  },
  changes: {
    "it keeps the first picture": {
      component: withProps("QrCode", ({ value }) => {
        first ??= value;
        return { value: first };
      }),
      because: "after the change",
    },
  },
  narrow: {
    "it keeps its size": {
      component: meddled<SVGSVGElement>("QrCode", (root) => {
        root.style.inlineSize = "480px";
        root.style.maxInlineSize = "none";
      }),
      because: "width",
    },
    "it is pressed flat": {
      component: meddled<SVGSVGElement>("QrCode", (root) => {
        root.style.blockSize = "60px";
      }),
      because: "width and height",
    },
  },
  name: {
    "it has no name": {
      component: withProps("QrCode", () => ({ label: undefined })),
      because: "name",
    },
    "it is no image": {
      component: meddled<SVGSVGElement>("QrCode", (root) => root.removeAttribute("role")),
      because: "role",
    },
  },
});
