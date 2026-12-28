import type { MouseEvent } from "react";
import { move, type Step } from "./move";

/**
 * How Docket goes from one address to another. The project connects its router once, with `connect`,
 * and every link of the style then uses it.
 */
export interface Router {
  /** The address that a link carries for a place in the application. */
  href: (to: string) => string;
  /** Changes the address. The page is drawn anew when this returns, or when the promise that it returns is settled. */
  go: (to: string) => unknown;
  /** The place shown now, with its query. */
  current: () => string;
  /** The pages in the order of the column, one list for each function. They say from where a page comes. */
  order: string[][];
  /** The name in the query that says which row of a page is open, for rows without an address. */
  openName?: string;
  /** The router shows the way between pages itself, for example with view transitions. Docket then moves only the focus. */
  movesItself?: boolean;
}

let router: Router = {
  href: (to) => to,
  go: (to) => window.location.assign(to),
  current: () => window.location.pathname + window.location.search,
  order: [],
};

export function connect(next: Router) {
  router = next;
}

/** An address with a protocol, or with a host alone, leads out of the application. The browser goes there. */
export const isOutside = (to: string) => /^([a-z][a-z\d+.-]*:|\/\/)/i.test(to);

export const hrefOf = (to: string) => (isOutside(to) ? to : router.href(to));

/** The function and the page of an address, and the matter that is open on it. */
function placeOf(address: string) {
  const [path = "/", query = ""] = address.split("?");
  let found = { area: -1, page: -1, own: "" };
  router.order.forEach((pages, area) => {
    pages.forEach((own, page) => {
      const holds = path === own || (own !== "/" && path.startsWith(`${own}/`));
      if (holds && own.length > found.own.length) found = { area, page, own };
    });
  });
  const inPath = path === found.own ? "" : path.slice(found.own.length + 1);
  return {
    ...found,
    matter: inPath || (new URLSearchParams(query).get(router.openName ?? "open") ?? ""),
  };
}

/** Which movement leads from one address to another. */
function stepBetween(from: string, to: string): Step | null {
  const [before, after] = [placeOf(from), placeOf(to)];
  if (before.area !== after.area) return after.area > before.area ? "right" : "left";
  if (before.page !== after.page) return after.page > before.page ? "beside-right" : "beside-left";
  if (before.matter === after.matter) return null;
  if (!before.matter) return "open";
  if (!after.matter) return "close";
  return "next";
}

/** The focus goes with the person: to the head of the matter that is open now, and back to its row. */
function follow(from: string, step: Step | null) {
  if (step === "open" || step === "next" || step === "previous") {
    if (document.activeElement?.closest("[data-docket-case]")) return;
    document
      .querySelector<HTMLElement>("[data-docket-case] h1[tabindex]")
      ?.focus({ preventScroll: true });
  } else if (step === "close") {
    const { matter } = placeOf(from);
    [...document.querySelectorAll<HTMLElement>("[data-docket-list] a[href]")]
      .find((one) => {
        const [path = "", query] = (one.getAttribute("href") ?? "").split("?");
        const open = new URLSearchParams(query).get(router.openName ?? "open");
        return open ? open === matter : path.endsWith(`/${matter}`);
      })
      ?.focus();
  } else if (step && document.activeElement === document.body) {
    // A link inside a matter can lead into another function, and it is gone then.
    (
      document.querySelector<HTMLElement>("[data-docket-case] h1[tabindex]") ??
      document.getElementById("docket-page")
    )?.focus({ preventScroll: true });
  }
}

/** Shows the way between two addresses, for a change that the project makes itself, such as "back". */
export function travel(from: string, to: string, change: () => unknown, step?: Step) {
  const way = step ?? stepBetween(from, to);
  // A router can stay where it is, for example to ask about a form that is not saved.
  move(router.movesItself ? null : way, change, () => {
    const went = router.current() !== from;
    if (went) follow(from, way);
    return went;
  });
}

/** Goes to an address. `step` says another movement than the one that follows from the two places. */
export function navigate(to: string, step?: Step) {
  if (isOutside(to)) return window.location.assign(to);
  const from = router.current();
  if (from !== to) travel(from, to, () => router.go(to), step);
}

/** What a press on a link does. The browser keeps what is its own: a new tab, and an address outside. */
export function press(event: MouseEvent<HTMLAnchorElement>, to: string, step?: Step) {
  const isForBrowser = isOutside(to) || (event.currentTarget.target || "_self") !== "_self";
  if (isForBrowser || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigate(to, step);
}
