"use client";

import {
  type GridProps,
  grid,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useOrder } from "../../foundation/index.ts";

export function Grid(props: GridProps) {
  const { children, columns, gap, ref } = withDefaults(grid, props);
  const [list, order] = useOrder(children, ref);
  return (
    <div {...rootAttributes(grid, { columns, gap })} ref={list}>
      {children}
      {order}
    </div>
  );
}
