import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

const content = (trigger: Element) =>
  trigger.parentElement?.querySelector<HTMLElement>('[data-livery="collapsible.content"]');

noticesFlaws(suites.collapsible, {
  semantics: {
    "it does not say whether it is open": {
      component: meddled("Collapsible", (trigger) => trigger.removeAttribute("aria-expanded")),
      because: "aria-expanded",
    },
    "its name says what a press does": {
      component: withProps("Collapsible", ({ label }) => ({ label: `Show ${label}` })),
      because: "accessible name",
    },
    "it sends forms": {
      component: meddled("Collapsible", (trigger) => trigger.setAttribute("type", "submit")),
      because: "type",
    },
  },
  press: {
    "Space does nothing": {
      component: meddled("Collapsible", (trigger) => {
        const stop = (event: KeyboardEvent) => event.key === " " && event.preventDefault();
        trigger.addEventListener("keyup", stop, { capture: true });
      }),
      because: "after Space",
    },
  },
  controlled: {
    "it keeps it itself": {
      component: withProps("Collapsible", () => ({ open: undefined })),
      because: "after a press",
    },
  },
  kept: {
    "the details go when it closes": {
      component: meddled("Collapsible", (trigger) => {
        const remove = () => content(trigger)?.replaceChildren();
        trigger.addEventListener("click", remove);
      }),
      because: "sent with the form",
    },
    "Tab goes into what is closed": {
      component: meddled("Collapsible", (trigger) => {
        const hidden = content(trigger);
        // Also when it closes with a movement, and is hidden after that.
        new MutationObserver(() => {
          if (!hidden?.hasAttribute("hidden")) return;
          hidden.removeAttribute("hidden");
          hidden.style.opacity = "0";
        }).observe(trigger.parentElement ?? trigger, { attributes: true, subtree: true });
      }),
      because: "details shown",
    },
  },
  found: {
    "the browser does not look into it": {
      component: meddled("Collapsible", (trigger) => {
        content(trigger)?.setAttribute("hidden", "");
      }),
      because: "hidden",
    },
  },
});
