# Checkbox

Says yes or no to one thing, or to each of a few.

## When to use

- One thing that a person can add or leave out, and that counts when the form is sent: “Send a copy to me”.
- Several of up to about ten things, with `items`: the ways to be told, the parts of a backup.
- The rows of a table that something is done with.

## When not to use

| Instead of a checkbox for | Use |
| --- | --- |
| Something that turns on or off at once | `Switch` |
| One of several options | `RadioGroup`, `Select` or `SegmentedControl` |
| Several of a long list | `Combobox` with `multiple` |
| A question before something is deleted | `ConfirmDialog` |

## Examples

```tsx
<Checkbox label="Send a copy to me" name="copy" />
```

With `items` it answers the question of a `Field`, and the value is a list.

```tsx
<Field label="Tell me about" help="By mail, once a day at most.">
  <Checkbox
    name="topics"
    defaultValue={["failures"]}
    items={[
      { id: "failures", label: "Runs that fail" },
      { id: "costs", label: "Costs", description: "When a day costs more than usual" },
      { id: "releases", label: "New versions" },
    ]}
  />
</Field>
```

A box for a whole list is `mixed` while only some of it is ticked.

```tsx
function Machines({ machines }: { machines: readonly { id: string; name: string }[] }) {
  const [picked, setPicked] = useState([""]);
  const ids = machines.map(({ id }) => id);
  const some = ids.some((id) => picked.includes(id));
  const all = ids.every((id) => picked.includes(id));
  return (
    <>
      <Checkbox
        label="All machines"
        value={all}
        mixed={some && !all}
        onValueChange={(ticked) => setPicked(ticked ? ids : [])}
      />
      <Checkbox
        label="Machines"
        items={machines.map(({ id, name }) => ({ id, label: name }))}
        value={picked}
        onValueChange={(ids) => setPicked([...ids])}
      />
    </>
  );
}
```

## Props

<!-- generated: props Checkbox -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text |  | What it says yes to: “Send a copy to me”. It stands beside the box. With `items` it is the name of the group when that does not stand in a `Field`, and is spoken, not shown. |
| `description` | text |  | A line under the label, if the label alone does not say enough. |
| `labelHidden` | boolean | `false` | The label is spoken and not shown. Only where the page says beside the box what it is for, as in the rows of a table. |
| `items` | list of entries, see below |  | Several boxes that answer one question. The value is then a list. |
| `value` | `boolean \| readonly string[]` |  | Whether it is ticked; with `items` the `id` of each that is. When the project keeps it. |
| `defaultValue` | `boolean \| readonly string[]` |  | What is ticked at the start, when it keeps that itself. |
| `onValueChange` | `(value: boolean \| readonly string[]) => void` |  | Called with `true` or `false`; with `items` with all that are ticked, in the order of `items`. |
| `mixed` | boolean | `false` | It stands for several things, and only some of them are ticked. For the box that ticks a whole list. Not with `items`. |
| `name` | string |  | Its name in the data of a form, which gets `on` when it is ticked, or one entry with the `id` for each of `items`. |
| `disabled` | boolean | `false` | It cannot be used now, and is not sent with a form. |
| `readOnly` | boolean | `false` | It can be read and focused, and not changed. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | The value it stands for. Unique in the list. |
| `label` | text | **required** | What it says yes to. |
| `description` | text |  | A line under the label, if the label alone does not say enough. |
| `disabled` | boolean | `false` | It cannot be changed now. Say in `description` why. |

`ref` gives the part `box`, an `HTMLElement`.

<!-- /generated -->

## Content

- The label says what is so when the box is ticked: “Send a copy to me”, not “Copy?” and not “Do not send a copy”.
- The labels of a group begin alike: all with a verb, or all with a noun.
- The description says what follows from it. A label that needs two sentences is two questions.

## States

| State | What the project does |
| --- | --- |
| Not answered yet | There is no such state. If nothing may be assumed, ask with a `RadioGroup`. |
| `mixed` | Works it out from the list. A press gives `true`. |
| Has to be ticked | Puts it in a `Field` with `required`, and gives an `error` when it is not. |
| Not accepted | Gives the `Field` an `error`. |
| `disabled` | It does not matter now. The description says why. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the next box. Every box of a group is a stop. |
| Space | Ticks it, or takes the tick away. |
| Enter | Sends the form. |

## Accessibility

- The label is the name of the box, also in a `Field`. The label of the `Field` then names the group.
- With `labelHidden` the label is still read out. In a table it says which row: “Select db-primary”.
- A press on the words counts like one on the box.

## Do and do not

- Do let a box stand for one thing that is true or not.
- Do not tick for a person what they may not want, such as a newsletter.
- Do not save when a box is ticked. That is what a `Switch` is for.
- Do not use two boxes for yes and no.

```tsx wrong
<>
  <Checkbox label="Yes" />
  <Checkbox label="No" />
</>
```

```tsx
<Checkbox label="Keep the old version for a week" />
```

## For styles

<!-- generated: for-styles Checkbox -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="checkbox"]` |  | always | Holds one or several. |
| `option` | `[data-livery="checkbox.option"]` | `root` | always: one for each of `items`, or a single one, one for each entry | A box and its words. |
| `box` | `[data-livery="checkbox.box"]` | `option` | always, one for each entry | The box. Its edge can be seen. Acts by keyboard and pointer. |
| `mark` | `[data-livery="checkbox.mark"]` | `box` | it is ticked or `mixed`, one for each entry | Holds the icon in it. |
| `label` | `[data-livery="checkbox.label"]` | `option` | no `labelHidden`, one for each entry | Holds the label. Pressing it ticks the box. |
| `description` | `[data-livery="checkbox.description"]` | `option` | it has a `description`, one for each entry | The line under the label. |

| Drawn by the base | What it is |
| --- | --- |
| `[data-livery="checkbox.box"]::before` | Takes the presses around the box, which is smaller than a finger. |
| `[data-livery="checkbox.label"]::before` | Takes the presses on the words for the box. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `box` | `[data-checked]` | it is ticked | It is ticked. | by `mark` |
| `box` | `[data-mixed]` | `mixed` and no `items` | Some of what it stands for is ticked. | by `mark` |
| `box` | `[data-readonly]` | `readOnly` | It cannot be changed. | visible |
| `box` | `[data-required]` | it stands in a `Field` with `required` | It has to be ticked, or one of the group. | free |
| `box` | `[data-invalid]` | it stands in a `Field` with an `error` | The answer was not accepted. | visible |
| `option` | `[data-disabled]` | `disabled` is set, for all or for one of the `items` | It cannot be used. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `mark` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `mark` | `data-ending-style` |
| [hover](../spec/motion.md#moments) | `box` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `option` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `box` | `:focus-visible` |

<!-- /generated -->

- `checkbox.box` is as large as an icon with a line around it. What can be pressed is larger: 24 pixels, and the whole option.
- The box stands beside the first line of the label.
