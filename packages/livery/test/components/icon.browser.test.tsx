import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws } from "../flaws.tsx";

noticesFlaws(suites.icon, {
  semantics: {
    "it is read without a label": {
      component: meddled("Icon", (root) => root.removeAttribute("aria-hidden")),
      because: "true",
    },
    "its label is not read": {
      component: meddled("Icon", (root) => root.removeAttribute("aria-label")),
      because: "accessible name",
    },
  },
  direction: {
    "an arrow points the wrong way from right to left": {
      component: meddled("Icon", (root) => {
        root.style.scale = "none";
      }),
      because: "redo",
    },
    "every icon is turned around": {
      component: meddled("Icon", (root) => {
        if (root.matches(":dir(rtl)")) root.style.scale = "-1 1";
      }),
      because: "search",
    },
  },
  drawings: {
    "one icon is empty": {
      component: meddled("Icon", (root, { name }) => {
        for (const path of root.querySelectorAll("path")) {
          if (name === "vault") path.setAttribute("d", "");
        }
      }),
      because: 'length of the lines of "vault"',
    },
  },
});
