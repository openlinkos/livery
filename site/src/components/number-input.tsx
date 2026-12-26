import { Field, NumberInput } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

function Port() {
  const [port, setPort] = useState<number | null>(70_000);
  const right = port !== null && port >= 1 && port <= 65_535;
  return (
    <Field
      label="Port"
      help="From 1 to 65535."
      error={right ? undefined : port === null ? "Enter a port." : "A port is at most 65535."}
    >
      <NumberInput value={port} onValueChange={setPort} min={1} max={65_535} />
    </Field>
  );
}

export const examples: readonly Example[] = [
  {
    title: "With a unit, in steps of a half",
    Show: () => (
      <Field label="Memory">
        <NumberInput unit="GB" min={0.5} step={0.5} defaultValue={4} />
      </Field>
    ),
  },
  { title: "Outside of what is allowed", Show: Port },
  {
    title: "Empty has a meaning",
    Show: () => <NumberInput label="Connections at most" min={1} placeholder="No limit" />,
  },
  {
    title: "Not available, and only to read",
    Show: () => (
      <>
        <NumberInput label="Not available" defaultValue={30} unit="天" disabled />
        <NumberInput label="Only to read" defaultValue={30} unit="天" readOnly />
      </>
    ),
  },
];
