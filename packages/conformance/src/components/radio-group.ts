import { type RadioGroupProps, radioGroup } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount } from "../mount.ts";
import { choiceChecks } from "../shared/choices.ts";
import { controlChecks, fieldStates } from "../shared/controls.ts";
import { slidesCheck } from "../shared/moves.ts";
import { defineSuite } from "../suite.ts";

const items = [
  { id: "stop", label: "Stop the run", description: "What it has done stays.", icon: "stop" },
  { id: "wait", label: "Wait", description: "It goes on when a machine is free." },
  { id: "move", label: "Move it", description: "No other machine is up.", disabled: true },
] as const satisfies RadioGroupProps["items"];
const base = { label: "When the machine is needed", items };

const picked = () =>
  findParts(radioGroup, "ring").flatMap((ring, index) =>
    ring.ariaChecked === "true" ? [items[index]?.id] : [],
  );

const plain = {
  props: {
    items: [
      { id: "wait", label: "Wait" },
      { id: "stop", label: "Stop" },
    ],
  },
};

export const radioGroupSuite = defineSuite(radioGroup, {
  base,
  samples: { value: "wait", defaultValue: "stop" },
  reach: {
    ...fieldStates,
    label: {},
    icon: {},
    description: {},
    checked: { props: { defaultValue: "wait" } },
    disabled: {},
  },
  without: { icon: plain, description: plain, label: { props: { items: [] } } },
  checks: {
    slides: slidesCheck(radioGroup, {
      part: "option",
      from: { ...base, value: "stop" },
      to: { ...base, value: "wait" },
    }),
    ...controlChecks(radioGroup, {
      base,
      filled: { defaultValue: "wait" },
      sends: ["wait"],
      named: () => getPart(radioGroup, "root"),
    }),
    ...choiceChecks(radioGroup, "ring", { label: "Plan", ids: ["a", "b", "c"] }),
    words: {
      requires:
        "names every option by its label, describes it, and is picked with a press on either",
      async run(target) {
        await mount(target, "RadioGroup", base);
        const [first] = findParts(radioGroup, "ring");
        expect(first, "the first option").toHaveAccessibleName("Stop the run");
        expect(first, "the first option").toHaveAccessibleDescription("What it has done stays.");
        await userEvent.click(findParts(radioGroup, "label")[1] as HTMLElement);
        expect(picked(), "after a press on a label").toEqual(["wait"]);
        // The label lies over it.
        const [description] = findParts(radioGroup, "description");
        await userEvent.click(description as HTMLElement, { force: true });
        expect(picked(), "after a press on a description").toEqual(["stop"]);
      },
    },
    nothing: {
      requires: "can start with nothing picked, and Tab then leads to the first option",
      async run(target) {
        await mount(target, "RadioGroup", base);
        expect(picked()).toEqual([]);
        await userEvent.tab();
        expect(document.activeElement, "focus after Tab").toBe(findParts(radioGroup, "ring")[0]);
        expect(picked(), "after Tab").toEqual([]);
        await userEvent.keyboard(" ");
        expect(picked(), "after Space").toEqual(["stop"]);
      },
    },
  },
});
