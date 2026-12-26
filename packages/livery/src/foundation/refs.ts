import { type Ref, type RefCallback, useCallback } from "react";

/** One ref for an element that both the component and the project want. */
export function useBothRefs<Target extends Element>(
  one: Ref<Target> | undefined,
  other: Ref<Target> | undefined,
): RefCallback<Target> {
  return useCallback(
    (element: Target) => {
      const undo = [give(one, element), give(other, element)];
      return () => {
        for (const step of undo) step();
      };
    },
    [one, other],
  );
}

function give<Target>(ref: Ref<Target> | undefined, element: Target): () => void {
  if (typeof ref === "function") {
    const undo = ref(element);
    return typeof undo === "function" ? undo : () => ref(null);
  }
  if (ref) ref.current = element;
  return () => {
    if (ref) ref.current = null;
  };
}
