# RadioGroup

Picks one of a few options that need an explanation.

## When to use

- One of two to about seven options that a person has to compare: what happens to a run, who can see a page.
- A choice for which nothing may be assumed. A group can start with nothing picked.

## When not to use

| Instead of a radio group for | Use |
| --- | --- |
| Options that explain themselves in a word or two | `SegmentedControl` |
| Up to about fifteen that need no explanation | `Select` |
| Many, or options that only the server knows | `Combobox` |
| Several at once | `Checkbox` with `items` |
| Yes or no | `Checkbox` or `Switch` |

## Examples

```tsx
<Field label="When the machine is needed">
  <RadioGroup
    name="conflict"
    defaultValue="wait"
    items={[
      { id: "wait", label: "Wait", description: "The run goes on when a machine is free." },
      { id: "move", label: "Move", description: "It starts again on another machine." },
      { id: "stop", label: "Stop", description: "What it has done so far stays." },
    ]}
  />
</Field>
```

With `emphasis="normal"` the options are cards. That is for the one choice that a page or dialog is about.

```tsx
<RadioGroup
  label="Where the new server runs"
  emphasis="normal"
  defaultValue="cloud"
  onValueChange={(id) => fetch(`/api/prices?place=${id}`)}
  items={[
    { id: "cloud", label: "In the cloud", description: "Ready in a minute, paid by the hour.", icon: "cloud" },
    { id: "own", label: "On your own machine", description: "You install an agent on it.", icon: "machine" },
  ]}
/>
```

## Props

<!-- generated: props RadioGroup -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `items` | list of entries, see below | **required** | The options, two to about seven, in an order that helps to compare them. |
| `emphasis` | `"normal"` \| `"quiet"` | `"quiet"` | How much it may call for attention. `normal` makes every option a card, for the one choice that a page or dialog is about.<br>`normal`: It is one of a few things on the page that a person looks for.<br>`quiet`: It is repeated, or stands beside something more important. |
| `value` | string or `null` |  | The `id` of the option that is picked, when the project keeps it. `null` when none is. |
| `defaultValue` | string or `null` |  | The option at the start, when the group keeps it itself. Leave it out only when nothing may be assumed. |
| `onValueChange` | `(value: string) => void` |  | Called with the `id` of the option that a person picks. |
| `label` | text |  | Its name when it does not stand in a `Field`. It is spoken, not shown. |
| `name` | string |  | Its name in the data of a form, which gets the `id`. |
| `disabled` | boolean | `false` | It cannot be used now, and is not sent with a form. |
| `readOnly` | boolean | `false` | It can be read and focused, and not changed. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | The value it stands for. Unique in the list. |
| `label` | text | **required** | What a person picks. |
| `description` | text |  | What picking it leads to. Give it to all of them or to none. |
| `icon` | [icon name](../spec/conventions.md#icons) |  | What kind of thing it is, when the kinds differ. |
| `disabled` | boolean | `false` | It cannot be picked now. Say in `description` why. |

`ref` gives the part `ring`, an `HTMLElement`.

<!-- /generated -->

## Content

- A label is a few words. The description is one sentence that says what picking it leads to.
- All options have a description, or none has. Otherwise the one without looks forgotten.
- The usual answer comes first and is picked at the start, unless that would be a guess about the person.

## States

| State | What the project does |
| --- | --- |
| Nothing picked | Leaves out `defaultValue`. What was picked once cannot be taken back, so add “None” if that is an answer. |
| Not accepted | Gives the `Field` an `error`. |
| `disabled` option | Says in the `description` why, and what would change it. |
| `disabled` | The question does not matter now. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the option that is picked, or to the first. The group is one stop. |
| Arrow keys | Move to the next option and pick it. After the last comes the first. |
| Space | Picks the option with the focus. |

## Accessibility

- In a `Field` the name comes from there. Alone it needs `label`.
- The label is the name of an option, the description describes it. A press on either picks it.
- The arrow keys pick at once. `onValueChange` must not lead away or save something that cannot be taken back.

## Do and do not

- Do let people compare: the same kind of fact in every description.
- Do not hide what differs, such as the price, until an option is picked.
- Do not use cards for a question among others in a form.
- Do not nest groups. Show the next question under this one.

```tsx wrong
<RadioGroup label="Backups" items={[{ id: "on", label: "On" }, { id: "off", label: "Off" }]} />
```

```tsx
<Checkbox label="Back up every night" />
```

## For styles

<!-- generated: for-styles RadioGroup -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="radio-group"]` |  | always | Holds the options. |
| `option` | `[data-livery="radio-group.option"]` | `root` | always, one for each entry | One option: the ring and its words. |
| `ring` | `[data-livery="radio-group.ring"]` | `option` | always, one for each entry | The ring that is filled when it is picked. Its edge can be seen. Acts by keyboard and pointer. |
| `icon` | `[data-livery="radio-group.icon"]` | `option` | it has an `icon`, one for each entry | Holds its icon. |
| `label` | `[data-livery="radio-group.label"]` | `option` | there are options, one for each entry | Holds the label. Pressing it picks the option. |
| `description` | `[data-livery="radio-group.description"]` | `option` | it has a `description`, one for each entry | The line under the label. |

| Drawn by the base | What it is |
| --- | --- |
| `[data-livery="radio-group.ring"]::before` | Takes the presses around the ring, which is smaller than a finger. |
| `[data-livery="radio-group.option"][data-checked] > [data-livery="radio-group.ring"]::after` | The dot of what is chosen. |
| `[data-livery="radio-group.option"][data-selecting] > [data-livery="radio-group.ring"]::after` | The dot grows out of the middle of its ring. |
| `[data-livery="radio-group.label"]::before` | Takes the presses on the whole option. |

| On | Choice |
| --- | --- |
| `root` | `[data-emphasis="normal"]` `[data-emphasis="quiet"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `option` | `[data-checked]` | it is picked | It is picked. | clear |
| `option` | `[data-disabled]` | `disabled` is set, for all or for this one | It cannot be picked. | visible |
| `root` | `[data-readonly]` | `readOnly` | It cannot be changed. | visible |
| `root` | `[data-required]` | it stands in a `Field` with `required` | One has to be picked. | free |
| `root` | `[data-invalid]` | it stands in a `Field` with an `error` | The answer was not accepted. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [select](../spec/motion.md#moments) | `option` | `data-selecting`, with the place and the size of the other one as for `resize` |
| [hover](../spec/motion.md#moments) | `option` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `option` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `ring` | `:focus-visible` |

<!-- /generated -->

- `radio-group.ring` is as large as an icon with a line around it. What can be pressed is the whole option.
- Whether an option is picked is on `radio-group.option`, so that a card can show it as a whole.
