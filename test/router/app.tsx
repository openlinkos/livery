/**
 * An application with a router of its own, as a project has one. The test bundles it once with the files of each
 * style, and `style:navigation` and `style:link` then are those of the style.
 *
 * What the router does is said in the query of the first address: `?draws=` how it draws the next page, and
 * `?refuses` when it stays where it is, as for a form that is not saved.
 */

import { Link } from "style:link";
import { connect, navigate } from "style:navigation";
import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

const asked = new URLSearchParams(window.location.search);
const draws = asked.get("draws") ?? "at once";
const refuses = asked.has("refuses");

/** What happened, in its order. The test reads it. */
const story: string[] = [];
Object.assign(window, { story, navigate });
const start = document.startViewTransition.bind(document);
document.startViewTransition = ((update: () => unknown) => {
  story.push("movement begins");
  const transition = start(async () => {
    await update();
    story.push(`movement shows ${document.querySelector("h1")?.textContent}`);
  });
  transition.ready.then(
    () => story.push("movement"),
    () => story.push("no movement"),
  );
  return transition;
}) as typeof document.startViewTransition;

let shown = window.location.pathname;
const listeners = new Set<() => void>();
const draw = () => {
  shown = window.location.pathname;
  for (const one of listeners) one();
  story.push(`drawn ${shown}`);
};
const wait = (time: number) => new Promise<void>((done) => setTimeout(done, time));

connect({
  href: (to) => `/base${to}`.replace("/base/", "/"),
  go: (to) => {
    story.push(`go ${to}`);
    if (refuses) return;
    window.history.pushState(null, "", to);
    if (draws === "at once") return flushSync(draw);
    // React Router says that it is done a moment before React has drawn the page.
    if (draws === "after it is done") return wait(40).then(() => void wait(20).then(draw));
    return wait(draws === "slowly" ? 900 : 40).then(() => flushSync(draw));
  },
  current: () => window.location.pathname,
  order: [["/"], ["/orders"], ["/people"]],
  movesItself: draws === "by itself" || undefined,
});

function App() {
  const path = useSyncExternalStore(
    (listen) => {
      listeners.add(listen);
      return () => listeners.delete(listen);
    },
    () => shown,
  );
  return (
    <main id="docket-page">
      <h1 tabIndex={-1}>{path === "/orders" ? "Orders" : "Start"}</h1>
      <Link to="/orders">Orders</Link>
      <Link to="https://elsewhere.example/orders">Elsewhere</Link>
      <Link to="/orders" target="_blank">
        Orders in a new tab
      </Link>
    </main>
  );
}

createRoot(document.body.appendChild(document.createElement("div"))).render(<App />);
