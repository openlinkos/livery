import "@openlinkos/livery/base.css";
import { TimeRangeInput } from "@openlinkos/livery";
import { suites } from "@openlinkos/livery-conformance";
import type { TimeRangeInputProps } from "@openlinkos/livery-spec";
import { noticesFlaws, spoiled, withProps } from "../flaws.tsx";
import { lengthFlaws } from "../shared/controls.tsx";

const name = "TimeRangeInput";

/** Takes an attribute away wherever a part has it. */
const without = (part: string, attribute: string) =>
  spoiled(name, () => {
    for (const element of document.querySelectorAll(`[data-livery="time-range-input.${part}"]`)) {
      if (element.hasAttribute(attribute)) element.removeAttribute(attribute);
    }
  });

type Change = (value: string | null) => void;
/** Changes what it gives. */
const giving = (change: (value: string | null) => string | null) =>
  withProps(name, ({ onValueChange }) => ({
    onValueChange: (value: string | null) => (onValueChange as Change)(change(value)),
  }));

const stop = (event: Event) => event.stopImmediatePropagation();

noticesFlaws(suites.timeRangeInput, {
  length: lengthFlaws("TimeRangeInput"),
  semantics: {
    "it does not say what it is": { component: without("control", "role"), because: "combobox" },
    "its ends have no names": {
      component: without("frame", "aria-labelledby"),
      because: "accessible name",
    },
  },
  field: {
    "it does not say that it is wrong": {
      component: without("control", "aria-invalid"),
      because: "aria-invalid",
    },
    "it does not say that it is needed": {
      component: without("control", "aria-required"),
      because: "aria-required",
    },
  },
  words: {
    "it shows the value as it is written": {
      component: spoiled(name, () => {
        const value = document.querySelector('[data-livery="time-range-input.value"]');
        if (value && value.textContent !== "PT1H") value.textContent = "PT1H";
      }),
      because: "PT1H",
    },
    "it asks for a choice where any time will do": {
      component: withProps(name, () => ({ placeholder: undefined })),
      because: "for null",
    },
  },
  ready: {
    "it does not know which choice is the value": {
      component: without("option", "aria-pressed"),
      because: "focus at first",
    },
    "it turns a length into moments": {
      component: giving(() => "2026-03-01T08:00:00Z/2026-03-02T08:00:00Z"),
      because: "what it gives",
    },
  },
  typed: {
    "it gives the ends without their times": {
      component: giving((value) => (value ?? "").replaceAll(/T[\d:]+Z/g, "")),
      because: "what it gives",
    },
  },
  days: {
    "it leaves the last day out": {
      component: giving((value) => {
        const [start, end = ""] = (value ?? "").split("/");
        const before = new Date(Date.parse(end) - 86_400_000).toISOString().replace(".000Z", "Z");
        return `${start}/${before}`;
      }),
      because: "what it gives",
    },
  },
  wrong: {
    "it has no limits": {
      component: withProps(name, () => ({ min: undefined, max: undefined })),
      because: 'no part "error"',
    },
    "it says it without a word to those who cannot see it": {
      component: without("error", "role"),
      because: "alert",
    },
  },
  leaving: {
    "it takes the usual choice when it is left": {
      component: withProps(name, ({ onValueChange }) => ({
        onValueChange: () => (onValueChange as Change)("PT24H"),
      })),
      because: "after Clear",
    },
    "it can always be cleared": {
      component: withProps(name, () => ({ clearable: true })),
      because: "Clear without `clearable`",
    },
  },
  controlled: {
    "it takes what is chosen": {
      component: withProps(name, ({ value }) => ({ value: undefined, defaultValue: value })),
      because: "after a choice",
    },
  },
  unavailable: {
    "it opens when read-only": {
      component: withProps(name, () => ({ readOnly: false })),
      because: "aria-readonly",
    },
    "it can be used when disabled": {
      component: withProps(name, () => ({ disabled: false })),
      because: "when disabled",
    },
  },
  form: {
    "it has no name in the form": {
      component: withProps(name, () => ({ name: undefined })),
      because: "disabled: false",
    },
    "it stays as it is when the form is reset": {
      component: (props: TimeRangeInputProps) => (
        <div ref={(place) => place?.closest("form")?.addEventListener("reset", stop, true)}>
          <TimeRangeInput {...props} />
        </div>
      ),
      because: "after a reset",
    },
  },
});
