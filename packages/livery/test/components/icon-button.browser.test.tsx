import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, pressFlaws, spoiled } from "../flaws.tsx";

noticesFlaws(suites.iconButton, {
  ...pressFlaws("IconButton"),
  tip: {
    "the tip says something else": {
      component: spoiled("IconButton", () => {
        const tip = document.querySelector('[data-livery="tooltip"]');
        if (tip && tip.textContent !== "Other") tip.textContent = "Other";
      }),
      because: "Other",
    },
  },
  toggle: {
    "it does not say whether it is on": {
      component: meddled("IconButton", (root) => root.removeAttribute("aria-pressed")),
      because: "toggle=on",
    },
    "it says so when it turns nothing on": {
      component: meddled("IconButton", (root) => root.setAttribute("aria-pressed", "false")),
      because: "toggle=undefined",
    },
  },
  count: {
    "it only draws the number": {
      component: meddled("IconButton", (root, { label }) =>
        root.setAttribute("aria-label", String(label)),
      ),
      because: "name for 3",
    },
    "it shows a zero": {
      component: meddled("IconButton", (root, { count }) => {
        if (count !== 0 || root.querySelector('[data-livery="icon-button.count"]')) return;
        root.insertAdjacentHTML("beforeend", '<span data-livery="icon-button.count">0</span>');
      }),
      because: "shown for 0",
    },
  },
});
