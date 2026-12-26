import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

noticesFlaws(suites.link, {
  semantics: {
    "it leads nowhere": {
      component: meddled("Link", (root) => root.removeAttribute("href")),
      because: "link",
    },
    "it opens a new tab without being asked": {
      component: withProps("Link", () => ({ external: true })),
      because: "accessible name",
    },
    "the keyboard does not get there": {
      component: meddled("Link", (root) => root.setAttribute("tabindex", "-1")),
      because: "focus after Tab",
    },
  },
  external: {
    "it stays in the tab": {
      component: withProps("Link", () => ({ external: false })),
      because: "_blank",
    },
    "the new tab can reach back": {
      component: meddled("Link", (root) => root.setAttribute("rel", "opener")),
      because: "noopener",
    },
    "it does not say so": {
      component: meddled("Link", (root) => root.setAttribute("aria-label", "api-gateway")),
      because: "accessible name",
    },
  },
});
