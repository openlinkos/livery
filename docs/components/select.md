# Select

Picks one of up to about fifteen options that need no search.

## When to use

- One of several known things: a region, a role, a time zone out of a few.
- A setting whose options are clear from their names, so that they need not all be in view.

## When not to use

| Instead of a select for | Use |
| --- | --- |
| More than about fifteen options, or options one searches by name: machines, people | `Combobox` |
| Several of them at once | `Combobox` with `multiple`, or `Checkbox` with options |
| Two to five short options that should all be in view | `SegmentedControl` |
| A few options that need an explanation to compare them | `RadioGroup` |
| Yes or no | `Checkbox` or `Switch` |
| Something to do, such as “Restart” and “Delete” | `Menu` |

## Examples

The options are data. The value is the `id` of the one that is picked.

```tsx
<Field label="Region">
  <Select
    name="region"
    defaultValue="eu"
    items={[
      { id: "eu", label: "Europe" },
      { id: "us", label: "America" },
      { id: "ap", label: "Asia" },
    ]}
  />
</Field>
```

A line under the label helps to choose. Options with the same `group` stand under one heading.

```tsx
<Field label="Role">
  <Select
    defaultValue="viewer"
    items={[
      { id: "viewer", label: "Viewer", description: "Sees everything, changes nothing." },
      { id: "editor", label: "Editor", description: "Changes monitors and alerts." },
      { id: "owner", label: "Owner", description: "Also manages people and payment." },
    ]}
  />
</Field>
```

If “none” is an answer, it is an option like the others. `null` means that nobody has answered yet.

```tsx
function Group() {
  const [group, setGroup] = useState("none");
  return (
    <Select
      label="Group"
      value={group}
      onValueChange={setGroup}
      items={[
        { id: "none", label: "No group" },
        { id: "web", label: "Web servers", icon: "folder" },
        { id: "db", label: "Databases", icon: "folder" },
      ]}
    />
  );
}
```

## Props

<!-- generated: props Select -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `items` | list of entries, see below | **required** | The options, in the order in which a person looks for them. An empty list is allowed: the control then says that there is nothing to pick. |
| `value` | string or `null` |  | The `id` of the option that is picked, when the project keeps it. `null` when none is. One that is not in the list is shown as it is. |
| `defaultValue` | string or `null` |  | The option at the start, when the control keeps it itself. Give one whenever there is a usual answer. |
| `onValueChange` | `(value: string) => void` |  | Called with the `id` of the option that a person picks. |
| `label` | text |  | Its name when it does not stand in a `Field`. It is spoken, not shown. |
| `placeholder` | text |  | What stands there while nothing is picked: “No group”, “Any region”. When it is left out, a request to choose. |
| `name` | string |  | Its name in the data of a form, which gets the `id`. |
| `disabled` | boolean | `false` | It cannot be used now, and is not sent with a form. |
| `readOnly` | boolean | `false` | It can be read and focused, and not changed. |
| `busy` | boolean | `false` | The options are being loaded. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | The value it stands for. Unique in the list. |
| `label` | text | **required** | What a person reads. |
| `description` | text |  | A line under the label, if the label alone does not say enough. |
| `icon` | [icon name](../spec/conventions.md#icons) |  | What kind of thing it is, when the kinds differ. |
| `disabled` | boolean | `false` | It cannot be picked now. Leave out what can never be picked, and say in `description` why this one cannot. |
| `group` | text |  | The heading that it stands under: “Europe”. Entries with the same one stand together, where the first of them is. |

`ref` gives the root, an `HTMLButtonElement`.

<!-- /generated -->

## Content

- Labels are short, of the same kind, and differ in their first word: “Europe”, “America”. Not “Region Europe”, “Region America”.
- The order is the one a person expects: by size, by time, by how often it is picked. If there is none, the alphabet.
- `placeholder` says what applies while nothing is picked: “Any region”. When the person has to choose, leave it out.
- `icon` only when options are of different kinds. The same icon on every option says nothing.

## States

| State | What the project does |
| --- | --- |
| Nothing is picked | The value is `null`. Give a `defaultValue` whenever there is a usual answer. |
| `busy` | The options are being loaded. The control stays usable, and its list says so while it is empty. |
| No options | Gives an empty list. Say in the `help` of the `Field` where options come from. |
| Options could not be loaded | Gives the `Field` an `error`. |
| The value is not in the list | It is shown as its `id`. Better to add the option, with a label such as “db-3 (deleted)”. |
| `disabled` | The value does not matter now, and it is not sent with the form. |
| `readOnly` | The value matters and cannot be changed here. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the control. |
| Enter, Space, Up, Down | Opens the list. |
| Up, Down | Moves through the options. |
| Home, End | To the first and the last option. |
| Letters | To the next option that starts with them. |
| Enter, Space | Picks the option and closes the list. |
| Escape, Tab | Closes the list without a change. |

## Accessibility

- In a `Field` the name comes from there. Alone it needs `label`.
- The focus moves into the list when it opens and back when it closes. The page beside it can be used while it is open: a press on something else closes the list and presses that.
- The `description` of an option is read out after its label. The heading of a group is read out on entering it.
- An option that is not available can be reached and is read out as such, so that its `description` can say why.

## Do and do not

- Do sort the options before you give them. The component does not.
- Do not put “Choose…” into the options. It stands there by itself while nothing is picked.
- Do not use it for two options. A person has to open it to learn what the other one is.
- Do not do something as soon as an option is picked, except changing what the page shows. Saving needs a button or a word that it was saved.

```tsx wrong
<Select label="Region" defaultValue="" items={[{ id: "", label: "Please choose" }, …]} />
```

```tsx
<Select
  label="Region"
  items={[
    { id: "eu", label: "Europe" },
    { id: "us", label: "America" },
  ]}
/>
```

## For styles

<!-- generated: for-styles Select -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="select"]` |  | always | The control. Pressing it opens the list. Family `field`. Acts by keyboard and pointer. |
| `symbol` | `[data-livery="select.symbol"]` | `root` | the option has an `icon` | Holds the icon of what is picked. |
| `value` | `[data-livery="select.value"]` | `root` | always | What is picked, or the words for nothing. |
| `mark` | `[data-livery="select.mark"]` | `root` | no `busy` | Holds the icon that says that it opens. |
| `indicator` | `[data-livery="select.indicator"]` | `root` | `busy` | Shows that options are being loaded. |
| `popup` | `[data-livery="select.popup"]` | `document` | it is open | The options. Family `overlay`. |
| `heading` | `[data-livery="select.heading"]` | `popup` | an option has a `group` | The name of a group. |
| `option` | `[data-livery="select.option"]` | `popup` | it is open, one for each entry | One option. Family `option`. Acts by pointer. |
| `icon` | `[data-livery="select.icon"]` | `option` | it has an `icon` | Holds its icon. |
| `label` | `[data-livery="select.label"]` | `option` | it is open | Its label. |
| `description` | `[data-livery="select.description"]` | `option` | it has a `description` | The line under its label. |
| `check` | `[data-livery="select.check"]` | `option` | it is picked | Marks the option that is picked. |
| `loading` | `[data-livery="select.loading"]` | `popup` | it is open without options and `busy` | Says that the options are being loaded. |
| `empty` | `[data-livery="select.empty"]` | `popup` | it is open without options | Says that there is nothing to pick. |

| Drawn by the base | What it is |
| --- | --- |
| `[data-livery="select.value"]::after` | Holds the width of the longest answer, so that nothing beside it moves when another is picked. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-empty]` | no `value` and no `defaultValue` | Nothing is picked. | free |
| `root` | `[data-open]` | it is pressed | Its list is open. | free |
| `root` | `[data-busy]` | `busy` | Its options are being loaded. | visible |
| `root` | `[data-disabled]` | `disabled` | It cannot be used. | visible |
| `root` | `[data-readonly]` | `readOnly` | It cannot be changed. | visible |
| `root` | `[data-required]` | it stands in a `Field` with `required` | It has to be filled in. | free |
| `root` | `[data-invalid]` | it stands in a `Field` with an `error` | Its value was not accepted. | visible |
| `option` | `[data-highlighted]` | the arrow keys or the pointer are on it | Enter would pick it. | clear |
| `option` | `[data-selected]` | it is picked | It is picked. | by `check` |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `popup`, `check`, `symbol` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `option` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `popup`, `check`, `symbol` | `data-ending-style` |
| [change](../spec/motion.md#moments) | `value` | `data-changing` |
| [hover](../spec/motion.md#moments) | `root` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `root` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `root` | `:focus-visible` |
| [load](../spec/motion.md#moments) | `loading`, `indicator` | `data-busy`, or the part that says so |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Select.choose` | Choose… | 请选择… | Stands in the control while nothing is picked and there is no placeholder. |
| `Select.loading` | Loading | 正在加载 | Stands in the list while the options are being loaded. |
| `Select.nothing` | Nothing to choose from | 没有可选项 | Stands in the list when there are no options. |

<!-- /generated -->

- The root is a button of the family `field`. The list is a child of the body and at least as wide as the control: Base UI gives the width of the control as `--anchor-width`.
- `select.icon`, `select.label`, `select.description` and `select.check` are siblings in the option. The base places them with a grid.
