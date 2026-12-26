import { Button, Dialog, Field, IconButton, TextInput } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

function AddMachine() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const change = (next: boolean) => {
    setOpen(next);
    setName("");
    setError(undefined);
  };
  return (
    <Dialog
      title="Add a machine"
      description="It appears in the list as soon as its agent reports."
      trigger={<Button intent="primary">Add a machine</Button>}
      open={open}
      onOpenChange={change}
      changed={name !== ""}
      actions={
        <>
          <Button submit intent="primary" busy={busy}>
            Add machine
          </Button>
          <Button onPress={() => change(false)}>Cancel</Button>
        </>
      }
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!name) return setError("Enter a name.");
          setBusy(true);
          setTimeout(() => {
            setBusy(false);
            change(false);
          }, 1200);
        }}
      >
        <Field label="Name" help="As it appears in lists." error={error} required>
          <TextInput value={name} onValueChange={setName} />
        </Field>
      </form>
    </Dialog>
  );
}

function NewKey() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog
      title="Your new API key"
      description="Copy it now. It is not shown again."
      shownOnce
      trigger={<Button>Create a key</Button>}
      open={open}
      onOpenChange={setOpen}
      actions={<Button onPress={() => setOpen(false)}>I have copied it</Button>}
    >
      key-for-example-7Q2M-9XKD
    </Dialog>
  );
}

const widths = ["narrow", "regular", "wide", "full"] as const;

const terms = Array.from(
  { length: 24 },
  (_, index) =>
    `${index + 1}. The agent reads the load, the memory and the disks of the machine it runs on, and sends them to the address it was given.`,
);

export const examples: readonly Example[] = [
  { title: "A short form, which asks before it discards what was entered", Show: AddMachine },
  { title: "Something that is shown once", Show: NewKey },
  {
    title: "The widths",
    Show: () => (
      <>
        {widths.map((width) => (
          <Dialog
            key={width}
            title={`A dialog that is ${width}`}
            width={width}
            trigger={<Button>{width}</Button>}
          >
            <Field label="Name">
              <TextInput />
            </Field>
          </Dialog>
        ))}
      </>
    ),
  },
  {
    title: "More than fits",
    Show: () => (
      <Dialog
        title="What the agent does"
        description="Read it before you install it."
        trigger={<Button>Read the terms</Button>}
        actions={<Button intent="primary">Accept</Button>}
      >
        {terms.map((term) => (
          <p key={term}>{term}</p>
        ))}
      </Dialog>
    ),
  },
  {
    title: "Opened by an icon, with a long Chinese title",
    Show: () => (
      <Dialog
        title="数据库主节点 db-primary-eu-central-1a.internal.example.com 的备份与恢复策略配置"
        description="恢复会覆盖当前数据。请先确认备份的时间。"
        trigger={<IconButton icon="settings" label="备份设置" emphasis="normal" />}
        actions={<Button intent="primary">保存设置</Button>}
      >
        <Field label="保留天数">
          <TextInput defaultValue="30" suffix="天" />
        </Field>
      </Dialog>
    ),
  },
];
