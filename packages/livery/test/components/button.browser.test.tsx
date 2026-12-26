import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { noticesFlaws, pressFlaws, withProps } from "../flaws.tsx";

noticesFlaws(suites.button, {
  ...pressFlaws("Button"),
  submit: {
    "it sends every form": {
      component: withProps("Button", () => ({ submit: true })),
      because: "submit=false",
    },
    "it sends no form": {
      component: withProps("Button", () => ({ submit: false })),
      because: "submit=true",
    },
  },
});
