import type { FormEvent, ReactNode } from "react";
import { isFilledIn } from "../lib/required";

export interface SignInPageProps {
  /** The name of the application, as large as the plane allows. */
  name: string;
  /** Its mark, drawn large behind the name. */
  mark?: ReactNode;
  /** One or two facts that hold now, so that a person knows which place this is. */
  facts?: ReactNode;
  title: string;
  /** What is wrong with what was entered, as a Callout. */
  wrong?: ReactNode;
  /** The fields. */
  children: ReactNode;
  /** It is not called while a Field with `required` is empty. */
  onSubmit: () => void;
  /** The ways in: the main action last. */
  answers: ReactNode;
  /** Links to what somebody looks for who cannot sign in. */
  links?: ReactNode;
}

/** The door: the name of the place on one plane, the fields on the other, the way in at the foot. */
export function SignInPage({
  name,
  mark,
  facts,
  title,
  wrong,
  children,
  onSubmit,
  answers,
  links,
}: SignInPageProps) {
  return (
    <main className="docket-door">
      <section className="docket-door-place" data-plane="frame">
        {mark}
        <p>{name}</p>
        {facts}
      </section>
      <form
        noValidate
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          if (isFilledIn(event.currentTarget)) onSubmit();
        }}
      >
        <div className="docket-door-fields">
          <h1>{title}</h1>
          {wrong}
          {children}
          {links && <div className="docket-door-links">{links}</div>}
        </div>
        <footer className="docket-foot" data-plane="frame">
          <div className="docket-foot-answers">{answers}</div>
        </footer>
      </form>
    </main>
  );
}
