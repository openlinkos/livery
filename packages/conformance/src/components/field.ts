import { type FieldProps, field, textInput } from "@openlinkos/livery-spec";
import { type ComponentType, createElement, type ReactNode } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount } from "../mount.ts";
import { baseProps, defineSuite } from "../suite.ts";
import type { ConformanceTarget } from "../target.ts";

const input = () => getPart(textInput, "control");

export const fieldSuite = defineSuite(field, {
  base: ({ TextInput }): FieldProps => ({ label: "Name", children: createElement(TextInput, {}) }),
  samples: { help: "As it appears in lists.", error: "Enter a name." },
  checks: {
    label: {
      requires: "names its control, and leads to it when the label is pressed",
      async run(target) {
        await mount(target, "Field", props(target));
        expect(input()).toHaveAccessibleName("Name");
        await userEvent.click(getPart(field, "label"));
        expect(document.activeElement, "focus after a press on the label").toBe(input());
      },
    },
    description: {
      requires: "describes its control with the help and with the error, both at once",
      async run(target) {
        const help = "As it appears in lists.";
        const error = "Enter a name.";
        await mount(target, "Field", { ...props(target), help, error });
        expect(input()).toHaveAccessibleDescription(expect.stringContaining(help));
        expect(input()).toHaveAccessibleDescription(expect.stringContaining(error));
      },
    },
    error: {
      requires: "marks its control as wrong while there is an error, and only then",
      async run(target) {
        const { update } = await mount(target, "Field", {
          ...props(target),
          error: "Enter a name.",
        });
        expect(input().getAttribute("aria-invalid")).toBe("true");
        await update(props(target));
        expect(input().getAttribute("aria-invalid"), "without an error").not.toBe("true");
      },
    },
    beside: {
      requires:
        "has its control at the height of the one beside it in a `Grid`, whatever stands above and below the two",
      async run(target) {
        const help = "As it appears in lists.";
        const heights = async (one: object, other: object) => {
          await mount(
            target,
            "Field",
            { ...props(target), ...one },
            {
              around: (element, { Field, Grid }) =>
                createElement(
                  "div",
                  { style: { inlineSize: 720 } },
                  createElement(
                    Grid as ComponentType<{ readonly columns: "2"; readonly children?: ReactNode }>,
                    { columns: "2" },
                    element,
                    createElement(Field, { ...props(target), ...other }),
                    createElement(Field, props(target)),
                  ),
                ),
            },
          );
          const tops = findParts(textInput, "control").map((one) => one.getBoundingClientRect());
          const [first, second, third] = tops;
          expect(first?.top, "the control beside it").toBeCloseTo(second?.top ?? 0, 0);
          expect(third?.top, "the control in the next line").toBeGreaterThan(second?.bottom ?? 0);
        };
        await heights({}, { help });
        await heights({ help, error: "Enter a name." }, {});
      },
    },
    line: {
      requires: "has its label on the line of the control when it stands beside it",
      async run(target) {
        await mount(target, "Field", {
          ...props(target),
          labelPosition: "beside",
          help: "As it appears in lists.",
        });
        const middle = (element: HTMLElement) => {
          const { top, height } = element.getBoundingClientRect();
          return top + height / 2;
        };
        const apart = Math.abs(middle(getPart(field, "label")) - middle(input()));
        expect(apart, "pixels between the middles").toBeLessThan(4);
      },
    },
    required: {
      requires: "tells its control that an answer is required",
      async run(target) {
        await mount(target, "Field", { ...props(target), required: true });
        expect(input()).toBeRequired();
        expect(input(), "the mark is not part of the name").toHaveAccessibleName("Name");
        await mount(target, "Field", props(target));
        expect(input()).not.toBeRequired();
      },
    },
  },
});

function props(target: ConformanceTarget): FieldProps {
  return baseProps(fieldSuite, target) as unknown as FieldProps;
}
