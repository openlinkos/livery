import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

noticesFlaws(suites.textInput, {
  semantics: {
    "it is always plain text": {
      component: withProps("TextInput", () => ({ type: "text" })),
      because: "email",
    },
    "it has another name": {
      component: withProps("TextInput", () => ({ label: "Other" })),
      because: "accessible name",
    },
  },
  typing: {
    "it gives the value too late": {
      component: withProps("TextInput", ({ onValueChange }) => ({
        onValueChange: (value: string) => {
          if (value !== "ab") (onValueChange as (value: string) => void)(value);
        },
      })),
      because: "ab",
    },
    "it swallows what is typed": {
      component: withProps("TextInput", () => ({ readOnly: true })),
      because: "abc",
    },
  },
  controlled: {
    "it only starts with the value": {
      component: withProps("TextInput", ({ value }) => ({ value: undefined, defaultValue: value })),
      because: "after typing",
    },
  },
  frame: {
    "the frame does nothing": {
      component: meddled("TextInput", (control) => {
        const frame = control.parentElement;
        frame?.addEventListener("pointerdown", (event) => event.stopPropagation());
      }),
      because: "to be",
    },
  },
  unavailable: {
    "it can be focused when disabled": {
      component: withProps("TextInput", () => ({ disabled: false })),
      because: "disabled",
    },
    "it can be changed when read-only": {
      component: withProps("TextInput", () => ({ readOnly: false })),
      because: "after typing into it",
    },
    "the keyboard cannot reach it when read-only": {
      component: withProps("TextInput", ({ readOnly }) => ({ disabled: readOnly })),
      because: "disabled",
    },
  },
  form: {
    "it has no name in the form": {
      component: withProps("TextInput", () => ({ name: undefined })),
      because: "host",
    },
    "it is sent when disabled": {
      component: withProps("TextInput", () => ({ disabled: false })),
      because: "host",
    },
  },
});
