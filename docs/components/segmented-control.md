# SegmentedControl

Picks one of two to five short options that are all in view.

## When to use

- One of a few that explain themselves in a word: a span of time, a unit, the kind of runs in a list.
- A choice that is changed often, so that opening a list would be in the way.

## When not to use

| Instead of a segmented control for | Use |
| --- | --- |
| More than five options, or long ones | `Select` |
| Options that need an explanation | `RadioGroup` |
| On and off | `Switch` or `Checkbox` |
| Different views of one thing, each with its own content | `Tabs` |
| Several at once | `Checkbox` with `items` |

## Examples

```tsx
<Field label="Span">
  <SegmentedControl
    name="span"
    defaultValue="day"
    items={[
      { id: "hour", label: "Hour" },
      { id: "day", label: "Day" },
      { id: "week", label: "Week" },
    ]}
  />
</Field>
```

Above a list the options can say how many things there are.

```tsx
<SegmentedControl
  label="Which runs"
  onValueChange={(id) => fetch(`/api/runs?state=${id}`)}
  items={[
    { id: "all", label: "All", count: 1240 },
    { id: "failed", label: "Failed", count: 3 },
    { id: "waiting", label: "Waiting", count: 0 },
  ]}
/>
```

## Props

<!-- generated: props SegmentedControl -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `items` | list of entries, see below | **required** | The options, two to five, in their natural order: from short to long, from few to many. |
| `value` | string |  | The `id` of the option that is picked, when the project keeps it. |
| `defaultValue` | string |  | The option at the start, when the control keeps it itself. The first one when it is left out, since one is always picked. |
| `onValueChange` | `(value: string) => void` |  | Called with the `id` of the option that a person picks. |
| `label` | text |  | Its name when it does not stand in a `Field`. It is spoken, not shown. |
| `name` | string |  | Its name in the data of a form, which gets the `id`. |
| `disabled` | boolean | `false` | It cannot be used now, and is not sent with a form. |
| `readOnly` | boolean | `false` | It can be read and focused, and not changed. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | The value it stands for. Unique in the list. |
| `label` | text | **required** | One or two words. |
| `icon` | [icon name](../spec/conventions.md#icons) |  | Stands before the label. Give one to all options or to none. |
| `count` | number |  | How many things there are of it, when the options filter a list. |
| `disabled` | boolean | `false` | It cannot be picked now. |

`ref` gives the part `option`, an `HTMLElement`.

<!-- /generated -->

## Content

- One or two words each, of the same kind: all nouns, or all adjectives.
- The order is that of the thing: hour, day, week. Without one, the usual option is first.
- “All” is an option like the others, and says it in this word.

## States

| State | What the project does |
| --- | --- |
| Nothing is picked | There is no such state. The first option is picked when the project names none. |
| A count of 0 | Leaves the option there. An empty list says more than an option that is gone. |
| Not accepted | Gives the `Field` an `error`. |
| `disabled` option | Only for a moment. There is no room to say why. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the option that is picked. The control is one stop. |
| Arrow keys | Move to the next option and pick it. After the last comes the first. |

## Accessibility

- In a `Field` the name comes from there. Alone it needs `label`.
- It is read out as a group of radio buttons, each with its label and count.
- The arrow keys pick at once. What it changes must not take the focus away.

## Do and do not

- Do keep the labels so short that all stand in one line. On a phone they wrap otherwise.
- Do let it take effect at once when it stands above a list or a chart.
- Do not use it for steps, or for places to go to.
- Do not show icons without words.

```tsx wrong
<SegmentedControl label="Backups" items={[{ id: "on", label: "On" }, { id: "off", label: "Off" }]} />
```

```tsx
<Switch label="Backups" />
```

## For styles

<!-- generated: for-styles SegmentedControl -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="segmented-control"]` |  | always | The frame around the options. |
| `option` | `[data-livery="segmented-control.option"]` | `root` | always, one for each entry | One option. Acts by keyboard and pointer. |
| `icon` | `[data-livery="segmented-control.icon"]` | `option` | it has an `icon`, one for each entry | Holds its icon. |
| `label` | `[data-livery="segmented-control.label"]` | `option` | there are options, one for each entry | Its label. |
| `count` | `[data-livery="segmented-control.count"]` | `option` | it has a `count`, one for each entry | Its count. |

| Drawn by the base | What it is |
| --- | --- |
| `[data-livery="segmented-control"]:not([data-readonly])     [data-livery="segmented-control.option"][data-selecting]::before` | The ground on its way from the option that was chosen before. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `option` | `[data-checked]` | it is picked | It is picked. | clear |
| `option` | `[data-disabled]` | `disabled` is set, for all or for this one | It cannot be picked. | visible |
| `root` | `[data-readonly]` | `readOnly` | It cannot be changed. | visible |
| `root` | `[data-required]` | it stands in a `Field` with `required` | One has to be picked, which is always so. | free |
| `root` | `[data-invalid]` | it stands in a `Field` with an `error` | The answer was not accepted. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [select](../spec/motion.md#moments) | `option` | `data-selecting`, with the place and the size of the other one as for `resize` |
| [count](../spec/motion.md#moments) | `count` | `data-rolling`, `data-digit` and `data-face` in the part |
| [hover](../spec/motion.md#moments) | `option` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `option` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `option` | `:focus-visible` |

<!-- /generated -->

- The options share the room equally when the control is stretched.
- The ground of the option that is picked belongs to that option, and comes from the one before with `data-selecting`.
- Which option is picked has to be seen without colour. The base does it with a line around it.
