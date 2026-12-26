import { DurationInput, Field } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

function Interval() {
  const [interval, setInterval] = useState<number | null>(10);
  const error =
    interval === null
      ? "Enter how often to check."
      : interval < 30
        ? "The shortest interval is 30 seconds."
        : undefined;
  return (
    <Field label="Check every" help={`The value is ${interval}.`} error={error}>
      <DurationInput value={interval} onValueChange={setInterval} min={30} max={86_400} />
    </Field>
  );
}

export const examples: readonly Example[] = [
  { title: "The value is in seconds", Show: Interval },
  {
    title: "Minutes are enough, and at most two hours",
    Show: () => (
      <Field label="Remind me again after">
        <DurationInput precision="minute" max={7200} defaultValue={3600} />
      </Field>
    ),
  },
  {
    title: "Whole days",
    Show: () => (
      <Field label="Keep logs for">
        <DurationInput precision="day" min={86_400} defaultValue={2_592_000} />
      </Field>
    ),
  },
  { title: "Empty", Show: () => <DurationInput label="Give up after" placeholder="30" /> },
  {
    title: "Not available, and only to read",
    Show: () => (
      <>
        <DurationInput label="Not available" defaultValue={43_200} disabled />
        <DurationInput label="Only to read" defaultValue={43_200} readOnly />
      </>
    ),
  },
];
