import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, spoiled, withProps } from "../flaws.tsx";
import { controlFlaws } from "../shared/controls.tsx";

type Give = (value: unknown) => void;

/** A key that does nothing on the switch. */
const deaf = (key: string) =>
  meddled("Switch", (track) => {
    for (const type of ["keydown", "keyup"] as const) {
      track.parentElement?.addEventListener(
        type,
        (event) => {
          if (event.key !== key) return;
          event.preventDefault();
          event.stopPropagation();
        },
        { capture: true },
      );
    }
  });

noticesFlaws(suites.switchControl, {
  ...controlFlaws("Switch"),
  turning: {
    "Space does nothing": { component: deaf(" "), because: "after Space" },
    "Enter does nothing": { component: deaf("Enter"), because: "after Enter" },
    "it is a checkbox": {
      component: spoiled("Switch", (track) => track.setAttribute("role", "checkbox")),
      because: "role",
    },
    "the words cannot be pressed": {
      component: meddled("Switch", (track) => {
        track.parentElement?.querySelector("label")?.removeAttribute("for");
      }),
      because: "after a press on the label",
    },
    "it gives the opposite": {
      component: withProps("Switch", ({ onValueChange }) => ({
        onValueChange: (on: unknown) => (onValueChange as Give)(!on),
      })),
      because: "after Space",
    },
  },
  "label-hidden": {
    "the label is shown": {
      component: withProps("Switch", () => ({ labelHidden: false })),
      because: "its width",
    },
    "the label is gone": {
      component: spoiled("Switch", (track) => track.removeAttribute("aria-labelledby")),
      because: "accessible name",
    },
  },
  busy: {
    "it loses the focus": {
      component: meddled("Switch", (track, { busy }) => busy && track.blur()),
      because: "focus while busy",
    },
    "it can be pressed again": {
      component: meddled("Switch", (track, { busy, onValueChange }) => {
        track.onclick = () => busy && (onValueChange as Give)(false);
      }),
      because: "after pressing it again",
    },
    "it does not say so": {
      component: spoiled("Switch", (track) => track.removeAttribute("aria-busy")),
      because: "aria-busy",
    },
  },
  controlled: {
    "it only starts with the value": {
      component: withProps("Switch", ({ value }) => ({ value: undefined, defaultValue: value })),
      because: "after a press",
    },
  },
  unavailable: {
    "it can be changed when read-only": {
      component: withProps("Switch", () => ({ readOnly: false })),
      because: "after Space when read-only",
    },
    "it can be focused when disabled": {
      component: withProps("Switch", () => ({ disabled: false })),
      because: "focus when disabled",
    },
  },
});
