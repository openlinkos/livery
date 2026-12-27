import type { FormEvent, ReactNode } from "react";
import { Button } from "../components/button";
import { Callout } from "../components/record";

export interface SignInPageProps {
  brand: { name: string; mark: ReactNode };
  title: string;
  /** What was wrong with the last try. */
  error?: string;
  onSubmit: () => void;
  submit: string;
  busy?: boolean;
  /** Other ways in, under the main one. */
  other?: ReactNode;
  /** Under the card: a way out for whoever came here by mistake. */
  foot?: ReactNode;
  children: ReactNode;
}

/** The door: one narrow sheet on the ground, with nothing beside it. */
export function SignInPage({
  brand,
  title,
  error,
  onSubmit,
  submit,
  busy,
  other,
  foot,
  children,
}: SignInPageProps) {
  const send = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };
  return (
    <main className="ledger-door">
      <form className="ledger-door-sheet" noValidate onSubmit={send}>
        <p className="ledger-door-brand">
          {brand.mark}
          {brand.name}
        </p>
        <h1>{title}</h1>
        {error && <Callout tone="danger">{error}</Callout>}
        <div className="ledger-fields">{children}</div>
        <div className="ledger-door-actions">
          <Button kind="main" type="submit" busy={busy}>
            {submit}
          </Button>
          {other}
        </div>
      </form>
      {foot && <p className="ledger-door-foot">{foot}</p>}
    </main>
  );
}
