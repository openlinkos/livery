import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, spoiled, withProps } from "../flaws.tsx";
import { chartFlaws, deaf } from "../shared/charts.tsx";

const all = (root: HTMLElement, name: string) => [
  ...root.querySelectorAll<HTMLElement>(`[data-livery="bar-chart.${name}"]`),
];

type Items = readonly { readonly value?: number | null }[];

noticesFlaws(suites.barChart, {
  ...chartFlaws("BarChart", {
    keepOnlyLast: ({ items }) => ({ items: (items as Items).slice(-1) }),
    nothing: { items: [] },
  }),
  figures: {
    "it leaves out the cents": {
      component: withProps("BarChart", ({ items }) => ({
        items: (items as Items).map((item) => ({ ...item, value: Math.round(item.value ?? 0) })),
      })),
      because: "129.99",
    },
  },
  lengths: {
    "it draws all bars equally long": {
      component: withProps("BarChart", ({ items }) => ({
        items: (items as Items).map((item) => ({ ...item, value: 10 })),
      })),
      because: "second to first bar",
    },
    "it always has names": {
      component: withProps("BarChart", () => ({ axis: "names" })),
      because: "time",
    },
  },
  parts: {
    "it takes parts for amounts to be compared": {
      component: withProps("BarChart", () => ({ figures: "amounts" })),
      because: "distance between two parts",
    },
    "it adds up amounts to be compared": {
      component: withProps("BarChart", () => ({ figures: "parts" })),
      because: "distance between two amounts",
    },
  },
  unknown: {
    "it takes what is not known for zero": {
      component: withProps("BarChart", ({ items }) => ({
        items: (items as Items).map((item) => ({ ...item, value: item.value ?? 0 })),
      })),
      because: "no data",
    },
  },
  below: {
    "it draws amounts below zero like those above": {
      component: withProps("BarChart", ({ items }) => ({
        items: (items as Items).map((item) => ({ ...item, value: Math.abs(item.value ?? 0) })),
      })),
      because: "where the bar below zero ends",
    },
  },
  intervals: {
    "it only says when an interval begins": {
      component: meddled("BarChart", (root) => {
        const plot = root.querySelector('[role="slider"]');
        const said = plot?.getAttribute("aria-valuetext") ?? "";
        plot?.setAttribute("aria-valuetext", said.split("–")[0] ?? "");
        new MutationObserver((_, observer) => {
          const now = plot?.getAttribute("aria-valuetext") ?? "";
          if (now.includes("–")) plot?.setAttribute("aria-valuetext", now.split("–")[0] ?? "");
          else observer.takeRecords();
        }).observe(root, { subtree: true, attributeFilter: ["aria-valuetext"] });
      }),
      because: "begin and end",
    },
  },
  links: {
    "a link says the name alone": {
      component: meddled("BarChart", (root) => {
        for (const link of root.querySelectorAll('[data-livery="bar-chart.link"]')) {
          const name = link.getAttribute("aria-label") ?? "";
          link.setAttribute("aria-label", name.split(",")[0] ?? "");
        }
      }),
      because: "what link 1 is called",
    },
    "a link lies under the bars": {
      component: meddled("BarChart", (root) => {
        for (const link of all(root, "link")) link.style.zIndex = "-1";
      }),
      because: "what lies over a bar",
    },
    "the amount is read twice": {
      component: meddled("BarChart", (root) => {
        for (const amount of all(root, "amount")) amount.removeAttribute("aria-hidden");
      }),
      because: "words that are read twice",
    },
    "the table leads nowhere": {
      component: spoiled("BarChart", (root) => {
        for (const link of all(root, "table")[0]?.querySelectorAll("a") ?? []) {
          link.removeAttribute("href");
        }
      }),
      because: "links in the table",
    },
  },
  "keyboard to links": {
    "every link is a stop": {
      component: meddled("BarChart", (root) => {
        for (const link of all(root, "link")) link.tabIndex = 0;
      }),
      because: "the entry that Tab goes to, time",
    },
    "the arrows do nothing": {
      component: deaf("BarChart", "keydown"),
      because: "after Home and an arrow",
    },
  },
  pointer: {
    "it does nothing for a pointer": {
      component: deaf("BarChart", "pointermove"),
      because: "readings",
    },
  },
});
