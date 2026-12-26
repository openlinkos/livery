# CommandPalette

Finds pages, objects and actions from the keyboard.

## When to use

- Once in a product, around all its pages: the shortest way to any page, any object and what can be done here.

## When not to use

| Instead of a command palette for | Use |
| --- | --- |
| Picking a value in a form | `Combobox` |
| Changing which object the page is about | `ObjectSwitcher` |
| Searching in one table or list | `SearchInput` |
| A few actions for one object | `Menu` |
| The only way to an action | A button. The palette is a second way |

## Examples

It opens with ⌘ K, or Ctrl K where there is no command key. The `trigger` is for those who do not know that.

```tsx
function Finder({ onRestart }: { readonly onRestart: () => void }) {
  return (
    <CommandPalette
      trigger={<Button>Find</Button>}
      placeholder="Find a machine, a page or an action"
      items={[
        { id: "machines", label: "Machines", group: "Pages", icon: "machine", href: "/machines" },
        {
          id: "db-primary",
          label: "db-primary",
          description: "10.0.0.4",
          group: "Machines",
          icon: "machine",
          href: "/machines/db-primary",
        },
        {
          id: "restart",
          label: "Restart db-primary",
          group: "Actions",
          icon: "refresh",
          shortcut: "mod+shift+r",
          onPress: onRestart,
        },
      ]}
    />
  );
}
```

When a server finds the objects, `onSearchCommit` says when to ask it. What it found is marked `always`, because it was already found, perhaps by something that the palette does not see.

```tsx
function Finder() {
  const [machines, setMachines] = useState([{ id: "db-primary", label: "db-primary" }]);
  const [busy, setBusy] = useState(false);
  const latest = useRef("");
  const search = async (words: string) => {
    latest.current = words;
    setBusy(true);
    const answer = await fetch(`/api/machines?words=${encodeURIComponent(words)}`);
    const found = await answer.json();
    // A late answer to an earlier question would replace the right one.
    if (latest.current !== words) return;
    setMachines(found);
    setBusy(false);
  };
  return (
    <CommandPalette
      onSearchCommit={search}
      busy={busy}
      items={[
        { id: "settings", label: "Settings", group: "Pages", href: "/settings" },
        ...machines.map((machine) => ({ ...machine, group: "Machines", always: true })),
      ]}
    />
  );
}
```

An action can use what was typed:

```tsx
function Creator() {
  const [text, setText] = useState("");
  const create = { id: "create", label: `Create a machine “${text}”`, always: true };
  return (
    <CommandPalette
      search={text}
      onSearchChange={setText}
      items={[
        { id: "machines", label: "Machines", href: "/machines" },
        ...(text === "" ? [] : [create]),
      ]}
    />
  );
}
```

## Props

<!-- generated: props CommandPalette -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `items` | list of entries, see below | **required** | Everything that can be found: pages, objects, and what can be done here. The component finds, sorts and groups them. At most 100 are shown at a time. |
| `trigger` | content |  | One `Button` or `IconButton` that opens it, for those who do not know the keys. |
| `placeholder` | text |  | What can be found here: “Find a machine, a page or an action”. Without it, words that fit everywhere. |
| `open` | boolean |  | Whether it is open, when the project keeps it. |
| `defaultOpen` | boolean | `false` | Whether it is open at first, when the component keeps it. |
| `onOpenChange` | `(value: boolean) => void` |  | It opened or closed. The place to load the entries only once they are needed. |
| `search` | string |  | What is typed, when the project keeps it. |
| `defaultSearch` | string |  | What is typed at first. |
| `onSearchChange` | `(value: string) => void` |  | Called with the new text at every key, and with an empty one after it closed. For entries that need what is typed. |
| `onSearchCommit` | `(value: string) => void` |  | Called with the text when a person stops typing for a moment, and with an empty one after it closed. For asking a server. |
| `busy` | boolean | `false` | More entries are being loaded. Without entries it keeps their place; with entries they stay. |
| `error` | text |  | Why entries are missing: “Machines could not be loaded.” The others are shown. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Its ID, unique in the list. |
| `label` | text | **required** | The name of the page or object, or the action as a verb with its object: “Restart db-primary”. |
| `description` | text |  | What tells it from others with the same name. It is searched too. |
| `group` | text |  | The heading that it stands under: “Pages”, “Machines”. Entries with the same one stand together, where the first of them is. |
| `icon` | [icon name](../spec/conventions.md#icons) |  | What kind of thing it is, or what the action does. |
| `keywords` | list of strings |  | Other words that people type for it: an older name, an abbreviation, the pinyin. Not shown. |
| `shortcut` | string |  | The keys that do the same without the palette, as in `Shortcut`: `mod+shift+r`. They are only shown; the project listens to them. |
| `href` | string |  | The address of the page or object. The entry is then a link. |
| `onPress` | `() => void` |  | Does the action. Called after the palette is closed, so that it can open a dialog or move the focus. |
| `disabled` | boolean | `false` | It cannot be done now. Say why in the `description`. |
| `always` | boolean | `false` | Shown whatever was typed: results that the server found, or an action made from the text, such as “Create machine “db-3””. |

`ref` gives the part `control`, an `HTMLInputElement`.

<!-- /generated -->

## Content

- A page or an object is called what it is called everywhere: “Machines”, “db-primary”.
- An action is a verb with its object: “Restart db-primary”. Only “Restart” says nothing in a list.
- `group` says the kind, in the plural: “Pages”, “Machines”, “Actions”. Three to six groups.
- Put first what people need most often. That is what they see before they type.
- `keywords` are for words that people type and do not find: older names, abbreviations, the pinyin of a Chinese name.

## States

| State | What the project does |
| --- | --- |
| The entries are loading | `busy`. Give what is already known, such as the pages |
| A server is asked | `busy` until the answer to the last text is there. Drop answers to older ones |
| Some entries could not be loaded | `error`, and the others in `items` |
| Nothing was found | Nothing. It says so, with the text |
| An action cannot be done now | `disabled`, with the reason in `description`. Leave out what the person may never do |

## Keyboard

| Key | What it does |
| --- | --- |
| ⌘ K, Ctrl K | Opens it from anywhere on the page, and closes it. |
| Letters | Find entries. The first one is highlighted. |
| Down, Up | Move the highlight. After the last one comes the first. |
| Enter | Takes the highlighted entry. |
| Escape | Closes it. |

Something on the page that uses ⌘ K or Ctrl K itself, such as a terminal, keeps it. While a dialog is open, the palette does not open.

## Accessibility

- It is a dialog with a combobox and its list. The focus stays in the field, and the highlighted entry is read.
- How many entries were found, or that there are none, is announced politely. An `error` is announced at once.
- When it closes, the focus goes back to where it was, unless the action moved it.
- `onPress` is called at the press itself, after the palette is gone. So it can open a dialog, copy a text or open a window.

## Do and do not

- Do have one in a product. Give it the entries of the page in addition to those that are always there.
- Do ask in a `ConfirmDialog` before an action that destroys something, the same as anywhere else.
- Do not hide an action in it that stands nowhere else.
- Do not listen to ⌘ K yourself.

```tsx wrong
<CommandPalette items={[{ id: "1", label: "Machine", href: "/machines/db-primary" }]} />
```

```tsx
<CommandPalette
  items={[
    {
      id: "db-primary",
      label: "db-primary",
      description: "10.0.0.4",
      group: "Machines",
      href: "/machines/db-primary",
    },
  ]}
/>
```

## For styles

<!-- generated: for-styles CommandPalette -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="command-palette"]` |  | `open`, or `defaultOpen` | The surface above the page. It is there while the palette is open. Family `dialog`. |
| `scrim` | `[data-livery="command-palette.scrim"]` | `document` | `open`, or `defaultOpen` | Darkens the page behind it. A press on it closes the palette. |
| `field` | `[data-livery="command-palette.field"]` | `root` | `open`, or `defaultOpen` | The line with the text, at the top. |
| `icon` | `[data-livery="command-palette.icon"]` | `field` | `open`, or `defaultOpen` | Holds the icon of the search. |
| `control` | `[data-livery="command-palette.control"]` | `field` | `open`, or `defaultOpen` | Where one types. It keeps the focus. Acts by keyboard and pointer. |
| `indicator` | `[data-livery="command-palette.indicator"]` | `field` | `busy` | Shows that entries are being loaded. |
| `list` | `[data-livery="command-palette.list"]` | `root` | `open`, or `defaultOpen` | Holds the entries. Scrolls. |
| `group` | `[data-livery="command-palette.group"]` | `list` | entries have a `group`, one for each entry | Entries that belong together. |
| `heading` | `[data-livery="command-palette.heading"]` | `group` | entries have a `group`, one for each entry | Holds the name of a group. |
| `entry` | `[data-livery="command-palette.entry"]` | `list` | something was found, one for each entry | Something that was found. Family `option`. Acts by pointer. |
| `mark` | `[data-livery="command-palette.mark"]` | `entry` | an entry has an `icon`, one for each entry | Holds the icon of an entry. |
| `label` | `[data-livery="command-palette.label"]` | `entry` | always, one for each entry | Holds its name. |
| `match` | `[data-livery="command-palette.match"]` | `label` | something is typed, one for each entry | The letters of the name that were typed. |
| `description` | `[data-livery="command-palette.description"]` | `entry` | an entry has a `description`, one for each entry | Holds the rest. |
| `shortcut` | `[data-livery="command-palette.shortcut"]` | `entry` | an entry has a `shortcut`, one for each entry | Holds the `Shortcut`, at the end of the line. |
| `empty` | `[data-livery="command-palette.empty"]` | `root` | nothing was found | Says that nothing was found. |
| `rest` | `[data-livery="command-palette.rest"]` | `root` | more than 100 were found | Says that there is more than what is shown. |
| `problem` | `[data-livery="command-palette.problem"]` | `root` | `error` | Holds the `Callout` that says why entries are missing. |
| `footer` | `[data-livery="command-palette.footer"]` | `root` | `open`, or `defaultOpen` | Says which keys do what. |
| `hint` | `[data-livery="command-palette.hint"]` | `footer` | always, one for each entry | One of the keys, with what it does. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-busy]` | `busy` | Entries are being loaded. | visible |
| `entry` | `[data-highlighted]` | it is the first one, or the arrows or the pointer moved to it | Enter would take this one. | clear |
| `entry` | `[data-disabled]` | the entry is `disabled` | It cannot be done now. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `root`, `scrim` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `entry` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `root`, `scrim` | `data-ending-style` |
| [press](../spec/motion.md#moments) | `entry` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [load](../spec/motion.md#moments) | `indicator` | `data-busy`, or the part that says so |

Movement: Entries do not move while a person types.

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `CommandPalette.label` | Find a page or an action | 查找页面或操作 | The name of the palette. Spoken, and shown in place of a `placeholder`. |
| `CommandPalette.results` | Results | 结果 | The name of the list. Spoken. |
| `CommandPalette.close` | Close | 关闭 | The name of the button that closes it. |
| `CommandPalette.count` | Results: {count} | {count} 条结果 | Spoken when other entries are shown. |
| `CommandPalette.loading` | Loading | 正在加载 | Spoken while there are no entries yet. |
| `CommandPalette.noMatch` | Nothing found for “{text}”. | 没有找到“{text}”。 | Stands there when nothing was found. |
| `CommandPalette.nothing` | There is nothing to find here. | 这里没有可以查找的内容。 | Stands there when there are no entries at all. |
| `CommandPalette.rest` | The first {shown} of {count}. Type more to find the others. | 共 {count} 条，显示前 {shown} 条。继续输入可缩小范围。 | Stands under the entries when more were found than are shown. |
| `CommandPalette.move` | Move | 移动 | What the arrows do. |
| `CommandPalette.take` | Open or do | 打开或执行 | What Enter does. |
| `CommandPalette.leave` | Close | 关闭 | What Escape does. |

<!-- /generated -->

- Its upper edge stays in place while the number of entries changes, so that nothing jumps under the eyes. Set where it stands with `inset-block-start`, and not from the middle.
- The entry holds an icon, the name, the description and a `Shortcut` in one line that wraps.
- In front of the close button in the `field` stands the `indicator` while entries are loaded. Keep its room free, or the text moves.
