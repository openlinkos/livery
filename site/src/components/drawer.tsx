import { Button, ConfirmDialog, Drawer, Field, TextInput } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

const machines = [
  { name: "api-gateway", region: "eu-central-1", days: 41 },
  { name: "db-primary", region: "eu-central-1", days: 212 },
  { name: "worker-1", region: "us-west-2", days: 3 },
] as const;

function Machines() {
  const [name, setName] = useState<string>();
  const machine = machines.find((entry) => entry.name === name);
  return (
    <>
      {machines.map((entry) => (
        <Button key={entry.name} onPress={() => setName(entry.name)}>
          {entry.name}
        </Button>
      ))}
      <ConfirmDialog
        title="Delete worker-1?"
        description="Its records are deleted as well. This cannot be undone."
        action="Delete machine"
        trigger={<Button intent="danger">Delete worker-1</Button>}
        onConfirm={() => {}}
      />
      <Drawer
        title={machine?.name ?? ""}
        description={machine?.region}
        open={machine !== undefined}
        onOpenChange={() => setName(undefined)}
        actions={<Button href="/components/drawer">Open its page</Button>}
      >
        {machine && `Up for ${machine.days} days.`}
      </Drawer>
    </>
  );
}

function EditMachine() {
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("Gateway");
  const change = (next: boolean) => {
    setOpen(next);
    setLabel("Gateway");
  };
  return (
    <Drawer
      title="api-gateway"
      trigger={<Button>Edit api-gateway</Button>}
      open={open}
      onOpenChange={change}
      changed={label !== "Gateway"}
      actions={
        <Button submit intent="primary">
          Save changes
        </Button>
      }
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          change(false);
        }}
      >
        <Field label="Label">
          <TextInput value={label} onValueChange={setLabel} />
        </Field>
      </form>
    </Drawer>
  );
}

const events = Array.from({ length: 60 }, (_, index) => `09:${String(index).padStart(2, "0")} up`);

export const examples: readonly Example[] = [
  { title: "Beside a list, which stays in use", Show: Machines },
  { title: "With a form, which asks before it discards what was entered", Show: EditMachine },
  {
    title: "The other widths, with more than fits",
    Show: () => (
      <>
        {(["regular", "wide"] as const).map((width) => (
          <Drawer
            key={width}
            title="数据库主节点 db-primary-eu-central-1a.internal.example.com"
            description="eu-central-1a"
            width={width}
            trigger={<Button>{width}</Button>}
            actions={<Button>Download the events</Button>}
          >
            {events.map((event) => (
              <p key={event}>{event}</p>
            ))}
          </Drawer>
        ))}
      </>
    ),
  },
];
