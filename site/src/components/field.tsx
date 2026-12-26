import { Field, Grid, NumberInput, Select, TextInput } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";
import { Room } from "../room.tsx";

function Checked() {
  const [host, setHost] = useState("db primary");
  const error = host.includes(" ") ? "A host name has no spaces. Take them out." : undefined;
  return (
    <Field label="Host" help="As it is known in the network." error={error} required>
      <TextInput value={host} onValueChange={setHost} />
    </Field>
  );
}

export const examples: readonly Example[] = [
  {
    title: "Label above, with help",
    Show: () => (
      <Field label="Name" help="As it appears in lists. Can be changed later.">
        <TextInput defaultValue="api-gateway" />
      </Field>
    ),
  },
  { title: "Wrong until the space is gone", Show: Checked },
  {
    title: "Beside each other: the controls stand at one height",
    Show: () => (
      <Room>
        <Grid columns="3">
          <Field label="Method">
            <Select
              defaultValue="get"
              items={[
                { id: "get", label: "GET" },
                { id: "post", label: "POST" },
              ]}
            />
          </Field>
          <Field label="Port" help="From 1 to 65535." error="A port is at most 65535.">
            <NumberInput defaultValue={99_999} />
          </Field>
          <Field label="Accepted answers" help="Status codes or ranges of them, such as 200-299.">
            <TextInput defaultValue="200-299" />
          </Field>
        </Grid>
      </Room>
    ),
  },
  {
    title: "Label beside, as for settings",
    Show: () => (
      <Field
        label="Time zone"
        help="Used for schedules and reports. Times in logs are always in UTC."
        labelPosition="beside"
      >
        <TextInput defaultValue="Europe/Berlin" />
      </Field>
    ),
  },
];
