import "@openlinkos/livery/base.css";
import type { LiveryStyle } from "@openlinkos/livery";
import { createRoot, hydrateRoot } from "react-dom/client";
import { page } from "./page.tsx";

/** Takes the page over that a server has sent, or makes it when there is none. */
export function start(style?: LiveryStyle) {
  const root = document.querySelector("#root");
  if (!root) throw new Error("there is no #root");
  if (root.childElementCount === 0) createRoot(root).render(page(style));
  else {
    hydrateRoot(root, page(style), {
      onRecoverableError: (error) => console.error("recovered", error),
    });
  }
  requestAnimationFrame(() => document.documentElement.setAttribute("data-ready", ""));
}
