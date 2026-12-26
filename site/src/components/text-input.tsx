import { Field, TextInput } from "@openlinkos/livery";
import type { Example } from "../example.ts";

export const examples: readonly Example[] = [
  {
    title: "Alone, with a label that is read and not shown",
    Show: () => <TextInput label="Name of the new tag" placeholder="production" icon="tag" />,
  },
  {
    title: "What is always the same stands beside the text",
    Show: () => (
      <Field label="Address">
        <TextInput prefix="https://" suffix=".example.com" defaultValue="grafana" />
      </Field>
    ),
  },
  {
    title: "Not available, and only to read",
    Show: () => (
      <>
        <TextInput label="Not available" defaultValue="api-gateway" disabled />
        <TextInput label="Only to read" defaultValue="api-gateway" readOnly />
      </>
    ),
  },
];
