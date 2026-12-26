import type { ComponentDefinition, PropsOf } from "../../definition.ts";

export const appShell = {
  name: "AppShell",
  summary: "The frame of a product: sidebar, top bar, page.",
  props: {
    children: {
      type: "node",
      required: true,
      description: "The page: one `Page`.",
    },
    brand: {
      type: "node",
      required: true,
      description:
        "The name of the product, as a quiet `Link` to its first page. A logo stands in the link and has the name as its text.",
    },
    areas: {
      type: "node",
      description:
        "For a product in which different people use different parts: the `NavList` of these parts, and before it what all of them depend on, such as an `ObjectSwitcher`. It stands in the top bar, and `sidebar` then has the pages of the part where the person is. Below the breakpoint `medium` it opens above the page, before those pages. Leave it out when everybody uses everything.",
    },
    sidebar: {
      type: "node",
      description:
        "The `NavList` of the product, and above it what the whole navigation depends on, such as an `ObjectSwitcher`. With `areas`, the `NavList` of the area where the person is. Below the breakpoint `medium` it opens above the page. Leave it out for a page that needs no navigation, such as a setup, and for an area that is a single page.",
    },
    actions: {
      type: "node",
      description:
        "What is wanted on every page, at the end of the top bar, as `IconButton`s and `Menu`s: search, notifications, the account.",
    },
    collapsed: {
      type: "boolean",
      controlled: true,
      description:
        "The sidebar is put away in a wide window, so that the page has all the room, when the project keeps this. In a narrow window it has no effect.",
    },
    defaultCollapsed: {
      type: "boolean",
      description:
        "The sidebar is put away at the start, when the frame keeps this itself. For a person who left it so the last time.",
    },
    onCollapsedChange: {
      type: "event",
      gives: "boolean",
      description:
        "Called when a person puts the sidebar away or brings it back in a wide window. The project keeps it for the next visit.",
    },
  },
  parts: {
    root: { description: "The whole frame. It is at least as high as the window." },
    skip: {
      description:
        "Holds the link that leads past the frame to the page. It is seen while it has the focus.",
      mayHide: "it does not have the focus",
    },
    bar: {
      description:
        "The top bar: the button for the navigation, the name of the product, the areas, the actions. It scrolls away with the page.",
    },
    menu: {
      description:
        "Holds the button for the navigation. In a wide window with `areas` it stands behind the name of the product, and its place is kept while an area has no `sidebar`, so that the areas stand still.",
      in: "bar",
      when: "`sidebar` is given, or `areas` are and the window is narrower than the breakpoint `medium`",
    },
    brand: { description: "Holds the name of the product.", in: "bar" },
    areas: {
      description:
        "Holds the areas, and what stands before them. It takes the room that the others leave.",
      in: "bar",
      when: "`areas` is given, and the window is at least as wide as the breakpoint `medium`",
    },
    actions: { description: "Holds the actions.", in: "bar", when: { actions: true } },
    sidebar: {
      description:
        "Holds the navigation beside the page. It stays while the page scrolls, and scrolls by itself when it is longer than the window.",
      when: "`sidebar` is given, the window is at least as wide as the breakpoint `medium`, and it was not put away",
    },
    main: { description: "Holds the page." },
    scrim: {
      description: "Covers the page behind the drawer. Pressing it closes the drawer.",
      in: "document",
      when: "the drawer is open",
    },
    drawer: {
      description: "Holds the navigation above the page.",
      in: "document",
      family: "dialog",
      when: "`sidebar` or `areas` is given, the window is narrower than the breakpoint `medium`, and the button for the navigation was pressed",
    },
    pages: {
      description: "Holds the pages of the area, below the areas.",
      in: "drawer",
      when: "both `areas` and `sidebar` are given",
    },
    close: {
      description: "Holds the button that closes the drawer.",
      in: "drawer",
      when: "the drawer is open",
    },
  },
  states: {
    collapsed: { description: "The sidebar is put away.", when: { collapsed: true } },
  },
  ref: { part: "main", element: "HTMLElement" },
  messages: {
    skip: {
      description: "The link that leads past the frame.",
      en: "Skip to the page",
      "zh-CN": "跳到正文",
    },
    navigation: {
      description:
        "The button that opens the navigation or puts it away, and the name of the drawer.",
      en: "Navigation",
      "zh-CN": "导航",
    },
    close: {
      description: "The button in the drawer.",
      en: "Close the navigation",
      "zh-CN": "关闭导航",
    },
  },
} as const satisfies ComponentDefinition;

export interface AppShellProps extends PropsOf<typeof appShell> {}
