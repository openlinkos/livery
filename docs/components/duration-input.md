# DurationInput

Takes a length of time, such as 90 s or 5 min.

## When to use

- How often something is done, how long to wait, how long to keep something.

## When not to use

| Instead of a duration input for | Use |
| --- | --- |
| A moment: when something starts | `DateTimeInput` |
| From one moment to another | `TimeRangeInput` |
| Something that repeats on certain days | `Select` for how often, and `DateTimeInput` for when it starts |
| One of a few usual lengths | `Select` or `SegmentedControl` |
| A length of time that is only shown | Text, or `Stat` with `measure="seconds"` |

## Examples

The value is a number of seconds. The input shows it in the unit that fits: here 5 minutes.

```tsx
<Field label="Check every" help="From 30 seconds to one day.">
  <DurationInput name="interval" min={30} max={86400} defaultValue={300} />
</Field>
```

When seconds make no difference, leave them out. The value is still a number of seconds.

```tsx
<Field label="Remind me again after">
  <DurationInput precision="minute" defaultValue={3600} />
</Field>
```

With `precision="day"` there is only one unit left, and nothing to pick.

```tsx
<Field label="Keep logs for">
  <DurationInput precision="day" min={86400} defaultValue={2592000} />
</Field>
```

## Props

<!-- generated: props DurationInput -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `value` | number or `null` |  | The length in seconds, whatever unit the person has picked, when the project keeps it. `null` when nothing is entered. |
| `defaultValue` | number or `null` |  | The length at the start in seconds, when the input keeps it itself. |
| `onValueChange` | `(value: number \| null) => void` |  | Called with the new length in seconds at every change, also with one outside of `min` and `max`. `null` when a `clearable` one was emptied. |
| `clearable` | boolean | `false` | It can be emptied again, and `onValueChange` then gives `null`. Without it `onValueChange` only gives values, so a project that always has one can keep it as it is. When a person empties the input all the same and leaves it, the value of the project comes back. |
| `min` | number |  | The shortest length in seconds. The arrow keys stop there. A shorter one can still be typed: give the `Field` an `error` then. |
| `max` | number |  | The longest length in seconds, in the same way. Units longer than this cannot be picked. |
| `precision` | `"second"` \| `"minute"` \| `"hour"` \| `"day"` | `"second"` | The smallest unit that can be picked. An empty input has this unit.<br>`second`: Seconds matter: intervals, time limits.<br>`minute`: Minutes are enough: reminders, sessions.<br>`hour`: Hours are enough: maintenance.<br>`day`: Whole days: how long something is kept. |
| `label` | text |  | Its name when it does not stand in a `Field`. It is spoken, not shown. |
| `placeholder` | text |  | What applies when nothing is entered, in the smallest unit: “30”. Never the label. |
| `name` | string |  | Its name in the data of a form, which gets the seconds. |
| `disabled` | boolean | `false` | It cannot be used now, and is not sent with a form. |
| `readOnly` | boolean | `false` | It can be read, focused and copied, and not changed. |

`ref` gives the part `control`, an `HTMLInputElement`.

<!-- /generated -->

## Content

- The label asks for a length: “Check every”, “Give up after”, “Keep logs for”. It does not name a unit.
- What is allowed stands in the `help` of the `Field`, in words: “From 30 seconds to one day.”

## States

| State | What the project does |
| --- | --- |
| Empty | Nothing, when there is always a length: the last one is shown again when a person leaves the input. When there may be none, write `clearable`, take `null`, and say with `placeholder` what it means. |
| Outside of `min` and `max` | Gives the `Field` an `error`. The input keeps the length as it was typed. |
| `disabled` | The value does not matter now, and it is not sent with the form. |
| `readOnly` | The value matters and cannot be changed here. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the amount, then to the unit. |
| Up, Down in the amount | One of the unit more or less. With Shift ten. |
| Home, End in the amount | To `min` and `max`, if there are any. |
| Enter in the amount | Sends the form it stands in. |

In the unit the keys are those of `Select`.

## Accessibility

- In a `Field` the name of the amount comes from there. Alone it needs `label`. The unit is read out after the amount, and its control has a name of its own.
- When another unit is picked, the amount stays: 5 minutes become 5 hours. While a person types, the unit stays: 60 minutes do not turn into 1 hour.
- The units are named in the language of the interface.

## Do and do not

- Do keep and send seconds everywhere. Only this input and `Stat` turn them into words.
- Do not write the unit into the label: “Interval (seconds)” is wrong as soon as someone picks minutes.
- Do set `max`. It also takes away the units that make no sense.

```tsx wrong
<NumberInput label="Interval (ms)" step={1000} defaultValue={300000} />
```

```tsx
<DurationInput label="Interval" min={30} max={86400} defaultValue={300} />
```

## For styles

<!-- generated: for-styles DurationInput -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="duration-input"]` |  | always | Holds the amount and the unit beside each other. |
| `frame` | `[data-livery="duration-input.frame"]` | `root` | always | The frame around the amount. Family `field`. |
| `control` | `[data-livery="duration-input.control"]` | `frame` | always | Where one types the amount. Acts by keyboard and pointer. |
| `unit` | `[data-livery="duration-input.unit"]` | `root` | always | The unit: a `Select`, or plain text when no other unit can be picked. |

| On | Choice |
| --- | --- |
| `root` | `[data-precision="second"]` `[data-precision="minute"]` `[data-precision="hour"]` `[data-precision="day"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `frame` | `[data-disabled]` | `disabled` | It cannot be used. | visible |
| `frame` | `[data-readonly]` | `readOnly` | It cannot be changed. | visible |
| `frame` | `[data-required]` | it stands in a `Field` with `required` | It has to be filled in. | free |
| `frame` | `[data-invalid]` | it stands in a `Field` with an `error` | Its value was not accepted. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [hover](../spec/motion.md#moments) | `frame` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [focus](../spec/motion.md#moments) | `control` | `:focus-visible` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `DurationInput.amount` | number | 数字 | What kind of control the amount is, for screen readers. |
| `DurationInput.unit` | Unit | 单位 | The name of the control for the unit. |

<!-- /generated -->

- The amount has a frame of the family `field`, which shows the states. The unit beside it is a whole `Select` with its own.
- It is as wide as a length needs, not as the form. A style does not stretch it.
- `duration-input.unit` contains plain text when there is only one unit. It then has no frame.
