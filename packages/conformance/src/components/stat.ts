import { stat } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { getPart, mount } from "../mount.ts";
import { movesCheck } from "../shared/moves.ts";
import { spoken } from "../shared/spoken.ts";
import { defineSuite } from "../suite.ts";

const base = { label: "Response time", value: 414, reference: "Last 24 hours" };

/** What is read of a part. */
const read = (part: keyof (typeof stat)["parts"]) => spoken(getPart(stat, part));

export const statSuite = defineSuite(stat, {
  base,
  apart: { measure: { props: { unit: "EUR" } } },
  samples: { status: "warning", previous: 380, trend: [380, 402, 395, 414] },
  reach: { unit: { props: { unit: "ms" } } },
  checks: {
    count: movesCheck(stat, {
      requires: "has an element for every digit that becomes another one, with both digits",
      part: "figure",
      from: base,
      to: { ...base, value: 398 },
      sign: "data-digit",
      gives: ["from", "to", "index"],
    }),
    semantics: {
      requires:
        "is a group named by its label, with the figure, its unit and the reference as text",
      async run(target) {
        await mount(target, "Stat", { ...base, unit: "ms" });
        expect(getPart(stat, "root")).toHaveRole("group");
        expect(getPart(stat, "root")).toHaveAccessibleName("Response time");
        expect(read("figure")).toBe("414 ms");
        expect(read("reference")).toBe("Last 24 hours");
      },
    },
    figures: {
      requires: "writes the figure as it is read, with the unit of what is measured",
      async run(target) {
        for (const [measure, value, text] of [
          ["number", 1_284_332, "1,284,332"],
          ["percent", 99.996, "99.99%"],
          ["bytes", 1_536_000_000, "1.54 GB"],
          ["seconds", 0.414, "414 ms"],
        ] as const) {
          await mount(target, "Stat", { ...base, value, measure });
          expect(read("figure"), measure).toBe(text);
        }
        await mount(target, "Stat", { ...base, value: 129.99, unit: "€" });
        expect(read("figure"), "a plain number with decimals").toBe("129.99 €");
      },
    },
    zero: {
      requires: "tells a figure of zero from one that is not known",
      async run(target) {
        await mount(target, "Stat", { ...base, value: 0 });
        expect(read("figure"), "zero").toBe("0");
        await mount(target, "Stat", { ...base, value: null });
        expect(read("figure"), "not known").toBe("not known");
      },
    },
    change: {
      requires:
        "says by how much the figure changed and in which direction, in words, in points for a percentage",
      async run(target) {
        for (const [value, previous, measure, text] of [
          [414, 380, "number", "8.9% more"],
          [200, 400, "number", "50% less"],
          [99.5, 99.9, "percent", "0.4 points less"],
          [7, 7, "number", "No change"],
        ] as const) {
          await mount(target, "Stat", { ...base, value, previous, measure });
          expect(read("change"), `${previous} to ${value}`).toBe(text);
        }
      },
    },
    status: {
      requires: "says the status in words, not in colour alone",
      async run(target) {
        const said = new Set<string>();
        for (const status of Object.keys(stat.props.status.values)) {
          await mount(target, "Stat", { ...base, status });
          said.add(read("mark"));
        }
        expect(said.has(""), "a status without words").toBe(false);
        expect(said.size, "statuses that sound different").toBe(5);
      },
    },
    loading: {
      requires: "keeps an old figure while a new one is loaded, and says that it is being loaded",
      async run(target) {
        await mount(target, "Stat", { ...base, busy: true });
        expect(getPart(stat, "root").getAttribute("aria-busy")).toBe("true");
        expect(read("figure"), "old figure").toBe("414");
        await mount(target, "Stat", { ...base, value: null, busy: true });
        expect(read("figure"), "a figure without a value").toBe("");
        expect(read("reference"), "what is already known").toBe("Last 24 hours");
      },
    },
    address: {
      requires: "leads to the details from its label, so that the link has a name",
      async run(target) {
        await mount(target, "Stat", { ...base, href: "#details" });
        const links = getPart(stat, "root").querySelectorAll("a");
        expect(links).toHaveLength(1);
        expect(links[0]).toHaveAccessibleName("Response time");
        expect(links[0]?.getAttribute("href")).toBe("#details");
      },
    },
  },
});
