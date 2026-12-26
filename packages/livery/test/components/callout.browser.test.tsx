import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, set, withProps } from "../flaws.tsx";
import { landingFlaws } from "../shared/overlays.tsx";

noticesFlaws(suites.callout, {
  urgency: {
    "everything interrupts": {
      component: meddled("Callout", (root) => root.setAttribute("role", "alert")),
      because: 'status="neutral"',
    },
    "nothing is read": {
      component: meddled("Callout", (root) => root.removeAttribute("role")),
      because: 'status="neutral"',
    },
  },
  status: {
    "the status is only a colour": {
      component: meddled("Callout", (root) => {
        const icon = root.querySelector("svg");
        set(icon, "aria-label", null);
        set(icon, "role", "presentation");
      }),
      because: "the icon for neutral",
    },
  },
  remove: {
    "it gives the event": {
      component: withProps("Callout", ({ onRemove }) => ({
        onRemove: () => (onRemove as (value: unknown) => void)("event"),
      })),
      because: "what onRemove gave",
    },
    "the button has no name": {
      component: meddled("Callout", (root) =>
        set(root.querySelector("button"), "aria-label", null),
      ),
      because: "accessible name",
    },
  },
  focus: landingFlaws("Callout"),
});
