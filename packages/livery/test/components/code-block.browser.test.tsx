import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

const part = (root: HTMLElement, name: string) =>
  root.querySelector<HTMLElement>(`[data-livery="code-block.${name}"]`);

noticesFlaws(suites.codeBlock, {
  semantics: {
    "it has no name": {
      component: meddled("CodeBlock", (root) => {
        root.removeAttribute("aria-label");
        root.removeAttribute("aria-labelledby");
        root.querySelector("figcaption")?.remove();
      }),
      because: "compose.yml",
    },
    "a command is called code": {
      component: withProps("CodeBlock", () => ({ kind: "file" })),
      because: "without a title",
    },
  },
  copying: {
    "it copies the line break of a command": {
      component: withProps("CodeBlock", () => ({ kind: "file" })),
      because: "what it copies",
    },
    "it copies the sign of the shell": {
      component: withProps("CodeBlock", ({ code }) => ({ code: `$ ${code}` })),
      because: "what it copies",
    },
  },
  selecting: {
    "the sign of the shell is selected too": {
      component: meddled("CodeBlock", (root) => {
        part(root, "prompt")?.style.setProperty("user-select", "text");
      }),
      because: "a command",
    },
    "empty lines are lost": {
      component: withProps("CodeBlock", ({ code }) => ({
        code: String(code).replace("\n\n", "\n"),
      })),
      because: "a file",
    },
  },
  numbers: {
    "empty lines do not count": {
      component: withProps("CodeBlock", ({ code }) => ({
        code: String(code).replace("\n\n", "\n"),
      })),
      because: "lines",
    },
    "a command has numbers": {
      component: withProps("CodeBlock", () => ({ kind: "file" })),
      because: "lines of a command",
    },
  },
  "long lines": {
    "it is always a stop": {
      component: meddled("CodeBlock", (root) =>
        part(root, "scroll")?.setAttribute("tabindex", "0"),
      ),
      because: "a stop where nothing scrolls",
    },
    "it cuts what does not fit": {
      component: withProps("CodeBlock", ({ code }) => ({ code: String(code).slice(0, 40) })),
      because: "a stop where it scrolls",
    },
    "a command does not wrap": {
      component: withProps("CodeBlock", () => ({ kind: "file" })),
      because: "a command",
    },
  },
});
