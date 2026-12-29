import { type FormEvent, type ReactNode, useEffect, useRef } from "react";
import { BackLink } from "../components/back-link";
import { Button } from "../components/button";
import { Foot } from "../components/foot";
import { isFilledIn } from "../lib/required";

export interface FormPageProps {
  /** The title of the page. */
  title: string;
  /** Where the form was opened from. `onLeave` asks first, when something was typed. */
  back: { to: string; label: string; onLeave?: () => void };
  /**
   * The field that gives the matter its name: a Field with a TextField that has `matter`. A matter without a
   * name of its own, such as a report, has none here, and the title is as large as the name would be.
   */
  name?: ReactNode;
  /** The other fields, in Bands. */
  children: ReactNode;
  /**
   * Says whether everything was right. If not, the focus goes to the first field that is wrong. It may wait
   * for a server, and then `busy` is set for that time. It is not called while a Field with `required` is empty.
   */
  onSubmit: () => boolean | Promise<boolean>;
  /** The words of the main action: the verb and the thing. */
  submit: string;
  cancel: string;
  /** Escape does it too, so it asks first when something was typed. */
  onCancel: () => void;
  busy?: boolean;
}

/**
 * A matter with blanks: what is filled in stands where it will be read. It opens beside the list like a
 * matter, and its main action is at the foot.
 */
export function FormPage({
  title,
  back,
  name,
  children,
  onSubmit,
  submit,
  cancel,
  onCancel,
  busy,
}: FormPageProps) {
  const form = useRef<HTMLFormElement>(null);
  // Escape leaves the form, as the button does. What lies over the form has the key first, and so has a
  // search with something in it.
  const leave = useRef(onCancel);
  leave.current = onCancel;
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const at = event.target as HTMLElement;
      if (at.matches?.("[type=search], [aria-expanded=true]")) return;
      if (document.querySelector("[role=dialog], [role=alertdialog], [role=listbox], [role=menu]"))
        return;
      leave.current();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);
  // The form begins in its first field, which is the name when there is one. Under a finger the focus would
  // open the keyboard over the page.
  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    form.current
      ?.querySelector<HTMLElement>(
        ":is(.docket-form-head, .docket-band) :is(input:not([aria-hidden]), button, textarea)",
      )
      ?.focus({ preventScroll: true });
  }, []);
  const send = async () => {
    if (!isFilledIn(form.current)) return;
    if (await onSubmit()) return;
    requestAnimationFrame(() =>
      form.current
        ?.querySelector<HTMLElement>(
          "[aria-invalid='true'], [data-invalid] :is(input, button, textarea)",
        )
        ?.focus(),
    );
  };
  return (
    <form
      ref={form}
      aria-label={title}
      noValidate
      className="docket-form"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        void send();
      }}
    >
      <div className="docket-case" data-docket-case>
        <header
          className="docket-form-head"
          data-plane="state"
          data-tone="neutral"
          data-named={name ? true : undefined}
        >
          <div>
            <h1>{title}</h1>
            <BackLink to={back.to} onLeave={back.onLeave}>
              {back.label}
            </BackLink>
          </div>
          {name}
        </header>
        {children}
      </div>
      <Foot
        answers={
          <>
            <Button onClick={onCancel}>{cancel}</Button>
            <Button kind="main" type="submit" busy={busy}>
              {submit}
            </Button>
          </>
        }
      />
    </form>
  );
}

export interface FormRowProps {
  /** Two or three short fields side by side. On a phone they stand under one another. */
  children: ReactNode;
}

export function FormRow({ children }: FormRowProps) {
  return <div className="docket-form-row">{children}</div>;
}
