import { Button, Dialog, Field, IconButton, Popover, TextInput } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

function Rename() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("api-gateway");
  return (
    <>
      {name}
      <Popover
        title="Rename"
        trigger={<IconButton icon="edit" label={`Rename ${name}`} />}
        open={open}
        onOpenChange={setOpen}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setOpen(false);
          }}
        >
          <Field label="Name">
            <TextInput value={name} onValueChange={setName} />
          </Field>
        </form>
      </Popover>
    </>
  );
}

const alerts = (
  <Popover trigger={<Button icon="settings">Alerts</Button>}>
    <Field label="Tell me after" help="Minutes without an answer.">
      <TextInput defaultValue="5" suffix="min" />
    </Field>
  </Popover>
);

const people = Array.from({ length: 80 }, (_, index) => `person-${index + 1}`);

export const examples: readonly Example[] = [
  { title: "Settings that take effect at once", Show: () => alerts },
  { title: "With a title, closed when it is done", Show: Rename },
  {
    title: "Text only, and more than fits",
    Show: () => (
      <>
        <Popover title="谁可以访问" trigger={<Button icon="people">3 人</Button>}>
          张伟、王芳和李娜可以修改这台机器，项目里的所有人都可以查看。
        </Popover>
        <Popover title="Who has access" trigger={<Button icon="people">80 people</Button>}>
          {people.join(", ")}
        </Popover>
      </>
    ),
  },
  {
    title: "In a dialog",
    Show: () => (
      <Dialog title="Edit api-gateway" trigger={<Button>Edit api-gateway</Button>}>
        {alerts}
      </Dialog>
    ),
  },
];
