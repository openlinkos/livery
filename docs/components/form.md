# Form

Holds fields, sends them, and sums up what is wrong.

## When to use

- A person enters several things and sends them together: a new machine, a sign-in, the settings of a project.
- One field that is sent with Enter: a name in a dialog.

## When not to use

| Instead of a form for | Use |
| --- | --- |
| A switch that counts at once | `Switch` alone |
| Words that filter a list while typing | `SearchInput` alone |
| Changes on a page of settings that are saved together | `Form` around the page, with a `SaveBar` instead of `actions` |
| A question with yes and no | `ConfirmDialog` |

## Examples

The project gets the values when the form is sent, under the `name` of each control.

```tsx
<Form
  onSubmit={(data) => fetch("/api/sign-in", { method: "POST", body: data })}
  actions={
    <Button submit intent="primary">
      Sign in
    </Button>
  }
>
  <Field label="E-mail">
    <TextInput type="email" name="email" autoComplete="email" />
  </Field>
</Form>
```

Mistakes are looked for on sending. The form then leads to the first field with an `error` and says above the fields how many there are.

```tsx
function NewMachine() {
  const [errors, setErrors] = useState({ name: "", host: "" });
  const check = (data: FormData) => {
    const name = data.get("name") ? "" : "Enter a name.";
    const host = data.get("host") ? "" : "Enter a host name or an address.";
    setErrors({ name, host });
    if (!name && !host) fetch("/api/machines", { method: "POST", body: data });
  };
  return (
    <Form
      onSubmit={check}
      actions={
        <Button submit intent="primary">
          Add machine
        </Button>
      }
    >
      <Field label="Name" error={errors.name} required>
        <TextInput name="name" onValueChange={() => setErrors({ ...errors, name: "" })} />
      </Field>
      <Field label="Host" error={errors.host} required>
        <TextInput name="host" onValueChange={() => setErrors({ ...errors, host: "" })} />
      </Field>
    </Form>
  );
}
```

A long form is a page of its own, in parts with a title. A `Stack` keeps them apart. Short fields that belong together stand beside each other in a `Grid`.

```tsx
<Form
  onSubmit={(data) => fetch("/api/monitors", { method: "POST", body: data })}
  actions={
    <Button submit intent="primary">
      Create monitor
    </Button>
  }
>
  <Stack gap="section">
    <Section title="What to check">
      <Field label="Address" required>
        <TextInput name="address" />
      </Field>
    </Section>
    <Section title="When to raise an alert">
      <Grid columns="2" gap="normal">
        <Field label="Failures in a row" help="One alone is often the network.">
          <NumberInput name="failures" defaultValue={2} min={1} />
        </Field>
        <Field label="Team">
          <TextInput name="team" />
        </Field>
      </Grid>
    </Section>
  </Stack>
</Form>
```

What goes wrong with the whole is the `error` of the form. While it is being sent, the button is `busy`.

```tsx
function Rename() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const send = async (data: FormData) => {
    setBusy(true);
    setError("");
    const answer = await fetch("/api/project", { method: "PATCH", body: data });
    setBusy(false);
    if (!answer.ok) setError("The name was not saved, the server cannot be reached. Try again.");
  };
  return (
    <Form
      error={error}
      onSubmit={send}
      actions={
        <Button submit intent="primary" busy={busy}>
          Save
        </Button>
      }
    >
      <Field label="Project name">
        <TextInput name="name" defaultValue="Observability" />
      </Field>
    </Form>
  );
}
```

## Props

<!-- generated: props Form -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `children` | content | **required** | The fields, each a `Field` with its control. Layout components and texts may stand between them. |
| `actions` | content |  | The buttons under the fields. The one that sends the form is a `Button` with `submit`; it shows with `busy` that the sending is under way. |
| `error` | text |  | What is wrong with the whole, when no single field is to blame: “The server cannot be reached. Try again.” What concerns one field is the `error` of its `Field`. |
| `onSubmit` | `(value: FormData) => void \| Promise` |  | Called when a person sends the form, with the value of every control that has a `name`. It is also called when something is still missing: check the values here, and give every wrong `Field` its `error`. The focus then goes to the first of them. When a server answers, return the promise, or show the button `busy`: the form waits for the end of it. |

`ref` gives the root, an `HTMLFormElement`.

<!-- /generated -->

## Content

- The button says what happens, with a verb: “Add machine”, “Save”. Not “Submit” and not “OK”.
- The button that sends is first and the only one with `intent="primary"`. “Cancel” comes after it.
- The `error` of the form says what went wrong and what to do now: “The server cannot be reached. Try again.” Not “Error 502”.

## States

| State | What the project does |
| --- | --- |
| A field is wrong | Gives the `Field` its `error` when the form is sent, or when the person has left the field. Takes it away as soon as the value is right. |
| Being sent | Sets `busy` on the button. The fields stay as they are: what a person types now is not lost. |
| Not sent | Sets `error` on the form. The values stay. |
| Sent | Leaves the page or closes the dialog, and says so with a toast. When `onSubmit` returns a promise, the button says for a moment how it ended: well, or with an `error`. |

## Keyboard

| Key | What it does |
| --- | --- |
| Enter in a field of one line | Sends the form, if it has a button with `submit`. |
| Tab | Moves from field to field, and then to the buttons. |

## Accessibility

- After sending, the focus goes to the first field with an error, also when the answer takes a while. Whoever has gone on typing or has moved on stays where they are.
- The number of wrong fields and their names are read out when they appear. A press on a name leads to its field.
- The browser shows no messages of its own, so `required` alone does not stop the sending. Whether everything is there is checked in `onSubmit`.

## Do and do not

- Do let people send at any time. Never disable the button because something is missing: nobody learns from it what is.
- Do keep the values in the controls, with `defaultValue`, and take them from `onSubmit`. Keep one in the project only when something else on the page depends on it.
- Do not put a form into a form. A dialog that is opened from within a form can have its own.
- Do say what is wrong at the field. The `error` of the form is for what concerns no field.

```tsx wrong
<Form actions={<Button submit disabled={name === ""}>Save</Button>}>
  <Field label="Name">
    <TextInput value={name} onValueChange={setName} />
  </Field>
</Form>
```

```tsx
function Name() {
  const [error, setError] = useState("");
  return (
    <Form
      onSubmit={(data) => setError(data.get("name") === "" ? "Enter a name." : "")}
      actions={<Button submit>Save</Button>}
    >
      <Field label="Name" error={error}>
        <TextInput name="name" />
      </Field>
    </Form>
  );
}
```

## For styles

<!-- generated: for-styles Form -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="form"]` |  | always | The form. |
| `problem` | `[data-livery="form.problem"]` | `root` | it was sent and a field has an error, or it has an `error` itself | Holds the `Callout` that says what is wrong, above the fields. |
| `list` | `[data-livery="form.list"]` | `problem` | it was sent and a field has an error | The names of these fields, as a list of buttons that lead there. |
| `fields` | `[data-livery="form.fields"]` | `root` | always | Holds the fields. |
| `actions` | `[data-livery="form.actions"]` | `root` | `actions` | Holds the buttons. |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `problem`, `list` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `problem`, `list` | `data-ending-style` |
| [reorder](../spec/motion.md#moments) | what is in it | `data-moving`, with `--livery-move-x` and `--livery-move-y` |
| [success](../spec/motion.md#moments) | `root` | `data-outcome="success"` |
| [failure](../spec/motion.md#moments) | `root` | `data-outcome="failure"` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Form.problems` | To be corrected: {count} | 需要修正：{count} 项 | Stands above the names of the fields that are wrong. |

<!-- /generated -->

- `form.problem` stands in a plain element that is always there and has its content read out. It carries the distance to the fields itself, because without a problem there must be none.
- `form.list` is a list: each name is a quiet `Button` in an entry of its own.
