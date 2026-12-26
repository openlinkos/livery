import { Button, Field, Form, TextInput } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

type Errors = Readonly<Record<string, string | undefined>>;

function Checked() {
  const [errors, setErrors] = useState<Errors>({});
  const missing: Errors = { name: "Enter a name.", host: "Enter a host name or an address." };
  const check = (data: FormData) =>
    setErrors(Object.fromEntries(Object.entries(missing).filter(([name]) => !data.get(name))));
  const corrected = (name: string) => () =>
    setErrors((before) => ({ ...before, [name]: undefined }));
  return (
    <Form
      onSubmit={check}
      actions={
        <>
          <Button submit intent="primary">
            Add machine
          </Button>
          <Button>Cancel</Button>
        </>
      }
    >
      <Field label="Name" error={errors.name} required>
        <TextInput name="name" onValueChange={corrected("name")} />
      </Field>
      <Field label="Host" error={errors.host} required>
        <TextInput name="host" onValueChange={corrected("host")} />
      </Field>
      <Field label="Note" help="Seen by everyone who can see the machine.">
        <TextInput name="note" />
      </Field>
    </Form>
  );
}

export const examples: readonly Example[] = [
  { title: "Sent empty, it leads to what is missing", Show: Checked },
  {
    title: "The whole was not accepted",
    Show: () => (
      <Form
        error="The name was not saved, the server cannot be reached. Try again."
        actions={
          <Button submit intent="primary">
            Save
          </Button>
        }
      >
        <Field label="Project name">
          <TextInput name="name" defaultValue="Observability" />
        </Field>
      </Form>
    ),
  },
  {
    title: "Being sent",
    Show: () => (
      <Form
        actions={
          <Button submit intent="primary" busy>
            保存
          </Button>
        }
      >
        <Field label="项目名称">
          <TextInput name="name" defaultValue="可观测性" />
        </Field>
      </Form>
    ),
  },
];
