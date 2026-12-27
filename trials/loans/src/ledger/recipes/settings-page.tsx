import type { ReactNode } from "react";
import { Button } from "../components/button";

export interface SettingsPageProps {
  title: string;
  changed: boolean;
  onSave: () => void;
  onUndo: () => void;
  words: { save: string; undo: string };
  children: ReactNode;
}

/** Settings of one kind on one page, saved together. The bar that saves them stays in sight. */
export function SettingsPage({
  title,
  changed,
  onSave,
  onUndo,
  words,
  children,
}: SettingsPageProps) {
  return (
    <form
      className="ledger-settings"
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      <header className="ledger-page-head">
        <h1>{title}</h1>
      </header>
      {children}
      <footer className="ledger-settings-save">
        <Button kind="main" type="submit" disabled={!changed}>
          {words.save}
        </Button>
        {changed && (
          <Button kind="quiet" onClick={onUndo}>
            {words.undo}
          </Button>
        )}
      </footer>
    </form>
  );
}

/** Settings about one subject: its name at the left, and at the right each setting on a line of its own. */
export function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="ledger-settings-group">
      <h2>{title}</h2>
      <div>{children}</div>
    </section>
  );
}
