import { Checkbox, Field } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

const topics = [
  { id: "failures", label: "Runs that fail" },
  { id: "costs", label: "Costs", description: "When a day costs more than usual" },
  { id: "releases", label: "新版本", description: "每次发布后立即通知" },
  { id: "phone", label: "Calls", description: "There is no number yet", disabled: true },
] as const;
const ids = ["db-primary", "db-replica", "worker-1"];

function All() {
  const [picked, setPicked] = useState<readonly string[]>(["db-replica"]);
  return (
    <>
      <Checkbox
        label="All machines"
        value={picked.length === ids.length}
        mixed={picked.length > 0 && picked.length < ids.length}
        onValueChange={(ticked) => setPicked(ticked ? ids : [])}
      />
      <Checkbox
        label="Machines"
        items={ids.map((id) => ({ id, label: id }))}
        value={picked}
        onValueChange={setPicked}
      />
    </>
  );
}

export const examples: readonly Example[] = [
  {
    title: "One thing",
    Show: () => (
      <Checkbox
        label="Send a copy to me"
        description="It goes to ada@example.com, with all files that belong to it."
        defaultValue
      />
    ),
  },
  {
    title: "Several that answer one question",
    Show: () => (
      <Field label="Tell me about" help="By mail, once a day at most.">
        <Checkbox items={topics} defaultValue={["failures", "releases"]} />
      </Field>
    ),
  },
  { title: "All, some or none", Show: All },
  {
    title: "Has to be ticked",
    Show: () => (
      <Field label="Terms" error="Agree to the terms to go on." required>
        <Checkbox label="I have read the terms and agree to them" />
      </Field>
    ),
  },
  {
    title: "Without words, read-only, and not available",
    Show: () => (
      <>
        <Checkbox label="Select db-primary" labelHidden />
        <Checkbox label="Read-only" defaultValue readOnly />
        <Checkbox label="Not available" defaultValue disabled />
      </>
    ),
  },
];
