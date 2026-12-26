import { DateTimeInput, Field } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

function Kept() {
  const [value, setValue] = useState<string | null>("2026-03-01T08:00:00Z");
  return (
    <Field label="Starts" help={`Gives ${value ?? "null"}`}>
      <DateTimeInput clearable value={value} onValueChange={setValue} />
    </Field>
  );
}

export const examples: readonly Example[] = [
  { title: "A moment", Show: Kept },
  {
    title: "A day",
    Show: () => (
      <Field label="Expires" help="Leave it empty for a key that does not expire.">
        <DateTimeInput type="day" />
      </Field>
    ),
  },
  {
    title: "Within limits, required, and wrong",
    Show: () => (
      <>
        <Field label="Leave until" required>
          <DateTimeInput type="day" min="2026-03-05" max="2026-03-20" defaultValue="2026-03-10" />
        </Field>
        <Field label="Ends" error="The end has to be after the start.">
          <DateTimeInput defaultValue="2026-02-01T08:00:00Z" />
        </Field>
      </>
    ),
  },
  {
    title: "Not available, and only to read",
    Show: () => (
      <>
        <DateTimeInput label="Starts" defaultValue="2026-03-01T08:00:00Z" disabled />
        <DateTimeInput label="Starts" defaultValue="2026-03-01T08:00:00Z" readOnly />
      </>
    ),
  },
];
