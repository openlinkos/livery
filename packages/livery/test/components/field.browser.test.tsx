import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

const input = (root: Element) => root.querySelector("input");

noticesFlaws(suites.field, {
  label: {
    "the label names nothing": {
      component: withProps("Field", () => ({ label: "Other" })),
      because: "accessible name",
    },
    "a press on the label does nothing": {
      component: meddled("Field", (root) => {
        root.onclick = (event) => event.preventDefault();
        const label = root.querySelector("label");
        if (label) label.htmlFor = "elsewhere";
        input(root)?.setAttribute("aria-label", "Name");
      }),
      because: "focus after a press on the label",
    },
  },
  description: {
    "an error hides the help": {
      component: withProps("Field", ({ error }) => (error ? { help: undefined } : {})),
      because: "As it appears in lists.",
    },
    "the error is not read": {
      component: withProps("Field", () => ({ error: undefined })),
      because: "Enter a name.",
    },
  },
  error: {
    "the control does not know": {
      component: meddled("Field", (root) => input(root)?.removeAttribute("aria-invalid")),
      because: "true",
    },
    "the control is always wrong": {
      component: withProps("Field", ({ error }) => ({ error: error ?? "Wrong." })),
      because: "without an error",
    },
  },
  beside: {
    "it lines up nothing": {
      component: meddled("Field", (root) => {
        root.style.gridTemplateRows = "auto";
      }),
      because: "the control beside it",
    },
  },
  line: {
    "the label stands at the top": {
      component: meddled("Field", (root) => {
        root.style.alignItems = "start";
      }),
      because: "pixels between the middles",
    },
  },
  required: {
    "the control does not know": {
      component: withProps("Field", () => ({ required: false })),
      because: "required",
    },
    "the mark is read as part of the name": {
      component: withProps("Field", ({ label, required }) =>
        required ? { label: `${label} *` } : {},
      ),
      because: "the mark is not part of the name",
    },
  },
});
