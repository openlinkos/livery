# Menu

A list of actions behind a button.

## When to use

- Behind the button “More actions” of a row, a card or a page: what is needed now and then.
- Behind a button that stands for one thing, such as the person who is signed in, for the pages and settings that belong to it.
- For a few things that are turned on and off, such as the columns of a table.

## When not to use

| Instead of a menu for | Use |
| --- | --- |
| The one or two actions that people come for | `Button`, in view |
| Picking one of several values | `Select` or `SegmentedControl` |
| Fields, or anything that is typed | `Popover` |
| The navigation of a product | `AppShell` with a `NavList` |
| Finding any action by its name | `CommandPalette` |

## Examples

In a row. The trigger names the row, and the action that loses something comes last and asks first.

```tsx
function RowActions() {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Menu
        trigger={<IconButton icon="more" label="More actions for api-gateway" />}
        items={[
          { id: "settings", label: "Settings", icon: "settings", href: "/machines/api-gateway" },
          {
            id: "restart",
            label: "Restart",
            icon: "refresh",
            onPress: () => fetch("/api/machines/api-gateway/restart", { method: "POST" }),
          },
          {
            id: "delete",
            label: "Delete",
            icon: "delete",
            intent: "danger",
            onPress: () => setAsking(true),
          },
        ]}
      />
      <ConfirmDialog
        title="Delete api-gateway?"
        description="Its 3 monitors and all their records are deleted. This cannot be undone."
        action="Delete machine"
        open={asking}
        onOpenChange={setAsking}
        onConfirm={() => fetch("/api/machines/api-gateway", { method: "DELETE" })}
      />
    </>
  );
}
```

Groups, and entries that are turned on and off. The menu stays open while a person sets several.

```tsx
function Columns() {
  const [region, setRegion] = useState(true);
  return (
    <Menu
      trigger={<Button icon="table">Columns</Button>}
      items={[
        {
          id: "name",
          label: "Name",
          group: "Shown",
          toggle: "on",
          disabled: true,
          description: "Always shown.",
        },
        {
          id: "region",
          label: "Region",
          group: "Shown",
          toggle: region ? "on" : "off",
          onPress: () => setRegion(!region),
        },
        { id: "reset", label: "Reset to the usual ones", onPress: () => setRegion(true) },
      ]}
    />
  );
}
```

## Props

<!-- generated: props Menu -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `trigger` | content | **required** | The `Button` or `IconButton` that opens it, and beside which it stands. It names the menu, so it says of what: “More actions for api-gateway”. |
| `items` | list of entries, see below | **required** | The actions, those that are needed most first and `danger` last. |
| `open` | boolean |  | Whether it is open, when the project keeps it. Rarely needed. |
| `defaultOpen` | boolean | `false` | It is open at the start, when it keeps that itself. |
| `onOpenChange` | `(value: boolean) => void` |  | Called when it wants to open or close, for example to load the entries. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Unique in the list. |
| `label` | text | **required** | What it does, as a verb: “Restart”. A page is named: “Settings”. |
| `icon` | [icon name](../spec/conventions.md#icons) |  | Shown before the label. For all of a group, or for none. |
| `description` | text |  | One line under the label: what it means, or why it is `disabled`. |
| `intent` | `"neutral"` \| `"danger"` | `"neutral"` | What pressing it means.<br>`neutral`: An ordinary action.<br>`danger`: It deletes, stops or revokes something, and that cannot simply be undone. |
| `toggle` | `"on"` \| `"off"` |  | For an entry that turns something on and off. The menu then stays open. The label stays the same in both.<br>`on`: It turns something on and off, and it is on.<br>`off`: It turns something on and off, and it is off. |
| `disabled` | boolean | `false` | It is not available now. It can still be read. Say why in `description`. Leave out what is never available here. |
| `shortcut` | string |  | The keys that do the same anywhere on the page, joined by `+`: `mod+d`. `mod` is the command key on a Mac and Ctrl elsewhere. The project listens to them, the menu only shows them. |
| `group` | text |  | The heading that it stands under: “Export”. Entries with the same one stand together, where the first of them is. |
| `href` | string |  | The address it leads to. It is then a link. |
| `onPress` | `() => void` |  | Called when it is pressed by pointer, keyboard or assistive technology. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

- An entry is a verb: “Restart”, “Duplicate”. What leads to a page has the name of the page: “Settings”.
- An entry that opens a dialog does not need three dots after it.
- Give icons to all entries of a group or to none.
- Up to about ten entries. With more, group them, or ask whether some belong on the page.

## States

| State | What the project does |
| --- | --- |
| Not available now | `disabled`, with the reason in `description`. |
| Never available here, or not allowed to this person | Leave the entry out. |
| Nothing left | Leave the menu out. If it is there without entries, it says so. |
| Under way | The menu is closed by then. Show it on the thing itself, for example with `busy` on a button or in the row. |

## Keyboard

| Key | What it does |
| --- | --- |
| Enter, Space, Down | On the trigger: open it, with the focus on the first entry. |
| Up, Down | Move from entry to entry, and from the last to the first. Entries that are disabled can be reached as well. |
| Home, End | Move to the first and the last entry. |
| Letters | Move to the entry whose label starts with them. |
| Enter, Space | Press the entry. The menu closes, unless the entry is turned on and off. |
| Escape | Closes it and gives the focus back to the trigger. |
| Tab | Closes it and moves on. |

## Accessibility

- The menu is named by its trigger. With an `IconButton` in a row, the label names the row.
- An entry is announced by its label, then its description, its keys and whether it is on.
- The page beside it can be read and used while it is open.

## Do and do not

- Do keep the main action out of the menu. What people come for stays in view.
- Do not put a menu into a menu. Two levels are a sign that some of it belongs on a page.
- Do not close the gap that a disabled entry leaves by hiding it now and then. Entries that jump are pressed by mistake.

```tsx wrong
<Menu
  trigger={<Button>Region</Button>}
  items={[
    { id: "eu", label: "Europe", onPress: pickEurope },
    { id: "us", label: "North America", onPress: pickAmerica },
  ]}
/>
```

```tsx
<Menu
  trigger={<IconButton icon="more" label="More actions for the region" />}
  items={[
    { id: "settings", label: "Settings", href: "/regions/eu/settings" },
    { id: "history", label: "History", href: "/regions/eu/history" },
  ]}
/>
```

## For styles

<!-- generated: for-styles Menu -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="menu"]` |  | always | The surface beside the trigger. There while the menu is open. Family `overlay`. |
| `group` | `[data-livery="menu.group"]` | `root` | `items`, one for each entry | Holds the entries with the same `group`, or neighbours without one. |
| `heading` | `[data-livery="menu.heading"]` | `group` | the entries have a `group`, one for each entry | Shows the `group`. |
| `entry` | `[data-livery="menu.entry"]` | `group` | always, one for each entry | One action. Family `option`. Acts by keyboard and pointer. |
| `check` | `[data-livery="menu.check"]` | `entry` | the entry has a `toggle`, one for each entry | Shows whether it is on. It keeps its room while it is off. |
| `icon` | `[data-livery="menu.icon"]` | `entry` | the entry has an `icon`, one for each entry | Holds the icon. |
| `words` | `[data-livery="menu.words"]` | `entry` | always, one for each entry | Holds the label and the description. |
| `label` | `[data-livery="menu.label"]` | `words` | always, one for each entry | Holds the label. |
| `description` | `[data-livery="menu.description"]` | `words` | the entry has a `description`, one for each entry | Holds the description. |
| `shortcut` | `[data-livery="menu.shortcut"]` | `entry` | the entry has a `shortcut`, one for each entry | Shows the keys. |
| `empty` | `[data-livery="menu.empty"]` | `root` | no `items` | Says that there is nothing to choose from. |

| On | Choice |
| --- | --- |
| `entry` | `[data-intent="neutral"]` `[data-intent="danger"]` |
| `entry` | `[data-toggle="on"]` `[data-toggle="off"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `entry` | `[data-highlighted]` | the arrow keys or the pointer have reached it | Would be pressed with Enter. | clear |
| `entry` | `[data-disabled]` | the entry is `disabled` | It is not available now. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `root` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `entry`, `heading` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `root` | `data-ending-style` |
| [press](../spec/motion.md#moments) | `entry` | `data-pressing` until the movement has ended as well, with the place of the pointer |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Menu.nothing` | No actions | 没有可用的操作 | Shown in place of the entries when there are none. |

<!-- /generated -->

- An entry has the family `option`, which shows `data-highlighted` everywhere in the same way.
- `--available-height` on the root is the room between the trigger and the edge of the window. The family `overlay` keeps the menu within it.
- It opens under its trigger, from the same start, and goes above it when there is no room. No prop says where.
