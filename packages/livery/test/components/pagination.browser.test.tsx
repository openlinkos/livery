import "@openlinkos/livery/base.css";
import { suites } from "@openlinkos/livery-conformance";
import { meddled, noticesFlaws, unmoved, withProps } from "../flaws.tsx";

type Give = (value: unknown) => void;

noticesFlaws(suites.pagination, {
  slides: unmoved("Pagination", '"page" with data-selecting'),
  semantics: {
    "no page is the current one": {
      component: meddled("Pagination", (root) => {
        root.querySelector("[aria-current]")?.removeAttribute("aria-current");
      }),
      because: "current pages",
    },
    "a page is a bare number": {
      component: meddled("Pagination", (root) => {
        for (const hidden of root.querySelectorAll("li [data-livery-hidden]")) hidden.remove();
        for (const number of root.querySelectorAll("li [aria-hidden]")) {
          number.removeAttribute("aria-hidden");
        }
      }),
      because: "Page 3",
    },
    "it is no landmark": {
      component: meddled("Pagination", (root) => root.setAttribute("role", "group")),
      because: "navigation",
    },
  },
  range: {
    "pages start at 0": {
      component: withProps("Pagination", ({ page }) => ({ page: Number(page) + 1 })),
      because: "on a page",
    },
    "the last page is full": {
      component: withProps("Pagination", ({ count, page }) => ({
        count: page === 25 ? Math.ceil(Number(count) / 50) * 50 : count,
      })),
      because: "on the last page",
    },
    "nothing is a page too": {
      component: withProps("Pagination", ({ count }) => ({ count: count || 1 })),
      because: "with nothing",
    },
    "it is silent": {
      component: meddled("Pagination", (root) => {
        root.querySelector('[role="status"]')?.removeAttribute("role");
      }),
      because: "status",
    },
  },
  numbers: {
    "it shows another page as the current one": {
      component: withProps("Pagination", () => ({ page: 1 })),
      because: "on page 4",
    },
    "there is one page too many": {
      component: withProps("Pagination", ({ count }) => ({ count: Number(count) + 50 })),
      because: "on page 1",
    },
  },
  turning: {
    "it does not say where to": {
      component: withProps("Pagination", () => ({ onPageChange: undefined })),
      because: "what it gives",
    },
    "it says it twice": {
      component: withProps("Pagination", ({ onPageChange }) => ({
        onPageChange: (page: number) => {
          (onPageChange as Give)(page);
          (onPageChange as Give)(page);
        },
      })),
      because: "what it gives",
    },
    "it stays where it is": {
      component: withProps("Pagination", () => ({ page: 2 })),
      because: "what it gives",
    },
  },
  links: {
    "they are buttons": {
      component: withProps("Pagination", () => ({ pageHref: undefined })),
      because: "link",
    },
    "addresses count from 0": {
      component: withProps("Pagination", ({ pageHref }) => ({
        pageHref: (page: number) => (pageHref as (page: number) => string)(page - 1),
      })),
      because: "the address",
    },
    "there is always a next page": {
      component: withProps("Pagination", () => ({ count: 1204 })),
      because: "a page after the last",
    },
  },
  "focus at the end": {
    "the focus is lost": {
      component: meddled("Pagination", (root) => {
        const range = root.querySelector('[role="status"]');
        range?.addEventListener("focus", () => (range as HTMLElement).blur());
      }),
      because: "on the last page",
    },
    "the focus leaves with every page": {
      component: meddled("Pagination", (root) => {
        root.addEventListener("click", () => {
          (document.activeElement as HTMLElement | null)?.blur();
        });
      }),
      because: "on the way",
    },
  },
  "more of the same": {
    "it asks again while it is busy": {
      component: withProps("Pagination", () => ({ busy: false })),
      because: "times it was called",
    },
    "it does not know when to stop": {
      component: withProps("Pagination", () => ({ onLoadMore: () => {} })),
      because: "times it was called",
    },
    "it does not say that it is all": {
      component: withProps("Pagination", ({ onLoadMore }) => ({
        onLoadMore: onLoadMore ?? (() => {}),
      })),
      because: "with all",
    },
  },
  "a narrow place": {
    "all numbers stay": {
      component: meddled("Pagination", (root) => {
        root.querySelector("ol")?.style.setProperty("display", "flex");
      }),
      because: "numbers, previous, next",
    },
  },
});
