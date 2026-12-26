import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

const all = (root: Element, name: string) =>
  root.querySelectorAll<HTMLElement>(`[data-livery="breadcrumb.${name}"]`);

type Items = readonly Record<string, unknown>[];

noticesFlaws(suites.breadcrumb, {
  semantics: {
    "the landmark has no name": {
      component: meddled("Breadcrumb", (root) => root.removeAttribute("aria-label")),
      because: "the name of the landmark",
    },
    "one page is only a word": {
      component: meddled("Breadcrumb", (root) =>
        all(root, "entry")[2]?.replaceChildren("Machines"),
      ),
      because: "links in an entry",
    },
  },
  separators: {
    "there is one at the end": {
      component: meddled("Breadcrumb", (root) => {
        const [separator] = all(root, "separator");
        if (separator) all(root, "entry")[2]?.append(separator.cloneNode(true));
      }),
      because: "separators",
    },
    "it is read as a word": {
      component: meddled("Breadcrumb", (root) => {
        for (const separator of all(root, "separator")) separator.textContent = "/";
      }),
      because: "what is read",
    },
  },
  keyboard: {
    "it begins with the nearest page": {
      component: withProps("Breadcrumb", ({ items }) => ({
        items: (items as Items).toReversed(),
      })),
      because: "focus after Tab",
    },
  },
  wrap: {
    "it stays in one line": {
      component: meddled("Breadcrumb", (root) =>
        all(root, "list")[0]?.style.setProperty("flex-wrap", "nowrap"),
      ),
      because: "lines",
    },
    "the lines are too close": {
      component: meddled("Breadcrumb", (root) =>
        all(root, "list")[0]?.style.setProperty("row-gap", "0"),
      ),
      because: "distance of the lines",
    },
  },
  empty: {
    "an empty landmark stays": {
      component: withProps("Breadcrumb", ({ items }) => ({
        items: (items as Items).length > 0 ? items : [{ id: "none", label: "None", href: "#" }],
      })),
      because: "landmarks without entries",
    },
  },
});
