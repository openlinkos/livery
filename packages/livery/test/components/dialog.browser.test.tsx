import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { noticesFlaws, onceOpen, set, spoiled, withProps } from "../flaws.tsx";
import {
  changedFlaws,
  dialogFlaws,
  distanceFlaws,
  enteredFlaws,
  modalFlaws,
  sheetFlaws,
} from "../shared/overlays.tsx";

noticesFlaws(suites.dialog, {
  ...dialogFlaws("Dialog"),
  modal: modalFlaws("Dialog"),
  distance: distanceFlaws("Dialog"),
  changed: changedFlaws("Dialog"),
  entered: enteredFlaws("Dialog"),
  ...sheetFlaws("Dialog"),
  "first-field": {
    "the button that closes it has the focus": {
      component: onceOpen("Dialog", (root) => {
        root.addEventListener("focusin", () => root.querySelector("button")?.focus());
      }),
      because: "focus with a field",
    },
  },
  closing: {
    "the button does nothing": {
      component: withProps("Dialog", () => ({ open: true })),
      because: "parts that are open",
    },
    "the button has no name": {
      component: spoiled("Dialog", (root) => set(root.querySelector("button"), "aria-label", null)),
      because: "accessible name",
    },
    "a press beside it does nothing": {
      component: withProps("Dialog", () => ({ shownOnce: true })),
      because: "parts that are open",
    },
  },
  "shown-once": {
    "a press beside it closes it": {
      component: withProps("Dialog", () => ({ shownOnce: false })),
      because: "open after a press beside it",
    },
  },
});
