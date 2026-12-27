import "./style.css";
import { CSPProvider } from "@base-ui/react/csp-provider";
import type { ComponentType } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { islands } from "./islands/index.ts";

/** In a long menu the present page is in sight. */
const menu = document.querySelector<HTMLDetailsElement>(".ledger-document-menu");
// Beside the text the menu is always open, and says so to a screen reader. Above it, it is closed.
const above = window.matchMedia("(max-width: 860px)");
const follow = () => menu?.toggleAttribute("open", !above.matches);
follow();
above.addEventListener("change", follow);
const here = menu?.querySelector<HTMLElement>("[aria-current]");
if (menu && here) menu.scrollTop = here.offsetTop - menu.clientHeight / 2;

/** A table or a block of code is a stop of the keyboard so that the keys can scroll it. When all of it is seen, it is none. */
const wide = document.querySelectorAll<HTMLElement>("main :is(pre, figure)[tabindex]");
const stops = new ResizeObserver((all) => {
  for (const { target } of all)
    (target as HTMLElement).tabIndex = target.scrollWidth > target.clientWidth ? 0 : -1;
});
for (const one of wide) stops.observe(one);

/**
 * Each part that a person can operate stands in the page as HTML already. React draws it again in the same
 * moment and with the same size. It is not hydrated, because the first picture depends on the window and on
 * the system, and because a strict policy refuses the styles that a library writes into the HTML.
 */
for (const place of document.querySelectorAll<HTMLElement>("[data-island]")) {
  const Island = islands[place.dataset.island as keyof typeof islands] as ComponentType<object>;
  const root = createRoot(place);
  flushSync(() =>
    root.render(
      <CSPProvider disableStyleElements>
        <Island {...JSON.parse(place.dataset.props ?? "{}")} />
      </CSPProvider>,
    ),
  );
}
