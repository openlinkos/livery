import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, spoiled, withProps } from "../flaws.tsx";
import { controlFlaws, textFlaws } from "../shared/controls.tsx";

type Change = (value: string) => void;

const status = () => document.querySelector('[role="status"]');

noticesFlaws(suites.secretInput, {
  ...controlFlaws("SecretInput"),
  ...textFlaws("SecretInput"),
  reveal: {
    "it can be read from the start": {
      component: meddled("SecretInput", (control) => control.setAttribute("type", "text")),
      because: "at the start",
    },
    "the button does not say that it is pressed": {
      component: spoiled("SecretInput", (control) => {
        const [button] = [...(control.parentElement?.querySelectorAll("button") ?? [])].slice(-1);
        button?.removeAttribute("aria-pressed");
      }),
      because: "aria-pressed",
    },
  },
  sending: {
    "it stays as it is": {
      component: meddled("SecretInput", () => {
        const unnoticed = (event: Event) => {
          event.preventDefault();
          event.stopImmediatePropagation();
        };
        window.addEventListener("submit", unnoticed, { capture: true, once: true });
      }),
      because: "password",
    },
  },
  token: {
    "it is a password like any other": {
      component: withProps("SecretInput", () => ({ type: "password" })),
      because: "off",
    },
  },
  generate: {
    "there is no button": {
      component: withProps("SecretInput", () => ({ generate: false })),
      because: "no button to generate",
    },
    "it is too short": {
      component: withProps("SecretInput", ({ onValueChange }) => ({
        onValueChange: (value: string) => (onValueChange as Change)(value.slice(0, 8)),
      })),
      because: "20",
    },
    "it is always the same": {
      component: withProps("SecretInput", ({ onValueChange }) => ({
        onValueChange: () => (onValueChange as Change)("aB3-aB3-aB3-aB3-aB3-aB3-"),
      })),
      because: "the second one",
    },
  },
  copy: {
    "nothing says so": {
      component: spoiled("SecretInput", () => {
        const live = status();
        if (live?.textContent) live.textContent = "";
      }),
      because: "what is read out",
    },
    "there is a button for what a person typed": {
      component: withProps("SecretInput", () => ({ readOnly: true })),
      because: "a button for what a person typed",
    },
  },
  strength: {
    "it is only shown": {
      component: spoiled("SecretInput", () => status()?.removeAttribute("role")),
      because: "for a weak one",
    },
    "the input does not have it": {
      component: spoiled("SecretInput", (control) => control.removeAttribute("aria-describedby")),
      because: "description",
    },
  },
});
