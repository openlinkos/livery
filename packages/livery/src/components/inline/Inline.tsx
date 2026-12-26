"use client";

import {
  type InlineProps,
  inline,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useOrder } from "../../foundation/index.ts";

export function Inline(props: InlineProps) {
  const { children, gap, align, distribute, ref } = withDefaults(inline, props);
  const [list, order] = useOrder(children, ref);
  return (
    <div {...rootAttributes(inline, { gap, align, distribute })} ref={list}>
      {children}
      {order}
    </div>
  );
}
