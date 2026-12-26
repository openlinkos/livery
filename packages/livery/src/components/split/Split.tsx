"use client";

import {
  partAttributes,
  rootAttributes,
  type SplitProps,
  split,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useArrange } from "../../foundation/index.ts";

export function Split(props: SplitProps) {
  const { children, side, sidePosition, sideWidth, gap, ref } = withDefaults(split, props);
  const arrange = useArrange(split);
  const main = <div {...partAttributes(split, "main")}>{children}</div>;
  const beside = <div {...partAttributes(split, "side")}>{side}</div>;
  // Read, and gone through with Tab, in the order in which they are seen beside each other.
  const parts = sidePosition === "start" ? { side: beside, main } : { main, side: beside };
  return (
    <div {...rootAttributes(split, { sidePosition, sideWidth, gap })} ref={ref}>
      {arrange("root", parts)}
    </div>
  );
}
