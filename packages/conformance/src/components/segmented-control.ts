import { type SegmentedControlProps, segmentedControl } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { findParts, getPart, mount } from "../mount.ts";
import { choiceChecks } from "../shared/choices.ts";
import { controlChecks, fieldStates, sentBy } from "../shared/controls.ts";
import { slidesCheck } from "../shared/moves.ts";
import { defineSuite } from "../suite.ts";

const items = [
  { id: "all", label: "All", icon: "chart", count: 1240 },
  { id: "failed", label: "Failed", icon: "danger", count: 3 },
  { id: "old", label: "Archived", icon: "archive", disabled: true },
] as const satisfies SegmentedControlProps["items"];
const base = { label: "Runs", items };

const options = () => findParts(segmentedControl, "option");
const picked = () => options().map(({ ariaChecked }) => ariaChecked === "true");

const plain = {
  props: {
    items: [
      { id: "all", label: "All" },
      { id: "failed", label: "Failed" },
    ],
  },
};

export const segmentedControlSuite = defineSuite(segmentedControl, {
  base,
  samples: { value: "failed", defaultValue: "failed" },
  reach: { ...fieldStates, label: {}, icon: {}, count: {}, checked: {}, disabled: {} },
  without: { icon: plain, count: plain, label: { props: { items: [] } } },
  checks: {
    slides: slidesCheck(segmentedControl, {
      part: "option",
      from: { ...base, value: "all" },
      to: { ...base, value: "failed" },
    }),
    ...controlChecks(segmentedControl, {
      base,
      filled: { defaultValue: "failed" },
      sends: ["failed"],
      named: () => getPart(segmentedControl, "root"),
    }),
    ...choiceChecks(segmentedControl, "option", { label: "Plan", ids: ["a", "b", "c"] }),
    words: {
      requires:
        "names every option by its label and count, and writes the count as the language does",
      async run(target) {
        await mount(target, "SegmentedControl", base);
        const [all, failed] = options();
        expect(all, "the first option").toHaveAccessibleName(/^All\s+1,240$/);
        expect(failed, "the second option").toHaveAccessibleName(/^Failed\s+3$/);
      },
    },
    start: {
      requires: "always has one picked: the first that can be, when the project names none",
      async run(target) {
        await mount(target, "SegmentedControl", base);
        expect(picked(), "without a value").toEqual([true, false, false]);
        expect(await sentBy(target, "SegmentedControl", { ...base, name: "sent" })).toEqual([
          ["sent", "all"],
        ]);
        const [first, ...others] = items;
        const list = [{ ...first, disabled: true }, ...others];
        await mount(target, "SegmentedControl", { ...base, items: list });
        expect(picked(), "when the first is not available").toEqual([false, true, false]);
      },
    },
  },
});
