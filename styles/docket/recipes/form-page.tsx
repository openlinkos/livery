import type { FormEvent, ReactNode } from "react";
import { BackLink } from "../components/back-link";
import { Button } from "../components/button";
import { Foot } from "../components/foot";

export interface FormPageProps {
  /** The title of the page. */
  title: string;
  /** Where the form was opened from. */
  back: { to: string; label: string; onLeave?: () => void };
  /** The field that gives the matter its name: a Field with a TextField that has `matter`. */
  name: ReactNode;
  /** The other fields, in Bands. */
  children: ReactNode;
  onSubmit: () => void;
  /** The words of the main action: the verb and the thing. */
  submit: string;
  cancel: string;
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
  return (
    <form
      noValidate
      className="docket-form"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="docket-case" data-docket-case>
        <header className="docket-form-head">
          <div>
            <h1>{title}</h1>
            {back.onLeave ? (
              <Button kind="quiet" small onClick={back.onLeave}>
                {back.label}
              </Button>
            ) : (
              <BackLink to={back.to}>{back.label}</BackLink>
            )}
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
