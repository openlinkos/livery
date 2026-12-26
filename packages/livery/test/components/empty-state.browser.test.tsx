import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";
import { landingFlaws } from "../shared/overlays.tsx";

noticesFlaws(suites.emptyState, {
  urgency: {
    "everything interrupts": {
      component: meddled("EmptyState", (root) => root.setAttribute("role", "alert")),
      because: 'reason="nothing-yet"',
    },
    "nothing is read": {
      component: meddled("EmptyState", (root) => root.removeAttribute("role")),
      because: 'reason="nothing-yet"',
    },
  },
  title: {
    "it is a heading everywhere": {
      component: meddled("EmptyState", (root) =>
        root.querySelector('[data-livery="empty-state.title"]')?.setAttribute("role", "heading"),
      ),
      because: "under a head",
    },
    "a page has no title": {
      component: meddled("EmptyState", (root) => {
        const title = root.querySelector("h1");
        if (!title) return;
        const plain = document.createElement("div");
        plain.dataset.livery = "empty-state.title";
        plain.textContent = title.textContent;
        title.replaceWith(plain);
      }),
      because: "on a page without one",
    },
  },
  start: {
    "it stands in the middle": {
      component: meddled("EmptyState", (root) => root.style.setProperty("align-items", "center")),
      because: "start of the title",
    },
  },
  icon: {
    "all are the same": {
      component: withProps("EmptyState", () => ({ icon: "info" })),
      because: "different icons",
    },
    "its own is ignored": {
      component: withProps("EmptyState", () => ({ icon: undefined })),
      because: "the icon it is given",
    },
    "it is read as well": {
      component: meddled("EmptyState", (root) =>
        root.querySelector("svg")?.setAttribute("aria-hidden", "false"),
      ),
      because: "hidden, as the title says it",
    },
  },
  retry: {
    "it stands last": {
      component: meddled("EmptyState", (root) => {
        const actions = root.querySelector("[data-livery='empty-state.actions']");
        actions?.prepend(...[...actions.children].slice(1));
      }),
      because: "the first button",
    },
    "it gives the event": {
      component: withProps("EmptyState", ({ onRetry }) => ({
        onRetry: () => (onRetry as (value: unknown) => void)("event"),
      })),
      because: "what onRetry gave",
    },
  },
  busy: {
    "the button goes": {
      component: withProps("EmptyState", ({ busy, onRetry }) => ({
        onRetry: busy ? undefined : onRetry,
      })),
      because: 'no part "actions"',
    },
    "it can be pressed": {
      component: withProps("EmptyState", () => ({ busy: false })),
      because: "tries meanwhile",
    },
  },
  focus: landingFlaws("EmptyState"),
});
