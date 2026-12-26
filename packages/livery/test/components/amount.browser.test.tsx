import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

noticesFlaws(suites.amount, {
  written: {
    "it rounds up what is missing": {
      component: withProps("Amount", ({ value }) => ({ value: Math.round(Number(value)) })),
      because: "99.996",
    },
    "it does not know the measure": {
      component: withProps("Amount", () => ({ measure: "number" })),
      because: "bytes",
    },
  },
  rounding: {
    "it has three digits for everything": {
      component: withProps("Amount", ({ value }) => ({
        value: Number(Number(value).toPrecision(3)),
      })),
      because: "129.99",
    },
    "it takes nearly all for all": {
      component: withProps("Amount", ({ value }) => ({
        value: Math.round(Number(value) * 100) / 100,
      })),
      because: "99.996",
    },
  },
  unit: {
    "the unit is not a part": {
      component: withProps("Amount", ({ value }) => ({ value, unit: undefined })),
      because: "ms",
    },
    "it breaks between digits and unit": {
      component: meddled("Amount", (root) => {
        for (const node of root.childNodes)
          if (node.nodeType === Node.TEXT_NODE && node.textContent)
            node.textContent = node.textContent.replace("\u00a0", " ");
      }),
      because: "a line can break",
    },
  },
});
