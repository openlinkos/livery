import "@openlinkos/livery/base.css";
import { LiveryProvider, NumberInput } from "@openlinkos/livery";
import { suites } from "@openlinkos/livery-conformance";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { meddled, noticesFlaws, spoiled, withProps } from "../flaws.tsx";
import { controlFlaws, lengthFlaws } from "../shared/controls.tsx";
import { emptiedFlaws } from "../shared/emptied.tsx";

type Change = (value: number | null) => void;

/** The two buttons, from the control. */
const buttons = (control: HTMLElement) =>
  control.closest('[data-livery="number-input"]')?.querySelectorAll("button") ?? [];

noticesFlaws(suites.numberInput, {
  length: lengthFlaws("NumberInput"),
  ...controlFlaws("NumberInput"),
  typing: {
    "it only gives the last one": {
      component: withProps("NumberInput", ({ onValueChange }) => ({
        onValueChange: undefined,
        onValueCommit: onValueChange,
      })),
      because: "what it gives",
    },
    "it takes nothing": {
      component: withProps("NumberInput", () => ({ readOnly: true })),
      because: "what it shows",
    },
  },
  emptied: emptiedFlaws("NumberInput"),
  controlled: {
    "it only starts with the value": {
      component: withProps("NumberInput", ({ value }) => ({
        value: undefined,
        defaultValue: value,
      })),
      because: "after an arrow key",
    },
  },
  exact: {
    "it rounds": {
      component: withProps("NumberInput", ({ value }) => ({
        value: Math.round((value as number) * 1000) / 1000,
      })),
      because: "0.000125",
    },
  },
  keys: {
    "it changes by one": {
      component: withProps("NumberInput", () => ({ step: 1 })),
      because: "after arrow keys",
    },
    "it does not know its ends": {
      component: withProps("NumberInput", () => ({ min: undefined, max: undefined })),
      because: "after End and Home",
    },
  },
  buttons: {
    "they have no name": {
      component: meddled("NumberInput", (control) => {
        for (const button of buttons(control)) button.removeAttribute("aria-label");
      }),
      because: "accessible name",
    },
    "they do nothing": {
      component: withProps("NumberInput", () => ({ step: 0 })),
      because: "after a press",
    },
    "Tab stops at them": {
      component: spoiled("NumberInput", (control) => {
        for (const button of buttons(control)) if (button.tabIndex < 0) button.tabIndex = 0;
      }),
      because: "focus after Tab",
    },
    "they go on for ever": {
      component: withProps("NumberInput", () => ({ max: undefined })),
      because: "at the end",
    },
  },
  range: {
    "it corrects the number": {
      component: withProps("NumberInput", ({ onValueChange, max }) => ({
        onValueChange: (value: number) => (onValueChange as Change)(Math.min(value, max as number)),
      })),
      because: "what it gives",
    },
  },
  unit: {
    "it is only shown": {
      component: spoiled("NumberInput", (control) => control.removeAttribute("aria-describedby")),
      because: "description",
    },
  },
  unavailable: {
    "it can be used when disabled": {
      component: withProps("NumberInput", () => ({ disabled: false })),
      because: "disabled",
    },
    "it can be changed when read-only": {
      component: withProps("NumberInput", () => ({ readOnly: false })),
      because: "after an arrow key when read-only",
    },
  },
});

test("a number is written and read the way the language does", async () => {
  const given: (number | null)[] = [];
  await render(
    <LiveryProvider locale="de">
      <NumberInput label="Anteil" defaultValue={2.5} onValueChange={(value) => given.push(value)} />
    </LiveryProvider>,
  );
  const input = page.getByRole("textbox", { name: "Anteil" });
  await expect.element(input).toHaveValue("2,5");
  await userEvent.fill(input, "3,25");
  expect(given.at(-1)).toBe(3.25);
});
