import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, spoiled, withProps } from "../flaws.tsx";

/** The element of the ref is the main part, so the others are looked up from the document. */
const part = (name: string) =>
  document.querySelector<HTMLElement>(`[data-livery="app-shell.${name}"]`);

noticesFlaws(suites.appShell, {
  landmarks: {
    "the page is only a box": {
      component: meddled("AppShell", (main) => main.setAttribute("role", "group")),
      because: "main",
    },
    "the bar is a landmark of its own kind": {
      component: meddled("AppShell", () => part("bar")?.setAttribute("role", "region")),
      because: "banner",
    },
  },
  skip: {
    "the link is never seen": {
      component: meddled("AppShell", () =>
        part("skip")?.style.setProperty("clip-path", "inset(50%)"),
      ),
      because: "seen with the focus",
    },
    "the link is always seen": {
      component: meddled("AppShell", () => part("skip")?.style.setProperty("clip-path", "none")),
      because: "seen before",
    },
    "the page does not take the focus": {
      component: meddled("AppShell", (main) => main.removeAttribute("tabindex")),
      because: "focus after Enter",
    },
  },
  collapse: {
    "the sidebar stays": {
      component: withProps("AppShell", () => ({ collapsed: false })),
      because: "sidebars after a press",
    },
    "the button does not say so": {
      component: meddled("AppShell", () =>
        part("menu")?.querySelector("button")?.removeAttribute("aria-expanded"),
      ),
      because: "open at the start",
    },
  },
  controlled: {
    "it does not wait for the project": {
      component: withProps("AppShell", ({ collapsed }) => ({
        collapsed: undefined,
        defaultCollapsed: collapsed,
      })),
      because: "before the project answers",
    },
    "it does not know a default": {
      component: withProps("AppShell", () => ({ defaultCollapsed: undefined })),
      because: "with a default",
    },
  },
  drawer: {
    "the drawer has no name": {
      component: spoiled("AppShell", () => part("drawer")?.removeAttribute("aria-label")),
      because: "the name of the drawer",
    },
    "Escape does nothing": {
      component: spoiled("AppShell", () => {
        const drawer = part("drawer");
        if (drawer) drawer.onkeydown = (event) => event.stopPropagation();
      }),
      because: "drawers",
    },
  },
  leave: {
    "the drawer stays open": {
      component: spoiled("AppShell", () => {
        for (const link of part("drawer")?.querySelectorAll("a") ?? []) link.target = "_blank";
      }),
      because: "drawers",
    },
  },
  long: {
    "it begins at the top": {
      component: spoiled("AppShell", () => {
        const sidebar = part("sidebar");
        if (sidebar) sidebar.scrollTop = 0;
      }),
      because: "end of the current entry",
    },
    "it is as long as its entries": {
      component: meddled("AppShell", () =>
        part("sidebar")?.style.setProperty("max-height", "none"),
      ),
      because: "height",
    },
  },
  scroll: {
    "the sidebar scrolls away": {
      component: meddled("AppShell", () =>
        part("sidebar")?.style.setProperty("position", "static"),
      ),
      because: "the sidebar",
    },
  },
  height: {
    "it is only as high as the page": {
      component: meddled("AppShell", (main) =>
        main.parentElement?.style.setProperty("min-height", "0"),
      ),
      because: "the frame",
    },
    "the page does not get the rest": {
      component: meddled("AppShell", (main) => main.style.setProperty("display", "block")),
      because: "the page",
    },
  },
  areas: {
    "the bar has no place for them": {
      component: withProps("AppShell", ({ areas, sidebar }) => ({
        areas: undefined,
        sidebar: [areas, sidebar],
      })),
      because: "lists in the bar",
    },
    "a narrow window loses them": {
      component: spoiled("AppShell", () => {
        part("drawer")?.querySelector('nav[aria-label="Areas"]')?.remove();
      }),
      because: "lists in the drawer",
    },
    "the area is a page as well": {
      component: meddled("AppShell", () => {
        part("areas")?.querySelector("[aria-current]")?.setAttribute("aria-current", "page");
      }),
      because: "current pages",
    },
  },
  still: {
    "they move to where the button was": {
      component: meddled("AppShell", () =>
        part("areas")?.style.setProperty("margin-inline-start", "0"),
      ),
      because: "in an area without pages",
    },
  },
  without: {
    "there is a button for nothing": {
      component: withProps("AppShell", ({ sidebar }) => ({ sidebar: sidebar ?? "nothing" })),
      because: "buttons in the bar",
    },
  },
});
