import { tell } from "./browser.ts";
import { inEach, settled } from "./mount.ts";

/** Sets what a system tells the browser about its reader. Anything that is set stays set. */
async function emulate(changed: Readonly<Record<string, string>>): Promise<void> {
  const known = ["dark", "light", "reduce", "no-preference", "active", "none"];
  const features = ["prefers-color-scheme", "prefers-reduced-motion", "forced-colors"].map(
    (name) => ({
      name,
      value:
        changed[name] ?? known.find((value) => matchMedia(`(${name}: ${value})`).matches) ?? "",
    }),
  );
  await tell("Emulation.setEmulatedMedia", { features });
}

/** Runs the callback as on a device that is touched, where nothing can be pointed at. */
export async function byTouch(callback: () => Promise<void>): Promise<void> {
  await tell("Emulation.setTouchEmulationEnabled", { enabled: true });
  try {
    if (!matchMedia("(hover: none)").matches) {
      throw new Error("this browser cannot be told to be touched");
    }
    await callback();
  } finally {
    await tell("Emulation.setTouchEmulationEnabled", { enabled: false });
  }
}

/** Light, dark, and the few colours that a reader has chosen for all pages (forced colours). */
export type Look = "light" | "dark" | "forced colours";

/** Runs the callback with only the colours of the system, as in Windows' contrast themes. */
export async function inForcedColors(callback: () => Promise<void>): Promise<void> {
  await emulate({ "forced-colors": "active" });
  try {
    if (!matchMedia("(forced-colors: active)").matches) {
      throw new Error("this browser cannot be told to force its colours");
    }
    await settled();
    await callback();
  } finally {
    await emulate({ "forced-colors": "none" });
  }
}

/** Runs the callback as for a person who has asked the system for less movement. */
export async function withLessMovement(callback: () => Promise<void>): Promise<void> {
  const name = "prefers-reduced-motion";
  const before = matchMedia(`(${name}: reduce)`).matches ? "reduce" : "no-preference";
  await emulate({ [name]: "reduce" });
  try {
    if (!matchMedia(`(${name}: reduce)`).matches) {
      throw new Error("this browser cannot be told to move less");
    }
    await callback();
  } finally {
    await emulate({ [name]: before });
  }
}

export async function inEachLook(callback: (look: Look) => Promise<void>): Promise<void> {
  await inEach("mode", callback);
  await inForcedColors(() => callback("forced colours"));
}
