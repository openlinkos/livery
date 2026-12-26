import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

type Facts = readonly { readonly value?: unknown }[];

noticesFlaws(suites.factList, {
  semantics: {
    "the names have a colon": {
      component: meddled("FactList", (root) => {
        for (const label of root.querySelectorAll("dt")) label.append(":");
      }),
      because: "names",
    },
    "the value comes first": {
      component: meddled("FactList", (root) => {
        for (const label of root.querySelectorAll("dt")) label.parentElement?.append(label);
      }),
      because: "element after a name",
    },
  },
  missing: {
    "the place is empty": {
      component: withProps("FactList", () => ({ busy: true })),
      because: "words for undefined",
    },
    "zero counts as missing": {
      component: withProps("FactList", ({ items }) => ({
        items: (items as Facts).map((fact) => ({ ...fact, value: fact.value || undefined })),
      })),
      because: "zero",
    },
  },
  loading: {
    "it says that values are missing": {
      component: meddled("FactList", (root, { busy }) => {
        if (busy) root.querySelector("dd:empty, dd:has(span)")?.replaceChildren("None");
      }),
      because: "values while busy",
    },
    "it does not say that it is loading": {
      component: meddled("FactList", (root) => root.removeAttribute("aria-busy")),
      because: "aria-busy",
    },
    "it grows when the values come": {
      component: meddled("FactList", (root, { busy }) => {
        root.style.paddingBlockEnd = busy ? "0px" : "40px";
      }),
      because: "height afterwards",
    },
  },
});
