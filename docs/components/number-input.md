# NumberInput

Takes a number, with its unit.

## When to use

- A port, a limit, a share, a number of copies: what is counted, compared or calculated with.

## When not to use

| Instead of a number input for | Use |
| --- | --- |
| A length of time | `DurationInput` |
| Digits that are not a number: a phone number, a customer number, a version | `TextInput` |
| The six digits of a second factor | `OneTimeCodeInput` |
| A day or a time | `DateTimeInput` |
| One of a few numbers: 1, 5 or 15 minutes | `SegmentedControl` or `Select` |

## Examples

In a form it stands in a `Field`, which names it and says what is allowed.

```tsx
<Field label="Port" help="From 1 to 65535.">
  <NumberInput name="port" min={1} max={65535} defaultValue={8080} />
</Field>
```

The unit is not part of the value.

```tsx
<Field label="Memory">
  <NumberInput name="memory" unit="GB" min={0.5} step={0.5} defaultValue={4} />
</Field>
```

A number that may be missing is `clearable`. Nothing entered is `null`, not zero, and the `placeholder` says what applies then.

```tsx
<Field label="Connections at most">
  <NumberInput clearable name="limit" min={1} placeholder="No limit" />
</Field>
```

## Props

<!-- generated: props NumberInput -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `value` | number or `null` |  | The number, when the project keeps it. `null` when nothing is entered. |
| `defaultValue` | number or `null` |  | The number at the start, when the input keeps it itself. |
| `onValueChange` | `(value: number \| null) => void` |  | Called with the new number at every change, also with one outside of `min` and `max`. `null` when a `clearable` one was emptied. |
| `clearable` | boolean | `false` | It can be emptied again, and `onValueChange` then gives `null`. Without it `onValueChange` only gives values, so a project that always has one can keep it as it is. When a person empties the input all the same and leaves it, the value of the project comes back. |
| `min` | number |  | The smallest number. The arrow keys and the buttons stop there. A smaller one can still be typed: give the `Field` an `error` then. |
| `max` | number |  | The largest number, in the same way. |
| `step` | number |  | How much an arrow key or a button changes. 1 when it is left out. Numbers between two steps can be typed. |
| `unit` | text |  | What is counted: `GB`, `%`, `days`. For a length of time that a person measures in different units there is `DurationInput`. |
| `label` | text |  | Its name when it does not stand in a `Field`. It is spoken, not shown. |
| `placeholder` | text |  | What applies when nothing is entered: “8080”, “No limit”. Never the label. |
| `name` | string |  | Its name in the data of a form. |
| `disabled` | boolean | `false` | It cannot be used now, and is not sent with a form. |
| `readOnly` | boolean | `false` | It can be read, focused and copied, and not changed. |

`ref` gives the part `control`, an `HTMLInputElement`.

<!-- /generated -->

## Content

- The unit is short and stands in the plural: `GB`, `%`, `days`. It does not repeat the label.
- What is allowed stands in the `help` of the `Field`, with both ends: “From 1 to 65535.”
- An `error` repeats the end that was passed: “A port is at most 65535.”

## States

| State | What the project does |
| --- | --- |
| Empty | Nothing, when there is always a number: the last one is shown again when a person leaves the input. When there may be none, write `clearable`, take `null`, and say with `placeholder` what it means. |
| Outside of `min` and `max` | Gives the `Field` an `error`. The input keeps the number as it was typed. |
| `disabled` | The value does not matter now, and it is not sent with the form. |
| `readOnly` | The value matters and cannot be changed here. The buttons are gone. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the input. The two buttons are skipped: the arrow keys do the same. |
| Up, Down | One `step` more or less. |
| Shift with an arrow key | Ten steps. |
| Home, End | To `min` and `max`, if there are any. |
| Enter | Sends the form it stands in. |

## Accessibility

- In a `Field` the name comes from there. Alone it needs `label`. The unit is read out after it.
- Letters are not taken. Digits of other scripts are.
- The number is read and written with the decimal sign of the language.

## Do and do not

- Do say which numbers are allowed before a person types a wrong one.
- Do not correct a number that is too large. The input does not either: a person who typed 99 and finds 10 has not noticed it.
- Do not use 0 for “nothing”. That is `null`.
- Do set `step` to an amount that makes a difference: 256 for megabytes, not 1.

```tsx wrong
<TextInput label="Port" value={String(port)} onValueChange={(text) => setPort(Number(text))} />
```

```tsx
<NumberInput label="Port" min={1} max={65535} defaultValue={443} />
```

## For styles

<!-- generated: for-styles NumberInput -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="number-input"]` |  | always | The frame. Pressing it leads to the control. Family `field`. |
| `control` | `[data-livery="number-input.control"]` | `root` | always | Where one types. Acts by keyboard and pointer. |
| `unit` | `[data-livery="number-input.unit"]` | `root` | `unit` | Holds the unit. |
| `steppers` | `[data-livery="number-input.steppers"]` | `root` | no `readOnly` | Holds the two buttons that make the number smaller and larger. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-disabled]` | `disabled` | It cannot be used. | visible |
| `root` | `[data-readonly]` | `readOnly` | It cannot be changed. | visible |
| `root` | `[data-required]` | it stands in a `Field` with `required` | It has to be filled in. | free |
| `root` | `[data-invalid]` | it stands in a `Field` with an `error` | Its value was not accepted. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [hover](../spec/motion.md#moments) | `root` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [focus](../spec/motion.md#moments) | `control` | `:focus-visible` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `NumberInput.kind` | number | 数字 | What kind of control it is, for screen readers. |
| `NumberInput.decrease` | Decrease | 减少 | The button that makes the number smaller. |
| `NumberInput.increase` | Increase | 增加 | The button that makes the number larger. |

<!-- /generated -->

- The frame is the root, of the family `field`. The focus shows on the frame.
- It is as wide as a number needs, not as the form. A style does not stretch it.
- The family `field` makes the buttons in the frame small enough to fit into it.
