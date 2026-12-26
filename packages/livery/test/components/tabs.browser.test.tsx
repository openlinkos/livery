import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, unmoved, withProps } from "../flaws.tsx";

const all = (root: Element, name: string) =>
  root.querySelectorAll<HTMLElement>(`[data-livery="tabs.${name}"]`);

type Items = readonly Record<string, unknown>[];

noticesFlaws(suites.tabs, {
  slides: unmoved("Tabs", '"entry" with data-selecting'),
  semantics: {
    "the list has no name": {
      component: meddled("Tabs", (root) => all(root, "list")[0]?.removeAttribute("aria-label")),
      because: "the name of the list",
    },
    "the count is not read": {
      component: meddled("Tabs", (root) => {
        for (const count of all(root, "count")) count.setAttribute("aria-hidden", "true");
      }),
      because: "the count in the name",
    },
    "zero is left out": {
      component: withProps("Tabs", ({ items }) => ({
        items: (items as Items).map((item) => ({ ...item, count: item.count || undefined })),
      })),
      because: "zero in the name",
    },
  },
  start: {
    "it does not know a default": {
      component: withProps("Tabs", () => ({ defaultValue: undefined })),
      because: "Headers",
    },
  },
  choose: {
    "it does not tell the project": {
      component: withProps("Tabs", () => ({ onValueChange: undefined })),
      because: "what it gives",
    },
    "it tells the project twice": {
      component: withProps("Tabs", ({ onValueChange }) => ({
        onValueChange: (value: string) => {
          (onValueChange as (value: string) => void)(value);
          (onValueChange as (value: string) => void)(value);
        },
      })),
      because: "what it gives",
    },
  },
  keyboard: {
    "every tab is a stop for Tab": {
      component: meddled("Tabs", (root) => {
        root.onkeyup = () => {
          for (const entry of all(root, "entry")) entry.tabIndex = 0;
        };
      }),
      because: "focus after Tab again",
    },
    "the view is always a stop": {
      component: meddled("Tabs", (root) => {
        root.onclick = () => {
          for (const panel of all(root, "panel")) panel.tabIndex = 0;
        };
      }),
      because: "focus after Tab into a view",
    },
    "arrows do nothing": {
      component: meddled("Tabs", (root) => {
        for (const entry of all(root, "entry")) {
          entry.onkeydown = (event) => event.key.startsWith("Arrow") && event.stopPropagation();
        }
      }),
      because: "focus after {ArrowRight}, ltr",
    },
  },
  controlled: {
    "it does not wait for the project": {
      component: withProps("Tabs", ({ value }) => ({ value: undefined, defaultValue: value })),
      because: "before the project answers",
    },
  },
  missing: {
    "it goes on showing what is gone": {
      component: withProps("Tabs", () => ({
        items: [{ id: "headers", label: "Headers", children: "Accept: */*" }],
      })),
      because: "Request",
    },
  },
  pages: {
    "the pages are tabs": {
      component: withProps("Tabs", ({ items }) => ({
        items: (items as Items).map((item) => ({ ...item, href: undefined })),
      })),
      because: "a landmark",
    },
    "no page is the current one": {
      component: withProps("Tabs", () => ({ value: "none" })),
      because: "the current page",
    },
  },
  room: {
    "it stays in one line": {
      component: meddled("Tabs", (root) =>
        all(root, "list")[0]?.style.setProperty("flex-wrap", "nowrap"),
      ),
      because: "lines",
    },
  },
});
