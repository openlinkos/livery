import { useSyncExternalStore } from "react";
import { move } from "./move";

/** What the person chose: light, dark, or whatever the system has. */
export type Mode = "light" | "dark" | "system";

const place = "docket-mode";
const told = new Set<() => void>();

const now = (): Mode => {
  const mode = document.documentElement.dataset.mode;
  return mode === "light" || mode === "dark" ? mode : "system";
};

const write = (mode: Mode) => {
  if (mode === "system") delete document.documentElement.dataset.mode;
  else document.documentElement.dataset.mode = mode;
};

/** Changes the mode. The new one comes down over the page like a blind. */
export function setMode(mode: Mode) {
  move("mode", () => {
    write(mode);
    for (const tell of told) tell();
  });
  try {
    if (mode === "system") localStorage.removeItem(place);
    else localStorage.setItem(place, mode);
  } catch {
    // A browser that keeps nothing starts with the mode of the system next time.
  }
}

/** Call it once before the first page is drawn. A mode that is already on the root element stays. */
export function restoreMode() {
  if (now() !== "system") return;
  try {
    const kept = localStorage.getItem(place);
    if (kept === "light" || kept === "dark") write(kept);
  } catch {
    // See setMode.
  }
}

export const useMode = (): Mode =>
  useSyncExternalStore(
    (tell) => {
      told.add(tell);
      return () => told.delete(tell);
    },
    now,
    () => "system",
  );
