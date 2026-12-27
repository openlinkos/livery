import { useSyncExternalStore } from "react";
import { move } from "./move";

/** Light, dark, or whatever the system says. */
export type Mode = "light" | "dark" | "system";

const key = "livery-mode";
const listeners = new Set<() => void>();

const readMode = (): Mode => {
  const asked = document.documentElement.dataset.mode;
  return asked === "light" || asked === "dark" ? asked : "system";
};

const dark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;
const seen = (mode: Mode) => (mode === "system" ? (dark() ? "dark" : "light") : mode);

function apply(mode: Mode) {
  if (mode === "system") delete document.documentElement.dataset.mode;
  else document.documentElement.dataset.mode = mode;
  for (const listener of listeners) listener();
}

/** Puts back the choice of the last visit. Call it before the first page is drawn. */
export function restoreMode() {
  try {
    const kept = window.localStorage.getItem(key);
    if (kept === "light" || kept === "dark") apply(kept);
  } catch {
    // Without storage the system decides.
  }
}

export function setMode(mode: Mode) {
  const change = () => apply(mode);
  if (seen(mode) === seen(readMode())) change();
  else move({ kind: "mode" }, change);
  try {
    if (mode === "system") window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, mode);
  } catch {
    // The choice lasts until the page is closed.
  }
}

export function useMode(): Mode {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    readMode,
    () => "system",
  );
}
