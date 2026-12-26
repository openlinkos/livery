import { Field, Switch } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

/** Stands for a server that takes a moment, and refuses every second time. */
function Failing() {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const turn = (next: boolean) => {
    setOn(next);
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setError(next ? "The server did not answer. Nothing has changed." : "");
      if (next) setOn(false);
    }, 1200);
  };
  return (
    <Field label="Maintenance" help="Visitors see a page that says so." error={error}>
      <Switch value={on} onValueChange={turn} busy={busy} />
    </Field>
  );
}

export const examples: readonly Example[] = [
  {
    title: "On and off",
    Show: () => (
      <>
        <Switch
          label="Nightly backup"
          description="At two o’clock, to the machine in the other room."
          defaultValue
        />
        <Switch label="失败后自动重启" description="最多重试三次，每次间隔一分钟。" />
      </>
    ),
  },
  {
    title: "In settings, with the label of the field",
    Show: () => (
      <Field
        label="Restart by itself"
        help="When a run has failed, at most three times."
        labelPosition="beside"
      >
        <Switch defaultValue />
      </Field>
    ),
  },
  { title: "A change that fails", Show: Failing },
  {
    title: "Being carried out, read-only, and not available",
    Show: () => (
      <>
        <Switch label="Being turned on" defaultValue busy />
        <Switch label="Being turned off" busy />
        <Switch label="Read-only" defaultValue readOnly />
        <Switch
          label="Not available"
          description="The machine is not reachable."
          defaultValue
          disabled
        />
        <Switch label="Without words" labelHidden />
      </>
    ),
  },
];
