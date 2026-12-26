"use client";

import {
  rootAttributes,
  type StackProps,
  stack,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useOrder } from "../../foundation/index.ts";

export function Stack(props: StackProps) {
  const { children, gap, align, ref } = withDefaults(stack, props);
  const [list, order] = useOrder(children, ref);
  return (
    <div {...rootAttributes(stack, { gap, align })} ref={list}>
      {children}
      {order}
    </div>
  );
}
