import { createContext, type PointerEvent, useContext } from "react";
import { report } from "./report.ts";

interface FieldContext {
  readonly required: boolean;
  readonly invalid: boolean;
}

export const FieldContext = createContext<FieldContext | undefined>(undefined);

/**
 * What a control has to know about the `Field` it stands in. Base UI connects label, help and error
 * with its own controls; this is for what the control shows itself. `label` is the control's own
 * name for when there is no field.
 */
export function useField(component: string, label: string | undefined): FieldContext {
  const field = useContext(FieldContext);
  if (!field && !label) {
    report(`${component} has no name. Put it into a Field, or give it a label.`);
  }
  return field ?? { required: false, invalid: false };
}

const presses = "input, textarea, button, a, [role=spinbutton]";

/**
 * For the root of a control of the family `field`: a press on the frame beside the text goes to the
 * text, as it does in a plain input.
 */
export function pressFrame(event: PointerEvent<HTMLElement>): void {
  if (event.target instanceof Element && event.target.closest(presses)) return;
  event.preventDefault();
  event.currentTarget
    .querySelector<HTMLElement>("input:not([aria-hidden]), textarea, [role=spinbutton]")
    ?.focus();
}
