# Switch

Turns something on or off at once, without saving.

## When to use

- A setting that takes effect the moment it is changed: a nightly backup, a rule, a feature.
- Something that is on or off, and whose condition a person wants to see at a glance.

## When not to use

| Instead of a switch for | Use |
| --- | --- |
| Yes or no in a form that is sent with a button | `Checkbox` |
| One of two things that are not on and off: light or dark | `SegmentedControl` |
| An action, such as starting a machine | `Button` |
| How a tool stands while one works with it, such as bold | `IconButton` with `toggle` |

## Examples

```tsx
<Switch
  label="Nightly backup"
  description="At two o’clock, to the machine in the other room."
  defaultValue
  onValueChange={(on) => fetch("/api/backup", { method: on ? "PUT" : "DELETE" })}
/>
```

The change can fail. While it is carried out the switch is `busy`, and when it failed it goes back.

```tsx
function Maintenance() {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const turn = async (next: boolean) => {
    setOn(next);
    setBusy(true);
    const answer = await fetch("/api/maintenance", { method: next ? "PUT" : "DELETE" });
    setBusy(false);
    setError(answer.ok ? "" : "The server did not answer. Nothing has changed.");
    if (!answer.ok) setOn(!next);
  };
  return (
    <Field label="Maintenance" help="Visitors see a page that says so." error={error}>
      <Switch value={on} onValueChange={turn} busy={busy} />
    </Field>
  );
}
```

On a page of settings the `Field` has the label, and the switch stands on the other side.

```tsx
<Field label="Restart by itself" help="When a run has failed, at most three times." labelPosition="beside">
  <Switch defaultValue />
</Field>
```

## Props

<!-- generated: props Switch -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text |  | What is on or off: “Nightly backup”. It stands beside the switch. Leave it out in a `Field`, which has one. |
| `description` | text |  | A line under the label: what happens while it is on. |
| `labelHidden` | boolean | `false` | The label is spoken and not shown. Only where the page says beside the switch what it is for, as in the rows of a table. |
| `value` | boolean |  | Whether it is on, when the project keeps it. |
| `defaultValue` | boolean | `false` | Whether it is on at the start, when the switch keeps that itself. |
| `onValueChange` | `(value: boolean) => void` |  | Called with `true` or `false`. The change has to take effect now. |
| `busy` | boolean | `false` | The change is being carried out. The switch keeps the focus and cannot be pressed again until it is done. |
| `name` | string |  | Its name in the data of a form, which gets `on` while it is on. In a form that is sent with a button a `Checkbox` is the better choice. |
| `disabled` | boolean | `false` | It cannot be used now. |
| `readOnly` | boolean | `false` | It can be read and focused, and not changed. |

`ref` gives the part `track`, an `HTMLElement`.

<!-- /generated -->

## Content

- The label names the thing, not the action, and does not change with the switch: “Nightly backup”, not “Turn on nightly backup” and not “Backup is on”.
- The description says what happens while it is on.

## States

| State | What the project does |
| --- | --- |
| Changed | Carries the change out at once. |
| `busy` | It takes longer than a moment. Shows the new value already, and waits. |
| Failed | Sets the old value again and says what happened: with an `error` of the `Field`, or in a notice. |
| `disabled` | It has no effect now. The description says why. |
| `readOnly` | The person can see it, and not change it. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the switch. |
| Space, Enter | Turn it. |

## Accessibility

- It is read out with its label and whether it is on. In a `Field` the name comes from there. Alone it needs `label`.
- A press on the words counts like one on the switch.
- On and off differ in the place of the thumb, not only in colour.

## Do and do not

- Do let it take effect at once. If there is a button that saves, use a `Checkbox`.
- Do ask before something is turned off that others need. Turn it only after the answer.
- Do not write “On” and “Off” beside it.
- Do not turn other switches along with it without saying so.

```tsx wrong
<Form onSubmit={save} submitLabel="Save">
  <Switch label="Send a copy to me" name="copy" />
</Form>
```

```tsx
<Switch label="Nightly backup" />
```

## For styles

<!-- generated: for-styles Switch -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="switch"]` |  | always | Holds the switch and its words. |
| `track` | `[data-livery="switch.track"]` | `root` | always | The switch itself. Its edge can be seen. Acts by keyboard and pointer. |
| `thumb` | `[data-livery="switch.thumb"]` | `track` | always | What moves in it. |
| `indicator` | `[data-livery="switch.indicator"]` | `thumb` | `busy` | Shows that the change is being carried out. |
| `label` | `[data-livery="switch.label"]` | `root` | `label` and no `labelHidden` | Holds the label. Pressing it turns the switch. |
| `description` | `[data-livery="switch.description"]` | `root` | `description` | The line under the label. |

| Drawn by the base | What it is |
| --- | --- |
| `[data-livery="switch.track"]::before` | Takes the presses around the switch, which is lower than a finger. |
| `[data-livery="switch.label"]::before` | Takes the presses on the words for the switch. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-checked]` | it is on | It is on. | clear |
| `root` | `[data-busy]` | `busy` | The change is being carried out. | visible |
| `root` | `[data-disabled]` | `disabled` | It cannot be used. | visible |
| `root` | `[data-readonly]` | `readOnly` | It cannot be changed. | visible |
| `root` | `[data-required]` | it stands in a `Field` with `required` | It has to be on. | free |
| `root` | `[data-invalid]` | it stands in a `Field` with an `error` | The change was not accepted. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `indicator` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `indicator` | `data-ending-style` |
| [reorder](../spec/motion.md#moments) | `thumb` | `data-moving`, with `--livery-move-x` and `--livery-move-y` |
| [hover](../spec/motion.md#moments) | `track` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `root` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `track` | `:focus-visible` |
| [load](../spec/motion.md#moments) | `indicator` | `data-busy`, or the part that says so |

<!-- /generated -->

- What can be pressed is the whole component, and at least 24 pixels high. `switch.track` can be lower.
- The thumb has the colour of the text of the track.
