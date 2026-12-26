import { type ReactNode, type Ref, type RefCallback, useRef } from "react";
import { useBothRefs } from "../refs.ts";
import { KeepsOrder, type KeepsOrderProps } from "./KeepsOrder.tsx";

/**
 * For the element that holds the entries of a list: its ref, and what has to stand anywhere in the
 * component. When the entries are others, each one is seen going to its new place.
 */
export function useOrder<Target extends Element>(
  entries: unknown,
  ref?: Ref<Target>,
  options?: Pick<KeepsOrderProps, "parts" | "scrolls">,
): readonly [RefCallback<Target>, ReactNode] {
  const list = useRef<Target>(null);
  return [useBothRefs(list, ref), <KeepsOrder key="order" list={list} of={entries} {...options} />];
}
