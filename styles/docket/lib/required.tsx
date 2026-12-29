import { createContext, use } from "react";

/** A Field with `required` tells its control, whichever that is, that something has to be in it. */
export const Required = createContext(false);
export const useRequired = () => use(Required);

type Control = HTMLInputElement | HTMLTextAreaElement;
/** Spaces are nothing, except in a password. */
export const isEmpty = (one: Control) =>
  one.validity.valueMissing ||
  (one.required && !/^(password|radio)$/.test(one.type) && !one.value.trim());

/** The controls without anything in them, in this part of the page, whose fields have `required`. */
export const emptyIn = (part: HTMLElement | null) =>
  [...(part?.querySelectorAll<Control>("[data-required] :is(input, textarea)") ?? [])].filter(
    (one) => one.willValidate && isEmpty(one),
  );

/**
 * Whether every field with `required` is filled in. Each one that is not says so. It hears of it by the same event
 * with which the browser refuses a form, so a form that a project makes itself is held as well.
 */
export function isFilledIn(part: HTMLElement | null): boolean {
  const empty = emptyIn(part);
  for (const one of empty) one.dispatchEvent(new Event("invalid", { cancelable: true }));
  return empty.length === 0;
}

let first: HTMLElement | undefined;
/**
 * Of all fields that were found empty, the first gets the focus, as soon as its sentence stands there. Somebody who
 * went to another field in the meantime stays in that one.
 */
export function goToFirst(one: HTMLElement) {
  if (first) return;
  first = one;
  const from = document.activeElement;
  requestAnimationFrame(() => {
    if (document.activeElement === from) first?.focus();
    first = undefined;
  });
}

/**
 * Stands in the form for a control that is a button, such as a calendar, and is empty as long as nothing was chosen
 * there. It comes right after the button, or after what the button stands in, and gives the focus to it.
 */
export function StandIn({ filled }: { filled: boolean }) {
  if (!useRequired()) return null;
  return (
    <input
      className="docket-unseen"
      aria-hidden
      tabIndex={-1}
      autoComplete="off"
      required
      value={filled ? "1" : ""}
      onChange={() => undefined}
      onFocus={(event) => {
        const beside = event.currentTarget.previousElementSibling;
        (beside?.querySelector<HTMLElement>("button") ?? (beside as HTMLElement | null))?.focus();
      }}
    />
  );
}
