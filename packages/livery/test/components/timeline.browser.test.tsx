import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";

type Entries = readonly Readonly<Record<string, unknown>>[];

const withEntries = (change: (entry: Entries[number]) => object) =>
  withProps("Timeline", ({ items }) => ({
    items: (items as Entries).map((entry) => ({ ...entry, ...change(entry) })),
  }));
const each = (root: Element, part: string) =>
  root.querySelectorAll<HTMLElement>(`[data-livery="timeline.${part}"]`);

noticesFlaws(suites.timeline, {
  list: {
    "the oldest comes first": {
      component: withProps("Timeline", ({ items }) => ({ items: (items as Entries).toReversed() })),
      because: "order",
    },
    "it is not a list": {
      component: meddled("Timeline", (root) => {
        for (const list of each(root, "list")) list.setAttribute("role", "presentation");
      }),
      because: "list",
    },
  },
  marks: {
    "a warning looks like an error": {
      component: withEntries(({ status }) => (status === "warning" ? { status: "danger" } : {})),
      because: "different marks",
    },
    "the marks are read": {
      component: meddled("Timeline", (root) => {
        for (const mark of each(root, "mark")) mark.removeAttribute("aria-hidden");
      }),
      because: "hidden from screen readers",
    },
  },
  time: {
    "machines get what people read": {
      component: meddled("Timeline", (root) => {
        for (const time of root.querySelectorAll("time")) time.dateTime = time.textContent;
      }),
      because: "datetime",
    },
    "there is only the date": {
      component: meddled("Timeline", (root) => {
        for (const time of root.querySelectorAll("time")) time.textContent = "1 March 2026";
      }),
      because: "time of day",
    },
    "a time that cannot be read is shown as one": {
      component: withEntries(({ at }) => (at === "yesterday" ? { at: "Invalid Date" } : {})),
      because: "a time that is none",
    },
  },
  days: {
    "every entry says it": {
      component: meddled("Timeline", (root) => {
        for (const entry of each(root, "entry")) {
          if (entry.querySelector('[data-livery="timeline.day"]')) continue;
          const day = document.createElement("time");
          day.dataset.livery = "timeline.day";
          day.textContent = "Today";
          entry.prepend(day);
        }
      }),
      because: "days",
    },
  },
  unread: {
    "only its weight says that it is new": {
      component: withEntries(() => ({ unread: false })),
      because: "words before an unread entry",
    },
    "all are new": {
      component: withEntries(() => ({ unread: true })),
      because: "a read entry",
    },
  },
  link: {
    "the label leads nowhere": {
      component: withEntries(() => ({ href: undefined })),
      because: "links",
    },
    "the link is named by more than the label": {
      component: withEntries(({ label }) => ({ label: `New: ${label}` })),
      because: "accessible name",
    },
  },
  failing: {
    "it does not say what went wrong": {
      component: withProps("Timeline", ({ error }) => ({ error: error && "Failed." })),
      because: "the problem",
    },
    "the entries go when loading fails": {
      component: withProps("Timeline", ({ items, error }) => ({ items: error ? [] : items })),
      because: "entries under the problem",
    },
    "the button does nothing": {
      component: withProps("Timeline", () => ({ onRetry: () => {} })),
      because: "after pressing the button",
    },
  },
  loading: {
    "it says that nothing has happened": {
      component: withProps("Timeline", () => ({ busy: false })),
      because: "aria-busy",
    },
    "the entries go while new ones are loaded": {
      component: withProps("Timeline", ({ items, busy }) => ({ items: busy ? [] : items })),
      because: "entries while busy",
    },
  },
});
