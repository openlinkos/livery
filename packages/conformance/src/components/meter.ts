import { meter } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { findParts, getPart, mount } from "../mount.ts";
import { gaugeChecks } from "../shared/gauge.ts";
import { defineSuite } from "../suite.ts";

const base = { label: "Disk of db-primary", value: 48, max: 64 };

const said = () => getPart(meter, "root").getAttribute("aria-valuetext") ?? "";

export const meterSuite = defineSuite(meter, {
  base,
  apart: { measure: { props: { unit: "EUR" } } },
  samples: { status: "warning" },
  without: { value: { props: { value: null, busy: true } } },
  checks: {
    ...gaugeChecks(meter, { base: { label: base.label }, role: "meter" }),
    unknown: {
      requires: "tells a figure of zero from one that is not known",
      async run(target) {
        await mount(target, "Meter", { ...base, value: 0 });
        expect(said(), "zero").toMatch(/^0/);
        await mount(target, "Meter", { ...base, value: null });
        expect(said(), "not known").not.toMatch(/\d/);
        expect(getPart(meter, "value").textContent, "shown when not known").toMatch(/\w/);
        expect(findParts(meter, "fill"), "fill when not known").toHaveLength(0);
      },
    },
    limit: {
      requires: "does not say that the limit is reached before it is, nor when it is passed",
      async run(target) {
        for (const [props, wanted] of [
          [{ value: 99.996, max: 100, unit: "GB" }, "99.99 of 100 GB"],
          [{ value: 249.7e9, max: 250e9, measure: "bytes" }, "249.7 GB of 250 GB"],
          [{ value: 250.2e9, max: 250e9, measure: "bytes" }, "250.2 GB of 250 GB"],
          [{ value: 250e9, max: 250e9, measure: "bytes" }, "250 GB of 250 GB"],
        ] as const) {
          await mount(target, "Meter", { label: base.label, ...props });
          expect(said().replaceAll(/\s/g, " "), JSON.stringify(props)).toBe(wanted);
        }
      },
    },
    loading: {
      requires: "keeps an old figure while a new one is loaded, and says that it is being loaded",
      async run(target) {
        await mount(target, "Meter", { ...base, busy: true });
        expect(getPart(meter, "root").getAttribute("aria-busy"), "aria-busy").toBe("true");
        expect(getPart(meter, "value").textContent, "old figure").toContain("48");
        const old = said();
        await mount(target, "Meter", { ...base, value: null, busy: true });
        expect(findParts(meter, "value"), "figures before the first one").toHaveLength(0);
        expect(said(), "said before the first figure").toMatch(/\w/);
        await mount(target, "Meter", { ...base, stale: true });
        expect(said().length, "said about an old figure").toBeGreaterThan(old.length);
      },
    },
  },
});
