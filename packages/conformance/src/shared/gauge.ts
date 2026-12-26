import type { ComponentDefinition } from "@openlinkos/livery-spec";
import { vocabulary } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { type AnyProps, findParts, getPart, mount, settled } from "../mount.ts";
import type { Check } from "../target.ts";
import { movesCheck } from "./moves.ts";

const plain = (text: string | null | undefined) => (text ?? "").replaceAll(/\s+/g, " ").trim();

/** What `Meter` and `Progress` both have to do. */
export function gaugeChecks(
  definition: ComponentDefinition,
  { base, role }: { readonly base: AnyProps; readonly role: "meter" | "progressbar" },
): Readonly<Record<string, Omit<Check, "id">>> {
  const { name } = definition;
  const root = () => getPart(definition, "root");
  const said = () => plain(root().getAttribute("aria-valuetext"));
  const shown = () => plain(getPart(definition, "value").textContent);
  const width = (part: string) => getPart(definition, part).getBoundingClientRect().width;
  return {
    resize: movesCheck(definition, {
      requires: "says how long the bar was before its figure changed",
      part: "fill",
      from: { ...base, value: 16 },
      to: { ...base, value: 48 },
      sign: "data-moving",
      gives: ["move-x", "scale-x"],
    }),
    semantics: {
      requires: `is a ${role} with a name, its figures, and the description, wherever the label is`,
      async run(target) {
        for (const labelPosition of ["above", "hidden"]) {
          await mount(target, name, {
            ...base,
            value: 48,
            max: 64,
            labelPosition,
            description: "More to know",
          });
          expect(root(), labelPosition).toHaveRole(role);
          expect(root(), labelPosition).toHaveAccessibleName(String(base.label));
          expect(root(), labelPosition).toHaveAccessibleDescription("More to know");
          const figures = ["min", "now", "max"].map((key) =>
            root().getAttribute(`aria-value${key}`),
          );
          expect(figures, "aria-valuemin, now and max").toEqual(["0", "48", "64"]);
        }
      },
    },
    figures: {
      requires: "writes the figure and what it can reach as they are read, and says the same",
      async run(target) {
        for (const [props, text] of [
          [{ value: 42 }, "42%"],
          [{ value: 99.996 }, "99.99%"],
          [{ value: 3, max: 12, unit: "files" }, "3 of 12 files"],
          [{ value: 38.4e9, max: 64e9, measure: "bytes" }, "38.4 GB of 64 GB"],
          [{ value: 5400, max: 7200, measure: "seconds" }, "1.5 hr of 2 hr"],
          [{ value: 72, max: 80, measure: "percent" }, "72% of 80%"],
          [{ value: 0, max: 12 }, "0 of 12"],
        ] as const) {
          await mount(target, name, { ...base, ...props });
          expect(shown(), `shown for ${JSON.stringify(props)}`).toBe(text);
          expect(said(), `said for ${JSON.stringify(props)}`).toBe(text);
        }
      },
    },
    length: {
      requires: "fills as much of the track as the value is of what it can reach, and never more",
      async run(target) {
        for (const [value, max, share] of [
          [16, 64, 0.25],
          [64, 64, 1],
          [70, 64, 1],
          [30, undefined, 0.3],
        ] as const) {
          await mount(target, name, { ...base, value, max });
          await settled();
          const filled = width("fill") / width("track");
          expect(filled, `share for ${value} of ${max}`).toBeCloseTo(share, 1);
        }
        await mount(target, name, { ...base, value: 0, max: 64 });
        expect(findParts(definition, "fill"), "fill for nothing").toHaveLength(0);
        // More than there can be is still said as it is.
        await mount(target, name, { ...base, value: 70, max: 64 });
        expect(shown(), "more than the limit").toBe("70 of 64");
      },
    },
    status: {
      requires: "shows a status with a mark and says it in words, not in colour alone",
      async run(target) {
        const words = new Set<string>();
        const marks = new Set<string>();
        for (const status of Object.keys(vocabulary.status.values)) {
          await mount(target, name, { ...base, value: 42, status });
          words.add(said());
          marks.add(getPart(definition, "mark").innerHTML);
        }
        expect(words.size, "statuses that sound different").toBe(5);
        expect(marks.size, "marks that look different").toBe(5);
      },
    },
  };
}
