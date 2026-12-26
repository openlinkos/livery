# Combobox

Picks one or several of many options, with search.

## When to use

- One of more than about fifteen options: a machine, a time zone, a model.
- Several of a list, however long it is: the people who are told, the labels of a ticket.
- Options that only the server knows, found while a person types.

## When not to use

| Instead of a combobox for | Use |
| --- | --- |
| Up to about fifteen options | `Select` |
| A few options that need an explanation, or several of a few | `RadioGroup`, `Checkbox` with `items` |
| Any words at all, with or without hits | `SearchInput` |
| A value that does not have to be in the list | `TextInput` |
| A way to every page and command | `CommandPalette` |
| Which workspace or machine the page is about | `ObjectSwitcher` |

## Examples

```tsx
<Field label="Machine">
  <Combobox
    name="machine"
    items={[
      { id: "m-101", label: "db-primary", description: "Frankfurt, 10.0.3.14" },
      { id: "m-102", label: "db-replica", description: "Virginia, 10.1.3.14" },
      { id: "m-201", label: "worker-1", description: "Frankfurt, 10.0.4.2", keywords: ["cron"] },
    ]}
  />
</Field>
```

With `multiple` the value is a list.

```tsx
<Field label="Tell these people" help="They get a message when the run ends.">
  <Combobox
    multiple
    defaultValue={["ada"]}
    onValueChange={(ids) => fetch("/api/watchers", { method: "PUT", body: JSON.stringify(ids) })}
    items={[
      { id: "ada", label: "Ada", description: "Research", icon: "person" },
      { id: "zoe", label: "Zoé", description: "Support", icon: "person" },
      { id: "night-watch", label: "Night watch", description: "Agent", icon: "agent" },
    ]}
  />
</Field>
```

With `onSearchCommit` the server finds the options. What is picked keeps its label when a search brings others.

```tsx
function Reviewer() {
  const [people, setPeople] = useState([{ id: "ada", label: "Ada", description: "Research" }]);
  const [busy, setBusy] = useState(false);
  const latest = useRef("");
  const search = async (words: string) => {
    latest.current = words;
    setBusy(true);
    const answer = await fetch(`/api/people?words=${encodeURIComponent(words)}`);
    const found = await answer.json();
    // A late answer to an earlier question would replace the right one.
    if (latest.current !== words) return;
    setPeople(found);
    setBusy(false);
  };
  return (
    <Field label="Reviewer">
      <Combobox items={people} onSearchCommit={search} busy={busy} defaultValue="ada" />
    </Field>
  );
}
```

## Props

<!-- generated: props Combobox -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `items` | list of entries, see below | **required** | The options, the likely ones first. With `onSearchCommit` those that fit what was typed. |
| `multiple` | boolean | `false` | Several can be picked. They stand in the control, each with a button that removes it. The list stays open for the next one, unless it was searched. |
| `value` | `string \| null \| readonly string[]` |  | The `id` of the option that is picked, or `null`; with `multiple` a list of them. When the project keeps it. |
| `defaultValue` | `string \| null \| readonly string[]` |  | What is picked at the start, when the control keeps it itself. |
| `onValueChange` | `(value: string \| null \| readonly string[]) => void` |  | Called with the `id` that is picked now, or with `null` when a `clearable` one was cleared; with `multiple` with all of them. |
| `clearable` | boolean | `false` | Without `multiple`: What is picked can be taken back: there is a button for it, and `onValueChange` then gives `null`. Without it `onValueChange` only gives values, so a project that always has one can keep it as it is. A list of several can always be emptied. |
| `onSearchCommit` | `(value: string) => void` |  | Called with the words when a person stops typing for a moment, and with an empty text when they are done. For asking a server: the project then gives the `items` that fit, and the control shows them as they are. Without it the control searches `items` itself. |
| `label` | text |  | Its name when it does not stand in a `Field`. It is spoken, not shown. |
| `placeholder` | text |  | What stands there while nothing is picked: “Anybody”, “All machines”. When it is left out, a request to search. |
| `name` | string |  | Its name in the data of a form, which gets the `id`, or one entry for each. |
| `disabled` | boolean | `false` | It cannot be used now, and is not sent with a form. |
| `readOnly` | boolean | `false` | It can be read and focused, and not changed. |
| `busy` | boolean | `false` | Options are being loaded. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | The value it stands for. Unique in the list. |
| `label` | text | **required** | What a person reads and searches. |
| `description` | text |  | A line under the label that tells it from similar ones. It is searched too. |
| `keywords` | list of strings |  | Other words that find it and are not shown: a short form, an old name, the name in another language. |
| `icon` | [icon name](../spec/conventions.md#icons) |  | What kind of thing it is, when the kinds differ. |
| `disabled` | boolean | `false` | It cannot be picked now. Say in `description` why. |
| `group` | text |  | The heading that it stands under: “Agents”. Entries with the same one stand together, where the first of them is. |

`ref` gives the part `control`, an `HTMLInputElement`.

<!-- /generated -->

## Content

- A label is what people call the thing. The description tells two with the same label apart: a place, an address, a team.
- What people type instead of the label goes into `keywords`: “k8s” for Kubernetes, `zhang wei` for 张伟.
- The placeholder says what holds while nothing is picked: “Anybody”. It is no place for help.

## States

| State | What the project does |
| --- | --- |
| Nothing is picked | The value is `null`, or `[]` with `multiple`. Whether a person can go back to that, `clearable` says. |
| No options, none that fits | Nothing. The list says so. |
| More than 100 fit | Nothing. The first 100 are shown, with a line that says so. Put the likely ones first. |
| `busy` | Options are on their way. Those that are there can be picked. |
| Loading failed | Gives the `Field` an `error` and offers to try again. |
| The option is gone | Leaves the value. The control shows its `id` until something else is picked. |

## Keyboard

| Key | What it does |
| --- | --- |
| Letters | Search, and open the list. The first option that fits is highlighted. |
| Down, Up | Open the list, and move in it. |
| Enter | Picks the option that is highlighted. |
| Escape | Closes the list, and puts back what stood there. |
| Backspace in an empty control | With `multiple` removes the last one that is picked. |
| Left at the start | With `multiple` moves to those that are picked. Delete or Backspace removes the one with the focus. |

The buttons in the control are no stops for Tab. Whatever they do the keys above do too.

## Accessibility

- In a `Field` the name comes from there. Alone it needs `label`.
- The focus stays in the control while one moves in the list. A screen reader reads the option that is highlighted, with its description.
- What the list says about itself — nothing fits, it is loading, there are more — is read out.
- While the list is open, the rest of the page cannot be reached with a screen reader. Escape leads back.

## Do and do not

- Do let the control search by itself when the project has all options. A few thousand are no problem.
- Do give the option that is picked in `items` at the start, so that its label is known.
- Do not open a dialog to search in. The list is as long as it has to be.
- Do not use it for five options. One has to type or open it to see them.

```tsx wrong
<Combobox label="Environment" items={[{ id: "staging", label: "Staging" }, { id: "live", label: "Live" }]} />
```

```tsx
<Select
  label="Environment"
  items={[
    { id: "staging", label: "Staging" },
    { id: "live", label: "Live" },
  ]}
/>
```

## For styles

<!-- generated: for-styles Combobox -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="combobox"]` |  | always | The frame. Pressing it opens the list. Family `field`. |
| `picked` | `[data-livery="combobox.picked"]` | `root` | several can be picked, and one is, one for each entry | Holds the `Tag` of one of those that are picked. |
| `control` | `[data-livery="combobox.control"]` | `root` | always | Where one types. Acts by keyboard and pointer. |
| `clear` | `[data-livery="combobox.clear"]` | `root` | something is picked, and it is `clearable` or `multiple` | Holds the button that takes back what is picked. |
| `mark` | `[data-livery="combobox.mark"]` | `root` | no `busy` | Holds the icon that says that it opens. |
| `indicator` | `[data-livery="combobox.indicator"]` | `root` | `busy` | Shows that options are being loaded. |
| `popup` | `[data-livery="combobox.popup"]` | `document` | it is open | The options that fit. Family `overlay`. |
| `heading` | `[data-livery="combobox.heading"]` | `popup` | an option has a `group` | The name of a group. |
| `option` | `[data-livery="combobox.option"]` | `popup` | it is open, one for each entry | One option. Family `option`. Acts by pointer. |
| `icon` | `[data-livery="combobox.icon"]` | `option` | it has an `icon` | Holds its icon. |
| `label` | `[data-livery="combobox.label"]` | `option` | it is open | Its label. |
| `description` | `[data-livery="combobox.description"]` | `option` | it has a `description` | The line under its label. |
| `check` | `[data-livery="combobox.check"]` | `option` | it is picked | Marks an option that is picked. |
| `loading` | `[data-livery="combobox.loading"]` | `popup` | it is open and `busy` | Says that options are being loaded, in their place or under them. |
| `empty` | `[data-livery="combobox.empty"]` | `popup` | it is open, no option fits, and none are being loaded | Says that no option fits, or that there are none. |
| `rest` | `[data-livery="combobox.rest"]` | `popup` | it is open, and more than 100 options fit | Says that there are more options than are shown. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-empty]` | no `value` and no `defaultValue` | Nothing is picked. | free |
| `root` | `[data-open]` | it is pressed, or typed into | Its list is open. | free |
| `root` | `[data-busy]` | `busy` | Options are being loaded. | visible |
| `root` | `[data-disabled]` | `disabled` | It cannot be used. | visible |
| `root` | `[data-readonly]` | `readOnly` | It cannot be changed. | visible |
| `root` | `[data-required]` | it stands in a `Field` with `required` | It has to be filled in. | free |
| `root` | `[data-invalid]` | it stands in a `Field` with an `error` | Its value was not accepted. | visible |
| `option` | `[data-highlighted]` | the arrow keys or the pointer are on it, or it is the first that fits | Enter would pick it. | clear |
| `option` | `[data-selected]` | it is picked | It is picked. | by `check` |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `popup`, `check`, `picked`, `clear` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `option` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `popup`, `check`, `picked`, `clear` | `data-ending-style` |
| [reorder](../spec/motion.md#moments) | `picked` | `data-moving`, with `--livery-move-x` and `--livery-move-y` |
| [hover](../spec/motion.md#moments) | `root` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [focus](../spec/motion.md#moments) | `control` | `:focus-visible` |
| [load](../spec/motion.md#moments) | `loading`, `indicator` | `data-busy`, or the part that says so |

Movement: Entries that come and go while a person types do not move, or every key would set the list in motion.

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Combobox.search` | Search… | 搜索… | Stands in the control while nothing is picked and there is no placeholder. |
| `Combobox.clear` | Clear | 清除 | The name of the button that takes back what is picked. |
| `Combobox.loading` | Loading | 正在加载 | Stands in the list while options are being loaded. |
| `Combobox.nothing` | Nothing to choose from | 没有可选项 | Stands in the list when there are no options at all. |
| `Combobox.noMatch` | Nothing found for “{text}”. | 没有找到“{text}”。 | Stands in the list when no option fits what was typed. |
| `Combobox.rest` | The first {shown} of {count}. Type more to find the others. | 共 {count} 项，显示前 {shown} 项。继续输入可缩小范围。 | Stands under the options when more fit than are shown. |

<!-- /generated -->

- The list is as wide as the control or wider. Base UI gives its width in `--anchor-width`.
- `combobox.picked` takes the focus itself, inside a frame that shows it already. It needs a second sign that says which one it is.
- With many that are picked the frame grows to six lines, and then scrolls.
