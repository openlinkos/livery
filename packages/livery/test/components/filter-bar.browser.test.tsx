import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, withProps } from "../flaws.tsx";
import { earlyWord } from "../shared/input-method.tsx";

type Give = (value: unknown) => void;
type Option = { readonly id: string; readonly label: string };
type Item = { readonly id: string; readonly options: readonly Option[] };

const items = (change: (item: Item) => object) =>
  withProps("FilterBar", (props) => ({
    items: (props.items as Item[] | undefined)?.map((item) => ({ ...item, ...change(item) })),
  }));

noticesFlaws(suites.filterBar, {
  semantics: {
    "it is a mere box": {
      component: meddled("FilterBar", (root) => root.removeAttribute("role")),
      because: "search",
    },
    "a filter changes its name with the choice": {
      component: meddled("FilterBar", (root) => {
        for (const button of root.querySelectorAll("button")) {
          button.removeAttribute("aria-labelledby");
        }
      }),
      because: "Region",
    },
    "it does not show what is chosen": {
      component: withProps("FilterBar", () => ({ value: {} })),
      because: "what is chosen",
    },
  },
  search: {
    "it gives the words at every key": {
      component: withProps("FilterBar", ({ onSearchCommit, onSearchChange }) => ({
        onSearchChange: (words: string) => {
          (onSearchChange as Give)(words);
          (onSearchCommit as Give)(words);
        },
      })),
      because: "before a pause",
    },
    "it never gives them": {
      component: withProps("FilterBar", () => ({ onSearchCommit: undefined })),
      because: "after a pause",
    },
    "it does not give what is typed": {
      component: withProps("FilterBar", () => ({ onSearchChange: undefined })),
      because: "while typing",
    },
  },
  composing: {
    "it does not know of it": {
      component: meddled("FilterBar", (root) => {
        const stop = (event: Event) => event.stopPropagation();
        root.querySelector("input")?.addEventListener("compositionstart", stop);
      }),
      because: "while composing",
    },
    "Enter counts when the word has ended just before": earlyWord("FilterBar", "onSearchCommit"),
  },
  choosing: {
    "it closes after the first": {
      component: items(() => ({ single: true })),
      because: "open after the first choice",
    },
    "it keeps an empty list": {
      component: withProps("FilterBar", ({ onValueChange }) => ({
        onValueChange: (value: object) => (onValueChange as Give)({ region: [], ...value }),
      })),
      because: "with nothing chosen",
    },
  },
  "one at a time": {
    "options add up": {
      component: items(() => ({ single: false })),
      because: "open after a choice",
    },
  },
  finding: {
    "there is nothing to type in": {
      component: items(({ options }) => ({ options: options.slice(0, 5) })),
      because: "a field to type in",
    },
    "accents matter": {
      component: items(({ options }) => ({
        options: options.map((option) => ({ ...option, label: option.label.replace("ã", "å-") })),
      })),
      because: "options left",
    },
  },
  clearing: {
    "it leaves the filters": {
      component: withProps("FilterBar", () => ({ onValueChange: undefined })),
      because: "the filters it gives",
    },
    "it leaves the search": {
      component: withProps("FilterBar", ({ defaultSearch }) => ({ search: defaultSearch })),
      because: "the search",
    },
    "the focus is lost": {
      component: meddled("FilterBar", (root) => {
        root.addEventListener("click", () => {
          setTimeout(() => (document.activeElement as HTMLElement | null)?.blur());
        });
      }),
      because: "the focus",
    },
  },
  controlled: {
    "it keeps its own search": {
      component: withProps("FilterBar", ({ search }) => ({
        search: undefined,
        defaultSearch: search,
      })),
      because: "after typing",
    },
    "it keeps its own choice": {
      component: withProps("FilterBar", ({ value }) => ({ value: undefined, defaultValue: value })),
      because: "after choosing",
    },
  },
  count: {
    "it is silent": {
      component: meddled("FilterBar", (root) => {
        root.querySelector('[role="status"]')?.removeAttribute("role");
      }),
      because: "status",
    },
    "nothing left counts as no number": {
      component: withProps("FilterBar", ({ count }) => ({ count: count || undefined })),
      because: "count",
    },
  },
});
