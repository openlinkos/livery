import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

const part = (root: Element, name: string) =>
  root.querySelector<HTMLElement>(`[data-livery="page-header.${name}"]`);

noticesFlaws(suites.pageHeader, {
  heading: {
    "the condition is part of the title": {
      component: meddled("PageHeader", (root) => {
        const badge = part(root, "badge");
        if (badge) part(root, "title")?.append(badge.cloneNode(true));
      }),
      because: "the name of the page",
    },
    "the facts are a heading": {
      component: withProps("PageHeader", () => ({ description: <h2>12 machines</h2> })),
      because: "headings",
    },
  },
  order: {
    "the tabs are seen first": {
      component: meddled("PageHeader", (root) =>
        part(root, "tabs")?.style.setProperty("order", "-1"),
      ),
      because: "the tabs",
    },
    "the path is read last": {
      component: meddled("PageHeader", (root) => {
        const path = part(root, "breadcrumb");
        if (path) root.append(path);
      }),
      because: "what is read",
    },
  },
  words: {
    "the actions never go below": {
      component: meddled("PageHeader", (root) =>
        part(root, "head")?.style.setProperty("flex-wrap", "nowrap"),
      ),
      because: "room for the words at 320 pixels",
    },
    "the actions are always below": {
      component: meddled("PageHeader", (root) =>
        part(root, "head")?.style.setProperty("flex-direction", "column"),
      ),
      because: "beside each other at 640 pixels",
    },
  },
  status: {
    "only the colour says it": {
      component: meddled("PageHeader", (root) =>
        part(root, "badge")?.querySelector("svg")?.remove(),
      ),
      because: "mark of neutral",
    },
    "there is a badge without a word": {
      component: withProps("PageHeader", ({ statusLabel }) => ({
        statusLabel: statusLabel ?? " ",
      })),
      because: "badges without a word",
    },
  },
});
