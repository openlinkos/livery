import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled as meddledButton, noticesFlaws, unmoved, withProps } from "../flaws.tsx";

type Text = string | (() => string | Promise<string>);

const button = (root: Element) => root.querySelector("button");
/** The right button, with something done to the whole of it. The `ref` gives only the button. */
const meddled = (meddle: (root: HTMLElement) => void) =>
  meddledButton("CopyButton", (inner) => {
    const root = inner.closest<HTMLElement>('[data-livery="copy-button"]');
    if (root) meddle(root);
  });
const status = (root: Element) => root.querySelector('[role="status"]');

/** The right button, with something done to it whenever something in it changes. */
const whenChanged = (meddle: (root: HTMLElement) => void) =>
  meddled((root) => {
    const observer = new MutationObserver(() => meddle(root));
    observer.observe(root, { attributeFilter: ["data-copied"], childList: true, subtree: true });
  });

/** The buttons that said it once. */
const copied = new WeakSet<Element>();

/** The right button, but without what a browser offers on some pages. */
const without = (name: "execCommand") =>
  meddled(() => {
    document[name] = () => false;
  });

noticesFlaws(suites.copyButton, {
  outcome: unmoved("CopyButton", "data-outcome"),
  semantics: {
    "it is only called Copy": {
      component: withProps("CopyButton", () => ({ label: "Copy" })),
      because: "accessible name",
    },
    "it sends forms": {
      component: meddled((root) => button(root)?.setAttribute("type", "submit")),
      because: "submit",
    },
  },
  copies: {
    "it takes the spaces off": {
      component: withProps("CopyButton", ({ text }) => ({ text: String(text).trim() })),
      because: "after Enter",
    },
    "Space does nothing": {
      component: meddled((root) => {
        const stop = (event: KeyboardEvent) => event.key === " " && event.preventDefault();
        root.addEventListener("keyup", stop, { capture: true });
      }),
      because: "after Space",
    },
    "it loses the focus": {
      component: meddled((root) => {
        root.onclick = () => button(root)?.blur();
      }),
      because: "after Space",
    },
  },
  answer: {
    "it says nothing": {
      component: meddled((root) => status(root)?.removeAttribute("role")),
      because: "before",
    },
    "it says so before": {
      component: meddled((root) => {
        if (!status(root)?.textContent) status(root)?.append("Copied");
      }),
      because: "before",
    },
    "its name changes": {
      component: whenChanged((root) => {
        if (root.hasAttribute("data-copied")) button(root)?.setAttribute("aria-label", "Copied");
      }),
      because: "the name stays",
    },
    "it says so for ever": {
      component: whenChanged((root) => {
        if (root.hasAttribute("data-copied")) copied.add(root);
        else if (copied.has(root)) root.setAttribute("data-copied", "");
      }),
      because: "later",
    },
  },
  fetched: {
    "it asks before it is pressed": {
      component: withProps("CopyButton", ({ text }) => {
        const early = typeof text === "function" ? (text as () => Promise<string>)() : text;
        return { text: () => early };
      }),
      because: "times asked before a press",
    },
    "it asks for every press": {
      component: withProps("CopyButton", ({ text }) => ({
        text: () => {
          (text as () => void)();
          return (text as () => Promise<string>)();
        },
      })),
      because: "times asked",
    },
  },
  failure: {
    "it shows nothing": {
      component: whenChanged((root) => {
        const problem = root.querySelector('[data-livery="copy-button.problem"]');
        if (problem?.textContent) problem.replaceChildren();
      }),
      because: "what is shown",
    },
    "it copies nothing and says that it did": {
      component: withProps("CopyButton", ({ text }) => ({
        text: async () => {
          await Promise.resolve(typeof text === "function" ? (text as () => Text)() : text).catch(
            () => {},
          );
          return "";
        },
      })),
      because: "what is shown",
    },
  },
  plain: {
    "it needs the clipboard": { component: without("execCommand"), because: "lvy_4f7c2a" },
  },
  nothing: {
    "it copies nothing": {
      component: withProps("CopyButton", ({ text }) => ({ text: text || " " })),
      because: "disabled",
    },
  },
});
