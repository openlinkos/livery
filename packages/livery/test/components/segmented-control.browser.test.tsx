import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { noticesFlaws, spoiled, unmoved, withProps } from "../flaws.tsx";
import { choiceFlaws, controlFlaws } from "../shared/controls.tsx";

type Items = readonly Readonly<Record<string, unknown>>[];

noticesFlaws(suites.segmentedControl, {
  slides: unmoved("SegmentedControl", '"option" with data-selecting'),
  ...controlFlaws("SegmentedControl", (option) => option.closest('[role="radiogroup"]')),
  ...choiceFlaws("SegmentedControl"),
  words: {
    "the count is only shown": {
      component: spoiled("SegmentedControl", (option) => option.setAttribute("aria-label", "All")),
      because: "the first option",
    },
    "the count is written as a computer does": {
      component: withProps("SegmentedControl", ({ items }) => ({
        items: (items as Items).map(({ label, count, ...item }) => ({
          ...item,
          label: `${label} ${count}`,
        })),
      })),
      because: "the first option",
    },
  },
  start: {
    "nothing is picked": {
      component: withProps("SegmentedControl", () => ({ defaultValue: "none" })),
      because: "without a value",
    },
    "it picks one that cannot be picked": {
      component: withProps("SegmentedControl", () => ({ defaultValue: "all" })),
      because: "when the first is not available",
    },
  },
});
