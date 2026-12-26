import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";
import { controlFlaws, textFlaws } from "../shared/controls.tsx";

noticesFlaws(suites.textarea, {
  ...controlFlaws("Textarea"),
  ...textFlaws("Textarea"),
  lines: {
    "Enter does nothing": {
      component: meddled("Textarea", (control) => {
        control.onkeydown = (event) => event.key !== "Enter";
      }),
      because: "to be",
    },
  },
  size: {
    "it is one line high": {
      component: meddled("Textarea", (control) => {
        control.style.cssText = "min-block-size: 0; block-size: 1lh; field-sizing: fixed";
      }),
      because: "height when empty",
    },
    "it grows without an end": {
      component: meddled("Textarea", (control) => {
        control.style.maxBlockSize = "none";
      }),
      because: "height with 500 lines",
    },
  },
  code: {
    "it is treated like sentences": {
      component: withProps("Textarea", () => ({ type: "text" })),
      because: "spelling",
    },
  },
});
