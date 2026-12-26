import { statusBadge } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { getPart, mount } from "../mount.ts";
import { movesCheck } from "../shared/moves.ts";
import { defineSuite } from "../suite.ts";

const base = { status: "success", label: "Up" } as const;

export const statusBadgeSuite = defineSuite(statusBadge, {
  base,
  checks: {
    change: movesCheck(statusBadge, {
      requires: "says that it has another status than before",
      part: "root",
      from: base,
      to: { status: "danger", label: "Down" },
      sign: "data-changing",
    }),
    words: {
      requires: "says the condition in its words, once, and hides the mark",
      async run(target) {
        await mount(target, "StatusBadge", base);
        expect(getPart(statusBadge, "root").textContent, "what is read").toBe(base.label);
        expect(getPart(statusBadge, "mark").getAttribute("aria-hidden"), "mark").toBe("true");
      },
    },
    marks: {
      requires: "has a mark of another shape for every status, not only of another colour",
      async run(target) {
        const seen = new Map<string, string>();
        for (const status of Object.keys(statusBadge.props.status.values)) {
          await mount(target, "StatusBadge", { ...base, status });
          const { innerHTML } = getPart(statusBadge, "mark");
          expect(seen.get(innerHTML), `the status with the same mark as "${status}"`).toBe(
            undefined,
          );
          seen.set(innerHTML, status);
        }
      },
    },
  },
});
