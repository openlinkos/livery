import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, spoiled, withProps } from "../flaws.tsx";
import { controlFlaws } from "../shared/controls.tsx";

const boxes = (first: HTMLElement) => [
  ...(first.parentElement?.querySelectorAll<HTMLInputElement>('input:not([aria-hidden="true"])') ??
    []),
];

noticesFlaws(suites.oneTimeCodeInput, {
  ...controlFlaws("OneTimeCodeInput", (first) => first.parentElement),
  names: {
    "the boxes have no names": {
      component: spoiled("OneTimeCodeInput", (first) => {
        for (const box of boxes(first).slice(1)) box.removeAttribute("aria-label");
      }),
      because: "the second box",
    },
    "it always has four boxes": {
      component: withProps("OneTimeCodeInput", () => ({ length: 4 })),
      because: "length",
    },
  },
  autofill: {
    "the phone does not know what it is": {
      component: meddled("OneTimeCodeInput", (first) => first.removeAttribute("autocomplete")),
      because: "one-time-code",
    },
  },
  typing: {
    "it says too early that it is complete": {
      component: withProps("OneTimeCodeInput", ({ onValueCommit }) => ({
        onValueChange: onValueCommit,
      })),
      because: "before the last digit",
    },
    "it says nothing when it is complete": {
      component: withProps("OneTimeCodeInput", () => ({ onValueCommit: undefined })),
      because: "what onValueCommit gives",
    },
    "the focus stays in the first box": {
      component: spoiled("OneTimeCodeInput", (first) => {
        for (const box of boxes(first).slice(1)) box.onfocus = () => first.focus();
      }),
      because: "_",
    },
  },
  correcting: {
    "Backspace does nothing": {
      component: spoiled("OneTimeCodeInput", (first) => {
        for (const box of boxes(first)) {
          box.onkeydown = (event) => {
            if (event.key !== "Backspace") return;
            event.preventDefault();
            event.stopPropagation();
          };
        }
      }),
      because: "after Backspace",
    },
  },
  pasting: {
    "it takes only the first digit": {
      component: meddled("OneTimeCodeInput", (first) => {
        first.parentElement?.addEventListener("paste", (event) => event.stopPropagation());
      }),
      because: "deeply equal",
    },
  },
  controlled: {
    "it only starts with the value": {
      component: withProps("OneTimeCodeInput", ({ value }) => ({
        value: undefined,
        defaultValue: value,
      })),
      because: "after typing",
    },
  },
});
