import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

const keys = (root: Element) => root.querySelectorAll('[data-livery="shortcut.key"]');

noticesFlaws(suites.shortcut, {
  computer: {
    "it shows Ctrl everywhere": {
      component: withProps("Shortcut", ({ keys }) => ({
        keys: String(keys).replace("mod", "ctrl"),
      })),
      because: "MacIntel",
    },
    "it keeps the order in which they were written": {
      component: meddled("Shortcut", (root) => {
        const [first, second] = keys(root);
        if (first && second) second.after(first);
      }),
      because: "MacIntel",
    },
  },
  spoken: {
    "the signs are read as well": {
      component: meddled("Shortcut", (root) => keys(root)[0]?.removeAttribute("aria-hidden")),
      because: '"mod+k" on MacIntel',
    },
  },
  names: {
    "a name is shown as it is written": {
      component: meddled("Shortcut", (root, { keys: written }) => {
        if (written === "page-down") keys(root)[0]?.replaceChildren("page-down");
      }),
      because: "page-down",
    },
  },
});
