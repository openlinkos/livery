import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

type Item = { readonly onPress?: () => void };

noticesFlaws(suites.bulkBar, {
  announcements: {
    "it says nothing": {
      component: meddled("BulkBar", (root) => {
        root.querySelector('[role="status"]')?.removeAttribute("role");
      }),
      because: "status",
    },
    "there is nothing before the first choice": {
      component: withProps("BulkBar", ({ count }) => ({ key: String(count) })),
      because: "the status is the same element",
    },
    "it counts the page for all": {
      component: withProps("BulkBar", () => ({ total: undefined })),
      because: "with all chosen",
    },
    "it takes room with nothing chosen": {
      component: meddled("BulkBar", (root) => root.style.setProperty("block-size", "3rem")),
      because: "the height with nothing chosen",
    },
  },
  "select all": {
    "it offers nothing": {
      component: withProps("BulkBar", () => ({ onSelectAll: undefined })),
      because: "no button “Select all 1,204”",
    },
    "it offers all that are chosen": {
      component: withProps("BulkBar", ({ count }) => ({ count: Math.min(Number(count), 50) })),
      because: "the offer when all are chosen",
    },
  },
  keyboard: {
    "every button is a stop": {
      component: meddled("BulkBar", (root) => {
        for (const button of root.querySelectorAll("button")) {
          button.addEventListener("keydown", (event) => event.stopPropagation());
        }
      }),
      because: "after ArrowRight",
    },
    "it has no name": {
      component: meddled("BulkBar", (root) => {
        root.querySelector('[role="toolbar"]')?.removeAttribute("aria-label");
      }),
      because: "With the selected rows",
    },
    "nothing happens": {
      component: withProps("BulkBar", ({ items }) => ({
        items: (items as Item[]).map((item) => ({ ...item, onPress: undefined })),
      })),
      because: "after Enter",
    },
  },
  focus: {
    "the focus falls to the page": {
      component: meddled("BulkBar", (root) => {
        root.addEventListener("focusin", (event) => event.stopPropagation());
      }),
      because: "where it came from",
    },
  },
  busy: {
    "the button goes away while it works": {
      component: withProps("BulkBar", ({ items }) => ({
        items: (items as { busy?: boolean }[]).filter(({ busy }) => !busy),
      })),
      because: "the focus",
    },
    "it can be pressed twice": {
      component: withProps("BulkBar", ({ items }) => ({
        items: (items as object[]).map((item) => ({ ...item, busy: false })),
      })),
      because: "times it was pressed",
    },
  },
});
