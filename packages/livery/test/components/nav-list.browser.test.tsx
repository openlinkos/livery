import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, spoiled, unmoved, withProps } from "../flaws.tsx";

const all = (root: Element, name: string) =>
  root.querySelectorAll<HTMLElement>(`[data-livery="nav-list.${name}"]`);

type Items = readonly Record<string, unknown>[];

const isRow = (root: HTMLElement) => root.dataset.arrangement === "row";

noticesFlaws(suites.navList, {
  slides: unmoved("NavList", '"entry" with data-selecting'),
  semantics: {
    "it is only a box": {
      component: meddled("NavList", (root) => root.setAttribute("role", "group")),
      because: "navigation",
    },
    "groups have no names": {
      component: meddled("NavList", (root) => {
        for (const list of all(root, "list")) list.removeAttribute("aria-labelledby");
      }),
      because: "the name of a group",
    },
  },
  groups: {
    "the groups have no names": {
      component: withProps("NavList", ({ items }) => ({
        items: (items as Items).map((item) => ({ ...item, group: undefined })),
      })),
      because: "names and headings",
    },
    "the last entry falls into the group before it": {
      component: meddled("NavList", (root) => {
        const last = [...all(root, "entry")].at(-1)?.closest("li");
        if (last) [...all(root, "group")].at(-1)?.append(last);
      }),
      because: "entries of the groups",
    },
  },
  current: {
    "only the ground says so": {
      component: meddled("NavList", (root) => {
        for (const entry of all(root, "entry")) entry.removeAttribute("aria-current");
      }),
      because: "current pages",
    },
    "there is always one": {
      component: withProps("NavList", ({ current }) => ({ current: current ?? "overview" })),
      because: "without one",
    },
  },
  count: {
    "the number runs into the name": {
      component: meddled("NavList", (root) => {
        for (const entry of all(root, "entry")) {
          entry.setAttribute("aria-label", entry.textContent?.replaceAll(" ", "") ?? "");
        }
      }),
      because: "the name of the entry",
    },
    "zero is shown": {
      component: meddled("NavList", (root, { items }) => {
        const [first] = items as readonly { readonly count?: number }[];
        if (first?.count !== 0) return;
        const count = document.createElement("span");
        count.dataset.livery = "nav-list.count";
        root.append(count);
      }),
      because: "zero",
    },
  },
  icons: {
    "entries without an icon begin further out": {
      component: meddled("NavList", (root) => {
        for (const icon of all(root, "icon")) if (!icon.firstChild) icon.style.display = "none";
      }),
      because: "places where words begin",
    },
  },
  keyboard: {
    "Tab passes over an entry": {
      component: meddled("NavList", (root) => {
        all(root, "entry")[1]?.setAttribute("tabindex", "-1");
      }),
      because: "focus after Tab",
    },
  },
  collapsible: {
    "groups cannot be closed": {
      component: withProps("NavList", () => ({ collapsible: false })),
      because: "at the start",
    },
    "it does not say which are open": {
      component: meddled("NavList", (root) => {
        for (const toggle of all(root, "toggle")) toggle.removeAttribute("aria-expanded");
      }),
      because: "aria-expanded",
    },
    "the keyboard does nothing": {
      component: meddled("NavList", (root) => {
        for (const toggle of all(root, "toggle")) {
          toggle.onkeydown = (event) => event.preventDefault();
        }
      }),
      because: "after Enter",
    },
  },
  follow: {
    "the current entry stays hidden": {
      component: withProps("NavList", () => ({ current: "machines" })),
      because: "the entries",
    },
  },
  row: {
    "the entries stand under each other": {
      component: meddled("NavList", (root) => {
        for (const list of all(root, "list")) list.style.flexDirection = "column";
      }),
      because: "lines",
    },
    "nobody says what a group is": {
      component: meddled("NavList", (root) => {
        for (const list of all(root, "list")) list.removeAttribute("aria-label");
      }),
      because: "the name of a group",
    },
    "there are two current pages": {
      component: meddled("NavList", (root) => {
        for (const entry of root.querySelectorAll("[aria-current]")) {
          entry.setAttribute("aria-current", "page");
        }
      }),
      because: "aria-current",
    },
    "nobody sees which is the current one": {
      component: meddled("NavList", (root) => {
        for (const entry of all(root, "entry")) {
          entry.style.cssText = "background: none; color: inherit; font-weight: inherit";
          const style = document.createElement("style");
          style.textContent = "[data-livery='nav-list.entry']::before { display: none !important }";
          entry.append(style);
        }
      }),
      because: "pixels that show the current one",
    },
  },
  rest: {
    "the others are only cut off": {
      component: spoiled("NavList", (root) => {
        if (!isRow(root)) return;
        for (const part of root.querySelectorAll<HTMLElement>("[hidden]")) part.hidden = false;
      }),
      because: "end in the row",
    },
    "the button does not say how many wait": {
      component: withProps("NavList", ({ items }) => ({
        items: (items as Items).map((item) => ({ ...item, count: undefined })),
      })),
      because: "the name of the button",
    },
    "the current one goes with the others": {
      component: withProps("NavList", () => ({ current: undefined })),
      because: "what stays",
    },
  },
  empty: {
    "an empty landmark stays": {
      component: withProps("NavList", ({ items }) => ({
        items: (items as Items).length > 0 ? items : [{ id: "none", label: "None", href: "#" }],
      })),
      because: "lists without entries",
    },
  },
});
