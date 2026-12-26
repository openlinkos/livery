import { barChart } from "@openlinkos/livery-spec";
import { createElement, Fragment, type ReactElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount, settled } from "../mount.ts";
import { chartChecks, chartReach } from "../shared/chart.ts";
import { defineSuite } from "../suite.ts";
import { poll } from "../wait.ts";

const amounts = [
  { name: "checkout", people: 312, agents: 104 },
  { name: "tracking", people: 230, agents: 0 },
  { name: "billing", people: 85, agents: 46 },
  { name: "registry", people: 21, agents: 53 },
];

// Every entry has a name and a moment, so that the same ones do for both kinds of axis.
const items = amounts.map(({ name, people, agents }, index) => ({
  id: name,
  label: name,
  start: `2026-03-01T1${index}:00:00Z`,
  value: people,
  values: { people, agents },
}));

const series = [
  { id: "people", label: "People" },
  { id: "agents", label: "Agents" },
];

const base = { label: "Sessions", items };
const divided = { ...base, series };

/** All but the last one lead somewhere. */
const leading = items.map((item, index) =>
  index < 3 ? { ...item, href: `/services/${item.id}` } : item,
);
const links = () => findParts(barChart, "link");
/** The address of the link that is pressed, which is then not followed. */
function followed() {
  const addresses: (string | null | undefined)[] = [];
  const hear = (event: Event) => {
    const link = event.target instanceof Element ? event.target.closest("a") : null;
    if (!link) return;
    event.preventDefault();
    addresses.push(link.getAttribute("href"));
  };
  document.addEventListener("click", hear);
  return { addresses, stop: () => document.removeEventListener("click", hear) };
}

const box = (element: Element | undefined) => element?.getBoundingClientRect() ?? new DOMRect();
const bars = () => findParts(barChart, "bar");

export const barChartSuite = defineSuite(barChart, {
  base,
  apart: { measure: { props: { unit: "EUR" } }, figures: { props: { series } } },
  samples: { series },
  reach: {
    ...chartReach(barChart, { items: [] }),
    mark: {
      props: { series },
      act: async () => {
        await userEvent.hover(getPart(barChart, "plot"));
        await poll(() => findParts(barChart, "tooltip").length).toBe(1);
      },
    },
    unit: { props: { unit: "sessions", axis: "time" } },
    times: { props: { axis: "time" } },
    link: { props: { items: leading } },
  },
  checks: {
    ...chartChecks(barChart, {
      base: divided,
      empty: { ...divided, items: [] },
      first: ["checkout", "312", "104"],
      last: ["registry", "21", "53"],
      names: ["People", "Agents"],
      length: 4,
    }),
    figures: {
      requires: "keeps the digits of an amount, on the chart and in what is read of it",
      async run(target) {
        await mount(target, "BarChart", {
          label: "Costs",
          items: [
            { id: "storage", label: "Storage", value: 129.99 },
            { id: "traffic", label: "Traffic", value: 1234.56 },
          ],
          unit: "€",
        });
        const text = () => getPart(barChart, "root").textContent;
        for (const wanted of ["129.99", "1,234.56"]) expect(text(), wanted).toContain(wanted);
        expect(text(), "rounded").not.toMatch(/130|1,235/);
      },
    },
    lengths: {
      requires: "draws every bar from zero, as long as its amount, on either axis",
      async run(target) {
        for (const axis of ["names", "time"] as const) {
          await mount(target, "BarChart", { ...base, axis });
          await settled();
          const length = (index: number) => {
            const { width, height } = box(bars()[index]);
            return axis === "names" ? width : height;
          };
          expect(bars(), `bars with axis="${axis}"`).toHaveLength(4);
          expect(length(1) / length(0), `second to first bar, ${axis}`).toBeCloseTo(230 / 312, 1);
          expect(length(3) / length(0), `last to first bar, ${axis}`).toBeCloseTo(21 / 312, 1);
        }
      },
    },
    parts: {
      requires:
        "puts the parts of an entry on top of each other, and amounts to be compared beside each other",
      async run(target) {
        const lanes = () => {
          const [first, second] = bars().map(box);
          return Math.round((second?.top ?? 0) - (first?.top ?? 0));
        };
        await mount(target, "BarChart", { ...divided, figures: "parts" });
        await settled();
        expect(lanes(), "distance between two parts").toBe(0);
        expect(box(bars()[1]).left, "begin of the second part").toBeGreaterThanOrEqual(
          box(bars()[0]).right - 0.5,
        );
        const written = findParts(barChart, "amount").map(({ textContent }) => textContent);
        expect(written, "sums").toEqual(["416", "230", "131", "74"]);
        await mount(target, "BarChart", { ...divided, figures: "amounts" });
        await settled();
        expect(lanes(), "distance between two amounts").toBeGreaterThan(4);
      },
    },
    unknown: {
      requires: "tells an amount of zero from one that is not known",
      async run(target) {
        const some = [
          { id: "a", label: "a", value: 7 },
          { id: "b", label: "b", value: 0 },
          { id: "c", label: "c", value: null },
        ];
        await mount(target, "BarChart", { ...base, items: some });
        const written = findParts(barChart, "amount").map(({ textContent }) => textContent);
        expect(written).toEqual(["7", "0", "no data"]);
        expect(bars(), "bars").toHaveLength(1);
      },
    },
    below: {
      requires: "draws amounts below zero to the other side",
      async run(target) {
        const some = [
          { id: "in", label: "in", value: 40 },
          { id: "out", label: "out", value: -20 },
        ];
        await mount(target, "BarChart", { ...base, items: some });
        await settled();
        const [above, below] = bars().map(box);
        expect(below?.right, "where the bar below zero ends").toBeCloseTo(above?.left ?? 0, 0);
        expect((below?.width ?? 0) / (above?.width ?? 1), "its length").toBeCloseTo(0.5, 1);
      },
    },
    intervals: {
      requires: "reads an interval with its begin and its end",
      async run(target) {
        await mount(target, "BarChart", { ...base, axis: "time" });
        await settled();
        getPart(barChart, "plot").focus();
        await userEvent.keyboard("{Home}");
        const said = getPart(barChart, "plot").getAttribute("aria-valuetext") ?? "";
        const minutes = said.match(/\d:00/g) ?? [];
        expect(minutes, "begin and end").toHaveLength(2);
      },
    },
    links: {
      requires:
        "leads from an entry to what it counts, by a link that says its name and its amount, and from its name in the table",
      async run(target) {
        const pressed = followed();
        try {
          for (const axis of ["names", "time"] as const) {
            await mount(target, "BarChart", { ...base, axis, items: leading });
            await settled();
            expect(links(), `links with axis="${axis}"`).toHaveLength(3);
            for (const [index, link] of links().entries()) {
              expect(link, "the role").toHaveRole("link");
              const { name, people } = amounts[index] ?? { name: "", people: 0 };
              const wanted = axis === "names" ? `${name}, ${people}` : new RegExp(`, ${people}$`);
              expect(link, `what link ${index + 1} is called`).toHaveAccessibleName(wanted);
              const room = box(findParts(barChart, "entry")[index]);
              expect(box(link).width, "the width of a link").toBeCloseTo(room.width, 0);
              expect(box(link).height, "the height of a link").toBeCloseTo(room.height, 0);
            }
            // Where the bar is, and not only beside it.
            const { left, top, width, height } = box(bars()[1]);
            const hit = document.elementFromPoint(left + width / 2, top + height / 2);
            expect(hit && links().indexOf(hit as HTMLElement), "what lies over a bar").toBe(1);
            await userEvent.click(links()[1] as Element);
            expect(pressed.addresses.splice(0), "followed").toEqual(["/services/tracking"]);
          }
          await mount(target, "BarChart", { ...base, items: leading });
          const plot = getPart(barChart, "plot");
          expect(plot, "the plot").toHaveRole("list");
          expect(plot).toHaveAccessibleName("Sessions");
          // What is said by the link is not said again by the words that are seen.
          const texts = [...findParts(barChart, "name"), ...findParts(barChart, "amount")];
          const twice = texts.filter((text) => !text.closest('[aria-hidden="true"]'));
          expect(twice, "words that are read twice").toHaveLength(0);
          expect(findParts(barChart, "entry")[3], "an entry without a link").toHaveAccessibleName(
            "registry, 21",
          );

          await userEvent.click(getPart(barChart, "head").querySelector("button") as Element);
          const table = getPart(barChart, "table");
          const inTable = [...table.querySelectorAll("a")];
          expect(
            inTable.map((link) => `${link.textContent} ${link.getAttribute("href")}`),
            "links in the table",
          ).toEqual([
            "checkout /services/checkout",
            "tracking /services/tracking",
            "billing /services/billing",
          ]);
        } finally {
          pressed.stop();
        }
      },
    },
    "keyboard to links": {
      requires: "is one stop for Tab with links as well, and the same keys go from one to the next",
      async run(target) {
        const pressed = followed();
        // Something for Tab to go on to, so that it does not leave the page.
        const around = (tested: ReactElement) =>
          createElement(
            Fragment,
            null,
            tested,
            createElement("button", { type: "button" }, "After"),
          );
        try {
          for (const axis of ["names", "time"] as const) {
            await mount(target, "BarChart", { ...base, axis, items: leading }, { around });
            await settled();
            const entry = () =>
              findParts(barChart, "entry").findIndex((one) => one.contains(document.activeElement));
            const read = () => findParts(barChart, "heading").map(({ textContent }) => textContent);
            getPart(barChart, "head").querySelector("button")?.focus();
            await userEvent.tab();
            const first = axis === "names" ? 0 : 3;
            expect(entry(), `the entry that Tab goes to, ${axis}`).toBe(first);
            await poll(() => read().length, { message: "what is shown of it" }).toBe(1);
            await userEvent.keyboard("{Home}{ArrowRight}");
            expect(document.activeElement, "after Home and an arrow").toBe(links()[1]);
            if (axis === "names") {
              await poll(read, { message: "what is shown then" }).toEqual(["tracking"]);
            }
            await userEvent.keyboard("{Enter}");
            expect(pressed.addresses.splice(0), "followed").toEqual(["/services/tracking"]);
            await userEvent.keyboard("{End}");
            expect(entry(), "after End, where no link is").toBe(3);
            await userEvent.keyboard("{ArrowDown}");
            expect(entry(), "after the last").toBe(3);
            await userEvent.keyboard("{ArrowUp}");
            expect(document.activeElement, "after an arrow back").toBe(links()[2]);
            await userEvent.keyboard("{Escape}");
            await poll(() => read().length, { message: "cards after Escape" }).toBe(0);
            expect(document.activeElement, "the focus after Escape").toBe(links()[2]);
            await userEvent.tab();
            expect(document.activeElement?.textContent, "the focus after another Tab").toBe(
              "After",
            );
          }
        } finally {
          pressed.stop();
        }
      },
    },
    pointer: {
      requires: "reads the entry nearest to the pointer",
      async run(target) {
        for (const axis of ["names", "time"] as const) {
          await mount(target, "BarChart", { ...base, axis });
          await settled();
          await userEvent.hover(findParts(barChart, "entry")[2] as Element);
          await poll(() => findParts(barChart, "reading").map(({ textContent }) => textContent), {
            message: `readings, ${axis}`,
          }).toEqual(["85"]);
        }
      },
    },
  },
});
