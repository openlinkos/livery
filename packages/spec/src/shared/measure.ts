import type { PropDefinition } from "../definition.ts";

/** How every component that shows figures is told what it counts. */
export const measured = {
  measure: {
    type: "enum",
    values: {
      number: "A plain number, with the `unit` when it has one.",
      percent: "A share of a hundred, from 0 to 100.",
      money: "An amount of money, with the code of its currency as the `unit`: “EUR”.",
      bytes:
        "An amount of data, in bytes. Written in kB, MB, GB and so on, a thousand of each to the next.",
      seconds:
        "A length of time, in seconds. Written in milliseconds, seconds, minutes, hours or days.",
    },
    default: "number",
    description:
      "What is measured. It decides how the figures are written, so give them as they are and do not round or convert them.",
  },
  unit: {
    type: "text",
    description:
      "What a plain number counts, as short as it is usually written: “ms”, “requests”. For `money` the currency, as its code of three letters: “EUR”. The other measures have their own unit.",
  },
} as const satisfies Record<string, PropDefinition>;
