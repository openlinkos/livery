import "@openlinkos/livery/base.css";
import { DurationInput, LiveryProvider } from "@openlinkos/livery";
import { suites } from "@openlinkos/livery-conformance";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { noticesFlaws, spoiled, withProps } from "../flaws.tsx";
import { controlFlaws, lengthFlaws } from "../shared/controls.tsx";
import { emptiedFlaws } from "../shared/emptied.tsx";

type Change = (value: number | null) => void;

/** Gives something else than the seconds. */
const giving = (change: (value: number | null) => number | null) =>
  withProps("DurationInput", ({ onValueChange }) => ({
    onValueChange: (value: number | null) => (onValueChange as Change)(change(value)),
  }));

noticesFlaws(suites.durationInput, {
  length: lengthFlaws("DurationInput"),
  ...controlFlaws("DurationInput"),
  unit: {
    "it always shows minutes": {
      component: withProps("DurationInput", () => ({ precision: "minute", max: 60 })),
      because: "90 seconds",
    },
  },
  typing: {
    "it gives minutes": {
      component: giving((value) => value && value / 60),
      because: "what it gives",
    },
    "it takes nothing": {
      component: withProps("DurationInput", () => ({ readOnly: true })),
      because: "what it gives",
    },
  },
  emptied: emptiedFlaws("DurationInput"),
  picking: {
    "it gives the old length": {
      component: giving(() => 300),
      because: "what it gives",
    },
  },
  empty: {
    "it gives a length although nothing is typed": {
      component: withProps("DurationInput", () => ({ defaultValue: 120 })),
      because: "after picking a unit",
    },
  },
  units: {
    "it offers units that are too long": {
      component: withProps("DurationInput", () => ({ max: undefined })),
      because: "days on",
    },
    "it offers units that are too short": {
      component: withProps("DurationInput", () => ({ precision: "second" })),
      because: "seconds on",
    },
  },
  keys: {
    "it does not know its end": {
      component: withProps("DurationInput", () => ({ max: undefined })),
      because: "180",
    },
  },
  controlled: {
    "it only starts with the value": {
      component: withProps("DurationInput", ({ value }) => ({
        value: undefined,
        defaultValue: value,
      })),
      because: "after an arrow key",
    },
  },
  names: {
    "the unit is only shown": {
      component: spoiled("DurationInput", (control) => control.removeAttribute("aria-describedby")),
      because: "description",
    },
  },
  unavailable: {
    "it can be used when disabled": {
      component: withProps("DurationInput", () => ({ disabled: false })),
      because: "disabled",
    },
    "it can be changed when read-only": {
      component: withProps("DurationInput", () => ({ readOnly: false })),
      because: "after an arrow key when read-only",
    },
  },
});

test("the units are in the language of the interface", async () => {
  await render(
    <LiveryProvider locale="zh-CN">
      <DurationInput label="检查间隔" defaultValue={300} />
    </LiveryProvider>,
  );
  await expect.element(page.getByRole("combobox", { name: "单位" })).toHaveTextContent("分钟");
});
