import { type RefObject, useEffect, useRef } from "react";

/** The forms in it, and what their named fields hold. */
function readForms(root: HTMLElement) {
  const forms = [...root.querySelectorAll("form")];
  const values = forms.map((form) =>
    [...new FormData(form)].map(([name, value]) => [
      name,
      typeof value === "string" ? value : [value.name, value.size, value.lastModified],
    ]),
  );
  return { forms, values: JSON.stringify(values) };
}

type Forms = ReturnType<typeof readForms>;

/** A drawer that goes on to another entry has other forms, which start anew. */
const areSame = (a: Forms, b: Forms) =>
  a.forms.length === b.forms.length && a.forms.every((form, index) => form === b.forms[index]);

const refused = '[data-livery="form.problem"], [aria-invalid="true"]';

/**
 * Whether a person entered something into a form in the content that is not sent. The project does
 * not have to say it for fields with a name, which it leaves to the form.
 *
 * What a field holds before the first key or press is where it started, also when that came late.
 */
export function useEntered(content: RefObject<HTMLElement | null>) {
  const start = useRef<Forms>(undefined);
  const sent = useRef<string>(undefined);
  const begin = () => {
    if (!content.current) return;
    const now = readForms(content.current);
    if (start.current && areSame(start.current, now)) return;
    start.current = now;
    sent.current = undefined;
  };
  const send = () => {
    if (content.current) sent.current = readForms(content.current).values;
  };
  return {
    /** For the element with the content. They also hear what happens in a menu that a field opened. */
    listeners: { onKeyDownCapture: begin, onPointerDownCapture: begin, onSubmitCapture: send },
    entered(): boolean {
      const root = content.current;
      if (!root || start.current === undefined) return false;
      const now = readForms(root);
      if (!areSame(start.current, now) || now.values === start.current.values) return false;
      return now.values !== sent.current || root.querySelector(refused) !== null;
    },
  };
}

/** Lets a dialog ask what only its content knows. */
export function useAnswer(
  place: RefObject<(() => boolean) | undefined>,
  answer: () => boolean,
): void {
  useEffect(() => {
    place.current = answer;
    return () => {
      place.current = undefined;
    };
  });
}
