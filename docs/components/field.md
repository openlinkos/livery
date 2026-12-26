# Field

Puts a question to a person: label, control, help and error.

## When to use

- Around every control in a form.
- For a setting, with the label beside the control: `labelPosition="beside"`.

## When not to use

| Instead of a field for | Use |
| --- | --- |
| Showing a value that cannot be changed here | `FactList` |
| A search box or a filter above a table | The control alone, with its own `label` |
| A checkbox or switch that says everything itself | `Checkbox` or `Switch` alone, with its own label |
| Several fields that belong together | `Section` around them |

## Examples

```tsx
<Field label="Name" help="As it appears in lists. Can be changed later." required>
  <TextInput name="name" />
</Field>
```

What was entered is checked by the project. The field shows what is wrong as long as `error` is given.

```tsx
function HostField() {
  const [host, setHost] = useState("");
  const error = host.includes(" ") ? "A host name has no spaces. Take them out." : undefined;
  return (
    <Field label="Host" error={error}>
      <TextInput value={host} onValueChange={setHost} />
    </Field>
  );
}
```

A setting:

```tsx
<Field label="Time zone" help="Used for schedules and reports." labelPosition="beside">
  <TextInput defaultValue="Europe/Berlin" />
</Field>
```

## Props

<!-- generated: props Field -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `children` | content | **required** | One control, such as a `TextInput`. The field names and describes it. |
| `label` | text | **required** | What is asked for, as a noun: “Name”, “Check interval”. No colon. |
| `help` | content |  | One sentence that is needed to answer: the format, or what the choice leads to. It stays when there is an error. |
| `error` | text |  | What is wrong and how to put it right: “Enter a port from 1 to 65535.” Leave it out or empty when nothing is wrong. |
| `required` | boolean | `false` | The question has to be answered. The control says so to assistive technology. |
| `labelPosition` | `"above"` \| `"beside"` | `"above"` | Where the label stands. All fields of one group have the same.<br>`above`: In a form: label, control and error under each other.<br>`beside`: In settings: label and help on one side, control and error on the other. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

- `label` is a noun without a colon: “Host name”. A question only where a noun does not do.
- `help` says what a person cannot guess: the form, the unit, what it is used for. It does not repeat the label. It is there before anything is entered, because an example in a `placeholder` goes away.
- `error` says what is wrong and how to put it right: “Enter a port between 1 and 65535.” Not “Invalid input”. No “please”, no exclamation mark.
- Mark what is required. If all but one or two are required, say “(optional)” in the label of those and mark none.

## States

| State | What the project does |
| --- | --- |
| `required` | Set it when the form cannot be sent without an answer. Checking that there is one is up to the project. |
| `error` | Give it when the person has left the control or has sent the form, not while they type for the first time. Take it away as soon as the value is right. |
| Not available | Set `disabled` or `readOnly` on the control. The field has neither. |

## Keyboard

The field itself does not take the focus. A press on the label moves it to the control.

## Accessibility

- The control is named by the label and described by the help and the error, both at once. A control in a field takes no `label` of its own.
- The star of a required field is not read. The control says that it is required.
- There is one control in a field. For two values that belong together, such as host and port, use two fields in an `Inline`.

## Do and do not

- Do keep the help while there is an error. It usually says how to put it right.
- Do not use the placeholder as the label. It is gone when a person types.

```tsx wrong
<Field label="Port:" error="Invalid input">
  <TextInput label="Port" placeholder="Port" />
</Field>
```

```tsx
<Field label="Port" error="Enter a port between 1 and 65535.">
  <TextInput defaultValue="80000" />
</Field>
```

## For styles

<!-- generated: for-styles Field -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="field"]` |  | always | The whole field. |
| `words` | `[data-livery="field.words"]` | `root` | always | Holds the label and the help. |
| `label` | `[data-livery="field.label"]` | `words` | always | Holds the label. Pressing it leads to the control. |
| `mark` | `[data-livery="field.mark"]` | `label` | `required` | Shows that an answer is required. |
| `help` | `[data-livery="field.help"]` | `words` | `help` | Holds the help. |
| `answer` | `[data-livery="field.answer"]` | `root` | always | Holds the control and what is wrong with it. |
| `control` | `[data-livery="field.control"]` | `answer` | always | Holds the control. |
| `error` | `[data-livery="field.error"]` | `answer` | `error` | Holds the error. |

| On | Choice |
| --- | --- |
| `root` | `[data-label-position="above"]` `[data-label-position="beside"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-required]` | `required` | An answer is required. | free |
| `root` | `[data-invalid]` | `error` | The answer was not accepted. | by `error` |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `error`, `answer` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `error`, `answer` | `data-ending-style` |

<!-- /generated -->

- Below the breakpoint `narrow` a label beside its control goes above it.
- Beside each other in a `Grid`, fields share two lines: label and help in the first, control and error in the second. So the controls stand at the same height, whatever is said above them. Keep the root and the `words` and `answer` in it as grids.
- A text control is as wide as the field, and one whose answers have a known length, such as a number, as wide as an answer needs. A style does not set the width of either.
