import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, spoiled, withProps } from "../flaws.tsx";
import { controlFlaws } from "../shared/controls.tsx";

type Give = (files: readonly File[]) => void;

const part = (name: string) =>
  document.querySelectorAll<HTMLElement>(`[data-livery="file-input.${name}"]`);

noticesFlaws(suites.fileInput, {
  label: controlFlaws("FileInput").label,
  choosing: {
    "Tab does not stop at it": {
      component: meddled("FileInput", (control) => {
        control.tabIndex = -1;
      }),
      because: "focus after Tab",
    },
    "it gives nothing": {
      component: withProps("FileInput", () => ({ onValueChange: undefined })),
      because: "logo.png",
    },
  },
  dropping: {
    "it does not show that it will take them": {
      component: spoiled("FileInput", () => {
        for (const zone of part("zone")) delete zone.dataset.dropping;
      }),
      because: "dropping",
    },
    "it takes nothing": {
      component: withProps("FileInput", () => ({ maxSize: 0 })),
      because: "notes.txt",
    },
  },
  several: {
    "it always replaces": {
      component: withProps("FileInput", () => ({ multiple: false })),
      because: "added",
    },
    "it always adds": {
      component: withProps("FileInput", () => ({ multiple: true })),
      because: "replaced",
    },
  },
  refusing: {
    "it takes everything": {
      component: withProps("FileInput", () => ({ accept: undefined, maxSize: undefined })),
      because: "notes.txt",
    },
    "nothing says so": {
      component: spoiled("FileInput", (control) => {
        control
          .closest('[data-livery="file-input"]')
          ?.querySelector('[role="status"]')
          ?.replaceChildren();
      }),
      because: "after a movie",
    },
  },
  removing: {
    "the buttons do not say which": {
      component: spoiled("FileInput", () => {
        for (const entry of part("file")) {
          entry.querySelector("button")?.setAttribute("aria-label", "Remove");
        }
      }),
      because: "accessible name",
    },
    "the focus is lost": {
      component: spoiled("FileInput", () => {
        for (const entry of part("file")) {
          entry.querySelector("button")?.addEventListener("focusin", ({ target, detail }) => {
            if (detail === 0 && entry.previousElementSibling) (target as HTMLElement).blur();
          });
        }
      }),
      because: "focus after removing one",
    },
  },
  controlled: {
    "it only starts with the value": {
      component: withProps("FileInput", ({ value }) => ({ value: undefined, defaultValue: value })),
      because: "after dropping",
    },
  },
  form: {
    "it sends only what was chosen last": {
      component: withProps("FileInput", () => ({ defaultValue: [] })),
      because: "length",
    },
    "it has no name in the form": {
      component: withProps("FileInput", () => ({ name: undefined })),
      because: "sent",
    },
    "it is sent when disabled": {
      component: withProps("FileInput", () => ({ disabled: false })),
      because: "when disabled",
    },
  },
  condition: {
    "the bar says nothing": {
      component: withProps("FileInput", () => ({ progress: undefined })),
      because: "how far they are",
    },
    "nothing is said about the damaged file": {
      component: withProps("FileInput", () => ({ errors: undefined })),
      because: "damaged",
    },
  },
  unavailable: {
    "it can be used when disabled": {
      component: withProps("FileInput", () => ({ disabled: false })),
      because: "disabled",
    },
    "it takes files that are dropped": {
      component: withProps("FileInput", ({ onValueChange, defaultValue, disabled }) => ({
        onValueChange: onValueChange as Give,
        defaultValue: disabled ? [...(defaultValue as File[]), new File([], "other")] : [],
      })),
      because: "after dropping",
    },
  },
});
