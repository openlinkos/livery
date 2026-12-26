import { shortcut } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { findParts, getPart, mount } from "../mount.ts";
import { spoken } from "../shared/spoken.ts";
import { defineSuite } from "../suite.ts";

/** Pretends to be another computer, in the way that browsers name it. */
async function onComputer(platform: string, callback: () => Promise<void>): Promise<void> {
  Object.defineProperty(navigator, "platform", { configurable: true, value: platform });
  try {
    await callback();
  } finally {
    Reflect.deleteProperty(navigator, "platform");
  }
}

const keys = () => findParts(shortcut, "key").map((key) => key.textContent);

export const shortcutSuite = defineSuite(shortcut, {
  base: { keys: "mod+k" },
  reach: { between: { props: { keys: "g m" } } },
  checks: {
    computer: {
      requires: "shows the keys as they are called on this computer, in the order usual there",
      async run(target) {
        for (const [platform, expected] of [
          ["MacIntel", ["⌃", "⌥", "⇧", "⌘", "K"]],
          ["iPhone", ["⌃", "⌥", "⇧", "⌘", "K"]],
          ["Win32", ["Ctrl", "Alt", "Shift", "K"]],
          ["Linux x86_64", ["Ctrl", "Alt", "Shift", "K"]],
        ] as const) {
          await onComputer(platform, async () => {
            await mount(target, "Shortcut", { keys: "shift+mod+alt+ctrl+k" });
            expect(keys(), platform).toEqual(expected);
          });
        }
      },
    },
    spoken: {
      requires: "is read in words and not in signs, once",
      async run(target) {
        for (const [platform, written, read] of [
          ["MacIntel", "mod+k", "Command K"],
          ["MacIntel", "alt+up", "Option Up arrow"],
          ["Win32", "mod+k", "Ctrl K"],
          ["Win32", "g m", "G then M"],
        ] as const) {
          await onComputer(platform, async () => {
            await mount(target, "Shortcut", { keys: written });
            expect(spoken(getPart(shortcut, "root")), `"${written}" on ${platform}`).toBe(read);
          });
        }
      },
    },
    names: {
      requires: "knows every key that the interface names, and shows other keys as they are",
      async run(target) {
        await onComputer("Win32", async () => {
          for (const [written, shown] of [
            ["enter", "Enter"],
            ["escape", "Esc"],
            ["page-down", "Page Down"],
            ["left", "←"],
            ["f5", "F5"],
            ["?", "?"],
            ["shift+plus", "Shift +"],
            ["ß", "ß"],
          ] as const) {
            await mount(target, "Shortcut", { keys: written });
            expect(keys().join(" "), written).toBe(shown);
          }
        });
      },
    },
  },
});
