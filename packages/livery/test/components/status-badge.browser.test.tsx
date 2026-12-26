import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, unmoved } from "../flaws.tsx";

const mark = (root: Element) => root.querySelector('[data-livery="status-badge.mark"]');

noticesFlaws(suites.statusBadge, {
  change: unmoved("StatusBadge", '"root" with data-changing'),
  words: {
    "the name of the status is read as well": {
      component: meddled("StatusBadge", (root, { status }) => root.prepend(String(status))),
      because: "what is read",
    },
    "the mark is read": {
      component: meddled("StatusBadge", (root) => mark(root)?.removeAttribute("aria-hidden")),
      because: "mark",
    },
  },
  marks: {
    "every status has a dot": {
      component: meddled("StatusBadge", (root) => mark(root)?.replaceChildren("•")),
      because: 'the same mark as "info"',
    },
  },
});
