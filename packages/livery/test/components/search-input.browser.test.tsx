import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";
import { controlFlaws, textFlaws } from "../shared/controls.tsx";
import { earlyWord } from "../shared/input-method.tsx";

/** Keeps a key from the component. */
const without = (key: string) =>
  meddled("SearchInput", (control) => {
    control.addEventListener("keydown", (event) => {
      if (event.key === key) event.stopImmediatePropagation();
      if (event.key === key) event.preventDefault();
    });
  });

noticesFlaws(suites.searchInput, {
  ...controlFlaws("SearchInput"),
  ...textFlaws("SearchInput", { canBeReadOnly: false }),
  semantics: {
    "it is a plain text field": {
      component: meddled("SearchInput", (control) => control.setAttribute("type", "text")),
      because: "role",
    },
    "it has no name": {
      component: meddled("SearchInput", (control) => control.removeAttribute("aria-label")),
      because: "accessible name",
    },
  },
  clearing: {
    "the focus is lost": {
      component: meddled("SearchInput", (control) => {
        control.addEventListener("focus", () => control.blur());
      }),
      because: "focus after a press",
    },
    "nobody is told": {
      component: withProps("SearchInput", () => ({ onValueCommit: undefined })),
      because: "what onValueCommit gives",
    },
  },
  escape: {
    "Escape does nothing": { component: without("Escape"), because: "after Escape" },
    "it closes what is around it as well": {
      component: meddled<HTMLInputElement>("SearchInput", (control) => {
        control.addEventListener("keydown", ({ key }) => {
          if (key !== "Escape" || control.value === "") return;
          // It is empty already when the component looks, so the key goes on.
          control.select();
          document.execCommand("delete");
        });
      }),
      because: "what goes on",
    },
  },
  commit: {
    "it gives every letter": {
      component: withProps("SearchInput", ({ onValueCommit }) => ({
        onValueChange: onValueCommit,
      })),
      because: "before a pause",
    },
    "it gives nothing": {
      component: withProps("SearchInput", () => ({ onValueCommit: undefined })),
      because: "after a pause",
    },
    "Enter does nothing": { component: without("Enter"), because: "after Enter" },
  },
  composing: {
    "it does not know of it": {
      component: meddled("SearchInput", (control) => {
        // React listens at the root of the page, so this is before it.
        control.addEventListener("compositionstart", (event) => event.stopPropagation());
      }),
      because: "while composing",
    },
    "Enter counts when the word has ended just before": earlyWord("SearchInput", "onValueCommit"),
  },
  shortcut: {
    "the key does nothing": {
      component: withProps("SearchInput", () => ({ shortcut: undefined })),
      because: "focus after the key",
    },
    "it takes the key from other fields": {
      component: meddled("SearchInput", (control) => {
        document.addEventListener("keydown", (event) => {
          if (control.isConnected && event.key === "/") control.focus();
        });
      }),
      because: "focus while typing",
    },
  },
});
