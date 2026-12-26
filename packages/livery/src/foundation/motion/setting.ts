import type { MotionSetting } from "@openlinkos/livery-spec/runtime";
import { useLayoutEffect } from "react";

/** The setting that holds now, with the wish of the system. Read by what runs outside of React. */
let current: MotionSetting = "full";
export const motionNow = (): MotionSetting => current;

const question = "(prefers-reduced-motion: reduce)";

/** Says on the document how much may move. `reset.css` holds every style to it. */
export function useMotionSetting(wanted: MotionSetting): void {
  useLayoutEffect(() => {
    const system = matchMedia(question);
    const root = document.documentElement;
    const write = () => {
      current = wanted === "full" && system.matches ? "reduced" : wanted;
      root.dataset.motion = current;
    };
    write();
    system.addEventListener("change", write);
    return () => {
      system.removeEventListener("change", write);
      delete root.dataset.motion;
      current = "full";
    };
  }, [wanted]);
}
