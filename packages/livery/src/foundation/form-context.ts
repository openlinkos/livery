import { createContext, type RefObject, useEffect, useId, useState } from "react";

/** A `Field` with an error, as its form names it and leads to it. */
export interface WrongField {
  readonly label: string;
  readonly element: HTMLElement;
}

/** Tells the form around a field that the field is wrong. What it gives back takes that back. */
export const FormContext = createContext<((field: WrongField) => () => void) | undefined>(
  undefined,
);

/**
 * The buttons of a dialog stand under its content, so one with `submit` is outside the form that it
 * is meant for. The form in the content says its id with `NoteForm`, and the button finds it in
 * `SubmitContext`.
 */
export const NoteForm = createContext<((id: string | undefined) => void) | undefined>(undefined);
export const SubmitContext = createContext<string | undefined>(undefined);

/**
 * The id of the form in a surface, for the buttons beside it: that of a `Form`, which says it with
 * the second value, or that of a plain `form`, which cannot say anything and is looked for.
 */
export function useFormInside(surface: RefObject<HTMLElement | null>) {
  const [noted, noteForm] = useState<string>();
  const [found, setFound] = useState<string>();
  const id = useId();
  useEffect(() => {
    const root = surface.current;
    if (!root || noted) return;
    const look = () => {
      const form = root.querySelector<HTMLFormElement>("form:not([data-livery])");
      if (form && !form.id) form.id = id;
      setFound(form?.id);
    };
    look();
    // It can come later, when something has been loaded.
    const observer = new MutationObserver(look);
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [surface, noted, id]);
  return [noted ?? found, noteForm] as const;
}
