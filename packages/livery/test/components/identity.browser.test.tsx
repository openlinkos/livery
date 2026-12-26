import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

const mark = (root: Element) => root.querySelector('[data-livery="identity.mark"]');

noticesFlaws(suites.identity, {
  spoken: {
    "the initials are read": {
      component: meddled("Identity", (root) => mark(root)?.removeAttribute("aria-hidden")),
      because: "person",
    },
    "an agent sounds like a person": {
      component: withProps("Identity", ({ kind }) => (kind === "agent" ? { kind: "thing" } : {})),
      because: "agent",
    },
    "nobody hears the name of a mark": {
      component: meddled("Identity", (root, { markOnly }) => {
        if (markOnly) root.setAttribute("aria-hidden", "true");
      }),
      because: "only the mark",
    },
  },
  initials: {
    "it takes the first two letters": {
      component: withProps("Identity", ({ label }) => ({ label: [...String(label)].join(" ") })),
      because: "Ada Lin",
    },
  },
  fallback: {
    "it waits for the picture": {
      component: meddled("Identity", (root, { picture }) => {
        if (picture) mark(root)?.replaceChildren();
      }),
      because: "at once",
    },
  },
  column: {
    "a grid gives a column nothing": {
      component: meddled("Identity", (root) => {
        const words = root.querySelector<HTMLElement>('[data-livery="identity.words"]');
        if (words) words.style.display = "grid";
      }),
      because: "width of the name",
    },
  },
  link: {
    "only the words lead there": {
      component: withProps("Identity", ({ markOnly, href }) => ({
        href: markOnly ? undefined : href,
      })),
      because: "links",
    },
    "the second line is part of the name of the link": {
      component: withProps("Identity", ({ label, description }) => ({
        label: `${label} ${description}`,
      })),
      because: "accessible name",
    },
  },
});
