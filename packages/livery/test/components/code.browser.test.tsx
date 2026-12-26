import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

const text = (root: Element) => root.querySelector<HTMLElement>('[data-livery="code.text"]');

noticesFlaws(suites.code, {
  semantics: {
    "a browser may translate it": {
      component: meddled("Code", (root) => text(root)?.removeAttribute("translate")),
      because: "translated",
    },
    "it turns around with the page": {
      component: meddled("Code", (root) => text(root)?.removeAttribute("dir")),
      because: "from right to left",
    },
  },
  copy: {
    "it always has a button": {
      component: withProps("Code", () => ({ copy: true })),
      because: "button without copy",
    },
    "it copies what it shows of a long text": {
      component: withProps("Code", ({ children }) => ({ children: String(children).slice(0, 30) })),
      because: "sha256",
    },
    "the button repeats all of a long text": {
      component: meddled("Code", (root, { children }) =>
        root.querySelector("button")?.setAttribute("aria-label", `Copy ${children}`),
      ),
      because: "length of the name",
    },
  },
  long: {
    "it stays in one line": {
      component: meddled("Code", (root) => {
        const element = text(root);
        if (element) element.style.whiteSpace = "nowrap";
      }),
      because: "edge",
    },
  },
});
