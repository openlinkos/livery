import { Field, Textarea } from "@openlinkos/livery";
import type { Example } from "../example.ts";

const key =
  "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIExampleExampleExampleExampleExample deploy@laptop";

export const examples: readonly Example[] = [
  {
    title: "For people",
    Show: () => (
      <Field label="Reason" help="Everyone who gets the alert can read it.">
        <Textarea defaultValue="The disk of db-primary was full. We moved the backups to another volume." />
      </Field>
    ),
  },
  {
    title: "For machines",
    Show: () => (
      <Field label="Public key" help="Starts with “ssh-ed25519” or “ssh-rsa”.">
        <Textarea type="code" defaultValue={key} />
      </Field>
    ),
  },
  {
    title: "Empty, alone, with a label that is read and not shown",
    Show: () => <Textarea label="备注" placeholder="看到了什么？" />,
  },
  {
    title: "Not accepted",
    Show: () => (
      <Field label="Allowed addresses" error="Line 2 is not an address: 10.0.0.300">
        <Textarea type="code" defaultValue={"10.0.0.0/24\n10.0.0.300\n192.168.1.0/24"} />
      </Field>
    ),
  },
  {
    title: "Not available, and only to read",
    Show: () => (
      <>
        <Textarea label="Not available" defaultValue="Planned maintenance" disabled />
        <Textarea label="Only to read" defaultValue="Planned maintenance" readOnly />
      </>
    ),
  },
];
