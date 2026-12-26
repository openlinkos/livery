import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { noticesFlaws, spoiled, unmoved, withProps } from "../flaws.tsx";
import { choiceFlaws, controlFlaws } from "../shared/controls.tsx";

noticesFlaws(suites.radioGroup, {
  slides: unmoved("RadioGroup", '"option" with data-selecting'),
  ...controlFlaws("RadioGroup", (ring) => ring.closest('[role="radiogroup"]')),
  ...choiceFlaws("RadioGroup"),
  words: {
    "the description is only shown": {
      component: spoiled("RadioGroup", (ring) => ring.removeAttribute("aria-describedby")),
      because: "the first option",
    },
    "the words cannot be pressed": {
      component: spoiled("RadioGroup", (ring) => {
        for (const label of ring.closest('[role="radiogroup"]')?.querySelectorAll("label") ?? []) {
          label.removeAttribute("for");
        }
      }),
      because: "after a press on a label",
    },
  },
  nothing: {
    "the first is picked by itself": {
      component: withProps("RadioGroup", () => ({ defaultValue: "stop" })),
      because: "deeply equal",
    },
  },
});
