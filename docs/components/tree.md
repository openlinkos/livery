# Tree

Shows things that contain things, to pick one or to choose several.

## When to use

- Things that stand in each other to a depth that differs: folders, clusters with groups of machines, a configuration.
- Beside a detail view: the tree picks, the view shows.
- To choose several things by the groups they stand in: the machines that a job runs on.

## When not to use

| Instead of a tree for | Use |
| --- | --- |
| The pages of a product or of its settings | `NavList` |
| Two levels that are always the same | A `Table` with groups, or a `Section` for each |
| Where in the tree the page is | `Breadcrumb` |
| Details behind a line | `Collapsible` |
| Picking one of many by name | `Combobox` or `ObjectSwitcher` |
| Choosing among things that stand in nothing | A `Table` with `selectable`, or a `Checkbox` with `items` |

## Examples

The entries are one list. Each says what contains it.

```tsx
<Tree
  label="Clusters"
  defaultValue="db-primary"
  items={[
    { id: "eu", label: "Europe", icon: "location" },
    { id: "eu-central", label: "eu-central", icon: "cluster", parent: "eu" },
    { id: "db-primary", label: "db-primary", icon: "machine", parent: "eu-central" },
    { id: "us", label: "United States", icon: "location" },
  ]}
/>
```

When a tree is large, load what an entry contains when it is opened. Until then, `container` says that there may be something.

```tsx
function Folders() {
  const [open, setOpen] = useState([] as readonly string[]);
  const [files, setFiles] = useState([] as readonly string[]);
  return (
    <Tree
      label="Folders"
      openItems={open}
      onOpenItemsChange={(ids) => {
        setOpen(ids);
        if (ids.includes("logs")) setFiles(["2026-03-01.log"]);
      }}
      items={[
        { id: "logs", label: "logs", icon: "folder", container: true, busy: files.length === 0 },
        ...files.map((name) => ({ id: name, label: name, parent: "logs" })),
      ]}
    />
  );
}
```

What a person does with an entry again and again stands at its end: a star, or a menu for a folder. An entry can say its condition too.

```tsx
function Machines() {
  const [favourites, setFavourites] = useState(["web-1"] as readonly string[]);
  const turn = (id: string) =>
    setFavourites((ids) => (ids.includes(id) ? ids.filter((one) => one !== id) : [...ids, id]));
  return (
    <Tree
      label="Machines"
      defaultOpenItems={["web"]}
      items={[
        { id: "web", label: "web", icon: "cluster" },
        { id: "web-1", label: "web-1", icon: "machine", parent: "web" },
        {
          id: "web-2",
          label: "web-2",
          icon: "machine",
          parent: "web",
          status: "info",
          statusLabel: "Terminal open",
        },
      ]}
      itemActions={({ id, label }) =>
        id === "web" ? (
          <Menu
            trigger={<IconButton icon="more" label={`More for ${label}`} />}
            items={[{ id: "rename", label: "Rename", onPress: () => {} }]}
          />
        ) : (
          <IconButton
            icon="favorite"
            label={`${label} is a favourite`}
            toggle={favourites.includes(id) ? "on" : "off"}
            onPress={() => turn(id)}
          />
        )
      }
    />
  );
}
```

With `selectable`, a person chooses several. A box on a group takes all in it, and shows a dash when only some are chosen. The project gets the machines, and not the groups.

```tsx
function Targets() {
  const [chosen, setChosen] = useState(["db-1"] as readonly string[]);
  return (
    <Section title="Where to run" description={`${chosen.length} machines`}>
      <Tree
        label="Machines"
        selectable
        selected={chosen}
        onSelectedChange={setChosen}
        items={[
          { id: "eu", label: "Europe" },
          { id: "db-1", label: "db-1", parent: "eu" },
          { id: "db-2", label: "db-2", parent: "eu" },
        ]}
      />
    </Section>
  );
}
```

## Props

<!-- generated: props Tree -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | What the things are: “Folders”, “Clusters”. Spoken, not shown. |
| `items` | list of entries, see below | **required** | All entries in one list, each with the ID of the one that contains it. Those with the same `parent` are shown in the order of the list. |
| `value` | string or `null` |  | The ID of the entry that is picked, or `null` for none. |
| `defaultValue` | string or `null` |  | The ID of the entry that is picked at first, when the component keeps it. |
| `onValueChange` | `(value: string) => void` |  | Another entry was picked. Gives its ID. |
| `selectable` | boolean | `false` | Entries have a box and can be chosen, to do something with several at once. The box of an entry that contains others stands for all that is in it. A press then chooses and does not pick. |
| `selected` | list of strings |  | The IDs of what is chosen, when the project keeps them. It gives those that contain nothing in the list; the ID of one that does means all in it. Those that are not in the list, because they are not loaded yet, stay chosen. |
| `defaultSelected` | list of strings |  | The IDs of what is chosen at the start, when the tree keeps them itself. |
| `onSelectedChange` | `(value: readonly string[]) => void` |  | Something was chosen, or is no longer. Gives the IDs of all that is chosen and contains nothing itself. |
| `itemActions` | `(item: TreeItem) => ReactNode` |  | What can be done with one entry: up to two `IconButton`, one of which may open a `Menu`. They stand at its end and name it: “Rename Invoices”. |
| `openItems` | list of strings |  | The IDs of the entries that show what they contain. |
| `defaultOpenItems` | list of strings |  | The IDs of the entries that are open at first, when the component keeps them. Without it, those that lead to the picked entry. |
| `onOpenItemsChange` | `(value: readonly string[]) => void` |  | An entry was opened or closed. Gives the IDs of all that are open. The place to load what one contains. |
| `busy` | boolean | `false` | The entries at the top are being loaded. Without entries it keeps their place; with entries they stay. |
| `empty` | content |  | Says that there are no entries, when there are none: a sentence, or an `EmptyState`. Left out, it says that there is nothing. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Its ID, unique in the whole tree. |
| `label` | text | **required** | Its name. |
| `parent` | string |  | The ID of the entry that contains it. Left out, or not in the list, it stands at the top. |
| `icon` | [icon name](../spec/conventions.md#icons) |  | What kind of thing it is. |
| `count` | number |  | How many things are in it. Say in `label` of the tree or on the page which. |
| `status` | `"neutral"` \| `"info"` \| `"success"` \| `"warning"` \| `"danger"` |  | In what condition it is. Shown together with `statusLabel` only.<br>`neutral`: Nothing to judge: off, paused, unknown, not started.<br>`info`: Under way, or worth knowing. Nothing has to be done.<br>`success`: As it should be: up, passed, finished.<br>`warning`: It works, and somebody should look at it before it stops working.<br>`danger`: It is broken, failed or refused. |
| `statusLabel` | text |  | The condition in one or two words: “Terminal open”. Give it to those that are not as usual, and not to all. |
| `container` | boolean | `false` | It can contain others, although none of them is in the list: it is empty, or they are loaded when it is opened. |
| `busy` | boolean | `false` | What it contains is being loaded. Shown while it is open. |
| `disabled` | boolean | `false` | It cannot be picked or chosen. It can still be opened. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

- `label` of an entry is its own name, not its path.
- Give all entries an icon, or none. It says what kind of thing it is, not in what condition.
- `count` is the same kind of number everywhere in the tree.
- `statusLabel` is for the few entries that are not as usual. When all are up, none has to say so. In a tree that is narrower than 16rem only the mark is seen, and the word is read out.
- What stands in `itemActions` names its entry: “Rename web”, not “Rename”. A star says what is so when it is on: “web-1 is a favourite”.

## States

| State | What the project does |
| --- | --- |
| The tree is loading | `busy`, with an empty list |
| The content of an entry is loading | `container` and `busy` on the entry |
| Loading the content of an entry failed | Close it again with `openItems`, and say what went wrong in a `Callout` or a toast |
| An entry contains nothing | `container` on the entry. Open, it says “Empty” |
| There is nothing at all | Nothing: it says “Empty”. If a person can add something, show an `EmptyState` instead |
| An entry cannot be picked | `disabled` on the entry. What it contains can still be reached |
| An entry cannot be chosen | The same. A group leaves it out, and has a dash when all others in it are chosen |
| All in a group is to be chosen before it is loaded | Give the ID of the group in `selected`. It means all in it, also when that comes later |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the picked entry, or to the first, from there through what can be done with it, and out of the tree. |
| Down, Up | Move to the next or the previous entry that is shown. |
| Right | Opens the entry. When it is open, moves to the first one in it. |
| Left | Closes the entry. When it is closed, moves to the one that contains it. |
| Home, End | Move to the first or the last entry that is shown. |
| Enter, Space | Pick the entry and open it. On the picked one, they open and close it. |
| Space, with `selectable` | Chooses the entry with all that is in it, or ends that. With Shift, all since the last one. Enter opens a group. |
| Ctrl or ⌘ and A, with `selectable` | Chooses all, or none when all are chosen. |
| Left, Right, on what can be done | Move between the buttons, and back to the entry. |
| Down, Up, on what can be done | Move on to the next or the previous entry. |
| Letters | Move to the next entry that starts with them. |
| * | Opens all entries that stand beside this one. |

Where text runs from right to left, Left and Right are swapped.

## Accessibility

- It follows the ARIA tree pattern: a screen reader says the name, how deep the entry is, its place, and whether it is open.
- An open entry without content is read with “Empty”.
- When the entry with the focus is closed away or deleted, the focus goes to the entry that contained it, or to the next one.
- The toggle is for the pointer only. The keyboard has Left and Right, and a tap opens an entry too. The box is for the pointer as well: the entry itself says that it is ticked, not ticked or partly ticked.
- The buttons of the entry with the focus follow it for Tab. Those of all others are passed over, so the tree stays one stop, however long it is.
- Of more than 60 entries, those far from the view are drawn with their name alone until somebody comes near. What a screen reader says of them is complete, and the browser finds their names.
- Left to the project: what stands in `itemActions` names the entry.

## Do and do not

- Do show the tree with the way to the picked entry open. It does so by itself, unless the project keeps `openItems`.
- Do not use a tree for something with one level.
- Do not put more into an entry than two buttons, one of which may open a menu. Everything else that can be done with the picked one stands beside the tree.
- Do not hide the only way to do something in `itemActions`. On a small screen it is easy to miss.
- Do not add up the groups to say how many are chosen. Count `selected`: it has no groups in it.

```tsx wrong
<Tree
  label="Files"
  items={[
    { id: "1", label: "logs" },
    { id: "2", label: "logs/2026-03-01.log" },
  ]}
/>
```

```tsx
<Tree
  label="Files"
  items={[
    { id: "1", label: "logs", icon: "folder" },
    { id: "2", label: "2026-03-01.log", icon: "document", parent: "1" },
  ]}
/>
```

## For styles

<!-- generated: for-styles Tree -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="tree"]` |  | always | Holds the entries, one under the other, whatever contains them. |
| `entry` | `[data-livery="tree.entry"]` | `root` | `items`, one for each entry | One entry. A press picks it and opens it, or chooses it. Family `option`. Acts by keyboard and pointer. |
| `guide` | `[data-livery="tree.guide"]` | `root` | an entry stands in an open one, one for each entry | Moves an entry in. There is one for each entry that it stands in. |
| `toggle` | `[data-livery="tree.toggle"]` | `entry` | the entry contains others, or could, one for each entry | Opens and closes the entry, without picking it. Acts by pointer. |
| `picker` | `[data-livery="tree.picker"]` | `entry` | `selectable` and `items`, one for each entry | Holds the box of an entry that can be chosen. It looks like that of a `Checkbox`, and is none: the entry says itself that it is chosen. Acts by pointer. |
| `icon` | `[data-livery="tree.icon"]` | `entry` | it has an `icon`, one for each entry | Holds the icon. |
| `label` | `[data-livery="tree.label"]` | `entry` | always, one for each entry | Holds the name. |
| `badge` | `[data-livery="tree.badge"]` | `entry` | it has a `statusLabel`, one for each entry | Holds the `StatusBadge`. |
| `count` | `[data-livery="tree.count"]` | `entry` | it has a `count`, one for each entry | Holds the number. |
| `actions` | `[data-livery="tree.actions"]` | `entry` | `itemActions` gives something for it, one for each entry | Holds what can be done with the entry, at its end. |
| `empty` | `[data-livery="tree.empty"]` | `root` | an open entry contains none, and none are being loaded, one for each entry | A line in an open entry that says that it contains nothing. |
| `loading` | `[data-livery="tree.loading"]` | `root` | an open entry is `busy` and contains none yet, one for each entry | The same line while they are being loaded. Holds a `Skeleton`. |

| On | Choice |
| --- | --- |
| `entry` | `[data-status="neutral"]` `[data-status="info"]` `[data-status="success"]` `[data-status="warning"]` `[data-status="danger"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-busy]` | `busy` | The entries at the top are being loaded. | A skeleton takes the place of what is not there yet. |
| `entry` | `[data-open]` | it was opened, or its ID is in `openItems` | Shows what it contains. | free |
| `entry` | `[data-selected]` | its ID is the `value` | The entry that is picked. | clear |
| `picker` | `[data-checked]` | `selected` has its ID, or those of all that is in it | It is chosen, and with it all that it contains. | The box looks as that of a `Checkbox` does. |
| `picker` | `[data-mixed]` | `selected` has the IDs of some of what is in it | Some of what it contains is chosen. | The box looks as that of a `Checkbox` does. |
| `entry` | `[data-disabled]` | the entry is `disabled` | It cannot be picked or chosen. | visible |

| On | Value | What it says |
| --- | --- | --- |
| `root` | `--livery-depth` | In how many entries the deepest one that is shown stands, and at least 1. |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `entry`, `empty`, `loading` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `entry` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `entry`, `empty`, `loading` | `data-ending-style` |
| [reorder](../spec/motion.md#moments) | `entry` | `data-moving`, with `--livery-move-x` and `--livery-move-y` |
| [select](../spec/motion.md#moments) | `entry` | `data-selecting`, with the place and the size of the other one as for `resize` |
| [count](../spec/motion.md#moments) | `count` | `data-rolling`, `data-digit` and `data-face` in the part |
| [hover](../spec/motion.md#moments) | `entry` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `entry` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `entry` | `:focus-visible` |

Movement: The toggle turns with `data-open`. The mark in a box comes and goes as in a `Checkbox`.

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Tree.nothing` | Empty | 空 | Stands where there are no entries. |

<!-- /generated -->

- All entries are children of the root, one under the other, so that a background reaches from edge to edge.
- An entry starts with one `guide` for each level above it. A style can draw a line in it. It is as wide as a toggle, so that an entry stands under the name of the one that contains it. The base makes the steps narrower only when all of them together would take more than two fifths of the tree; `--livery-depth` says how many there are.
- An entry without a toggle keeps the place of one free.
- `picker` holds the parts `checkbox.option`, `checkbox.box` and `checkbox.mark`, so what a style says of a `Checkbox` holds in a tree as well.
- `actions` gives its buttons a smaller `--lv-size-control` than the entry is high.
- The picked entry needs more than a colour. The base sets its name in the weight of a heading.
