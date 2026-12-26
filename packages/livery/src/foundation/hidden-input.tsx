import { type ComponentProps, type RefObject, useEffect, useLayoutEffect, useRef } from "react";

/**
 * An input of the browser for a control that has none. It takes part in forms with the value as text,
 * and in the `Field` around it: the label leads here, and `onFocus` from here to what a person
 * sees. Assistive technology does not know about it.
 */
export function HiddenInput({
  input,
  value,
  root,
  onFocus,
  onReset,
}: {
  /** What `Field.Control` of Base UI wants on its input. */
  readonly input: ComponentProps<"input">;
  readonly value: string;
  readonly root: RefObject<HTMLElement | null>;
  readonly onFocus: () => void;
  /** Called when the form is reset. A control that keeps its value itself goes back to the first. */
  readonly onReset: () => void;
}) {
  const latest = useRef(onReset);
  useLayoutEffect(() => {
    latest.current = onReset;
  });
  useEffect(() => {
    const form = root.current?.closest("form");
    const reset = () => latest.current();
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [root]);
  return (
    <input
      {...input}
      data-livery-hidden=""
      aria-hidden="true"
      tabIndex={-1}
      value={value}
      // React wants to know what happens when it is changed. Nobody can.
      onChange={() => {}}
      onFocus={onFocus}
    />
  );
}

/** The first piece of a field that takes the focus. */
export function firstSegment(root: RefObject<HTMLElement | null>): HTMLElement | null {
  return root.current?.querySelector<HTMLElement>('[role="spinbutton"]') ?? null;
}

/**
 * The name for what a person sees. At the first render the field does not know its label yet, so it
 * is taken from the hidden input, to which the label belongs.
 */
export function nameOf(input: ComponentProps<"input">): {
  readonly "aria-label"?: string;
  readonly "aria-labelledby"?: string;
} {
  const { "aria-labelledby": labelledBy, "aria-label": label, id } = input;
  if (labelledBy) return { "aria-labelledby": labelledBy };
  if (label) return { "aria-label": label };
  return id ? { "aria-labelledby": id } : {};
}
