import { progress } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { getPart, mount, settled } from "../mount.ts";
import { gaugeChecks } from "../shared/gauge.ts";
import { defineSuite } from "../suite.ts";

const base = { label: "Backup of db-primary", value: 48, max: 64 };

export const progressSuite = defineSuite(progress, {
  base,
  apart: { measure: { props: { unit: "EUR" } } },
  samples: { status: "danger" },
  without: { fill: { props: { value: 0 } } },
  checks: {
    ...gaugeChecks(progress, { base: { label: base.label }, role: "progressbar" }),
    unknown: {
      requires:
        "says in words that it is under way while it is not known how far, and does not look like a part of the track",
      async run(target) {
        await mount(target, "Progress", { ...base, value: null });
        await settled();
        const root = getPart(progress, "root");
        expect(root.hasAttribute("aria-valuenow"), "aria-valuenow").toBe(false);
        const words = root.getAttribute("aria-valuetext") ?? "";
        expect(words, "what is said").toMatch(/^\D*\w\D*$/);
        expect(getPart(progress, "value").textContent, "what is shown").toBe(words);
        const [fill, track] = (["fill", "track"] as const).map(
          (part) => getPart(progress, part).getBoundingClientRect().width,
        );
        expect(fill, "length of the fill").toBeCloseTo(track ?? 0, 0);
      },
    },
    advance: {
      requires: "stays the same element while it goes on, so that a screen reader follows it",
      async run(target) {
        const { update } = await mount(target, "Progress", { ...base, value: null });
        const root = getPart(progress, "root");
        await update({ ...base, value: 1 });
        await update({ ...base, value: 64 });
        expect(getPart(progress, "root"), "the element").toBe(root);
        expect(root.getAttribute("aria-valuenow"), "aria-valuenow at the end").toBe("64");
      },
    },
  },
});
