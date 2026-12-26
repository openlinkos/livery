import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

noticesFlaws(suites.identityGroup, {
  amount: {
    "it does not believe the count": {
      component: withProps("IdentityGroup", () => ({ count: undefined })),
      because: "2 entries, count 9",
    },
    "it shows everybody": {
      component: withProps("IdentityGroup", ({ items }) => ({
        items: (items as readonly unknown[]).slice(0, 5),
      })),
      because: "6 entries",
    },
  },
  spoken: {
    "every mark is read by itself": {
      component: meddled("IdentityGroup", (root) => root.removeAttribute("role")),
      because: "img",
    },
    "it does not say what they have in common": {
      component: withProps("IdentityGroup", () => ({ label: undefined })),
      because: "accessible name",
    },
  },
  names: {
    "the keyboard does not get there": {
      component: meddled("IdentityGroup", (root) => root.setAttribute("tabindex", "-1")),
      because: "focus after Tab",
    },
    "every mark is a stop": {
      component: meddled("IdentityGroup", (root) => {
        for (const entry of root.children) entry.setAttribute("tabindex", "0");
      }),
      because: "focus after Tab again",
    },
  },
  nobody: {
    "it is empty": {
      component: meddled("IdentityGroup", (root) => {
        if (root.hasAttribute("data-empty")) root.replaceChildren();
      }),
      because: "words",
    },
    "it is a stop for nothing": {
      component: meddled("IdentityGroup", (root) => {
        root.tabIndex = 0;
      }),
      because: "stop for Tab",
    },
  },
});
