import type { ReactNode } from "react";
import { Button } from "../components/button";
import { Foot } from "../components/foot";
import { PageHead } from "./frame";

export interface SettingsPageProps {
  title: string;
  /** Bands, each with its Settings. */
  children: ReactNode;
  /** Something was changed and is not saved yet. */
  changed: boolean;
  onSave: () => void;
  /** Takes back what was changed since the last save. */
  onUndo: () => void;
  words: { save: string; undo: string; saved: string };
}

/** Choices that stay. All of them are saved together, at the foot. */
export function SettingsPage({
  title,
  children,
  changed,
  onSave,
  onUndo,
  words,
}: SettingsPageProps) {
  return (
    <main id="docket-page" className="docket-page" data-docket-page tabIndex={-1}>
      <PageHead title={title} />
      <div className="docket-settings">{children}</div>
      <Foot
        answers={
          <>
            {changed && <Button onClick={onUndo}>{words.undo}</Button>}
            <Button kind="main" disabled={!changed} onClick={onSave}>
              {changed ? words.save : words.saved}
            </Button>
          </>
        }
      />
    </main>
  );
}

export interface SettingProps {
  /** What is set. */
  name: string;
  /** What it does, when the name does not say it. */
  help?: ReactNode;
  /** A Field with `hideLabel`, or a Switch without help. */
  children: ReactNode;
}

/** One setting: its name and what it does at the beginning of the line, its control at the end. */
export function Setting({ name, help, children }: SettingProps) {
  return (
    <div className="docket-setting">
      {/* The name is read at the field. The help is read here. */}
      <p>
        <b aria-hidden>{name}</b>
        {help && <span>{help}</span>}
      </p>
      <div>{children}</div>
    </div>
  );
}
