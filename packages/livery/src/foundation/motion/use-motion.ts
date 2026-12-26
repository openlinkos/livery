import type { MotionSetting } from "@openlinkos/livery-spec/runtime";
import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { startMotion } from "./engine.ts";
import { followPointer } from "./pointer.ts";
import { useMotionSetting } from "./setting.ts";
import { watchLinks } from "./turning.tsx";

const never = () => () => {};

/** Everything that moves, for as long as the provider is there. */
export function useMotion(setting: MotionSetting): void {
  useMotionSetting(setting);
  // What a server has sent is on the screen already, and does not come in again.
  const wasSent = useSyncExternalStore(
    never,
    () => false,
    () => true,
  );
  const isNew = useRef(!wasSent);
  useLayoutEffect(() => {
    const ends = [startMotion(isNew.current), followPointer(), watchLinks()];
    isNew.current = false;
    return () => {
      for (const end of ends) end();
    };
  }, []);
}
