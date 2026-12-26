import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

const part = (root: Element, name: string) =>
  root.querySelector<HTMLElement>(`[data-livery="card.${name}"]`);

noticesFlaws(suites.card, {
  name: {
    "it has no name": {
      component: meddled("Card", (root) => root.removeAttribute("aria-labelledby")),
      because: "accessible name",
    },
    "its heading does not follow what is around it": {
      component: ({ title }) => (
        <article data-livery="card" aria-label={title as string}>
          <h2 data-livery="card.title">{title as string}</h2>
        </article>
      ),
      because: "heading in a section",
    },
  },
  press: {
    "only the name can be pressed": {
      component: meddled("Card", (root) =>
        part(root, "content")?.style.setProperty("z-index", "1"),
      ),
      because: "what is pressed in content",
    },
    "the link has all the words": {
      component: meddled("Card", (root) =>
        part(root, "link")?.setAttribute("aria-label", root.textContent ?? ""),
      ),
      because: "the name of the link",
    },
  },
  inside: {
    "the link lies over everything": {
      component: meddled("Card", (root) =>
        part(root, "actions")?.style.setProperty("z-index", "-1"),
      ),
      because: "what is pressed in actions",
    },
  },
  still: {
    "it is a link to nowhere": {
      component: withProps("Card", () => ({ href: "#" })),
      because: "things to press",
    },
  },
  status: {
    "only the colour says it": {
      component: meddled("Card", (root) => part(root, "badge")?.querySelector("svg")?.remove()),
      because: "mark of neutral",
    },
    "there is a badge without a word": {
      component: withProps("Card", ({ statusLabel }) => ({ statusLabel: statusLabel ?? " " })),
      because: "badges without a word",
    },
  },
});
