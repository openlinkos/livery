# NavList

A list of links to the parts of a product or of its settings, in groups.

## When to use

- The navigation of the product, in the `sidebar` of the `AppShell`.
- The areas of a product, in the `areas` of the `AppShell`, where the list is a row.
- The pages of the settings, in the side part of a `Split`.

## When not to use

| Instead of a navigation list for | Use |
| --- | --- |
| The pages of one object | `Tabs` with addresses |
| The way back to the pages above | `Breadcrumb` |
| Changing the workspace or the organization | `ObjectSwitcher` |
| Groups that filter a list on the same page | `FilterBar` |
| Actions | `Menu`, `Button` |

## Examples

Neighbours with the same `group` stand under its name. `current` stays the same on all pages below an entry.

```tsx
<NavList
  label="Product"
  current="machines"
  items={[
    { id: "overview", label: "Overview", href: "/", icon: "home" },
    { id: "machines", label: "Machines", href: "/machines", icon: "machine", group: "Infrastructure" },
    { id: "networks", label: "Networks", href: "/networks", icon: "network", group: "Infrastructure" },
    { id: "alerts", label: "Alerts", href: "/alerts", icon: "alert", count: 3, group: "Response" },
  ]}
/>
```

For a list that is longer than the window, groups that can be closed. The group of the current page opens by itself.

```tsx
<NavList
  label="Settings"
  collapsible
  current="tokens"
  items={[
    { id: "profile", label: "Profile", href: "/settings/profile", group: "Account" },
    { id: "tokens", label: "Access tokens", href: "/settings/tokens", group: "Account" },
    { id: "members", label: "Members", href: "/settings/members", group: "Organization" },
    { id: "billing", label: "Billing", href: "/settings/billing", group: "Organization" },
  ]}
/>
```

## Props

<!-- generated: props NavList -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | What the links lead to, as a noun: “Product”, “Settings”. It is spoken, not shown, and tells the lists of a page apart. |
| `items` | list of entries, see below | **required** | The links, in the order in which they stand. Without any, there is no list. |
| `current` | string |  | The `id` of the entry that the person is at, also while they are on a page below it. Left out, they are somewhere else. |
| `collapsible` | boolean | `false` | A person can close the groups and open them. For more than about fifteen entries. At the start only the group of the current entry is open. In the bar of an `AppShell` it has no effect. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Tells the entry apart. `current` names it. |
| `label` | text | **required** | What the page is called, in the same words as its title. |
| `href` | string | **required** | The address of the page. |
| `icon` | [icon name](../spec/conventions.md#icons) |  | What the page is about. Give one to every entry of the list or to none, and none twice. |
| `count` | number |  | How many are waiting there for a person: open alerts, unread messages. With 0 there is nothing to see. Leave it out where nobody ever has to act. |
| `group` | text |  | The heading that it stands under: “Infrastructure”. Entries with the same one stand together, where the first of them is. In the bar of an `AppShell` the heading is spoken, and one sees a gap. |

`ref` gives the root, an `HTMLElement`.

<!-- /generated -->

## Content

- Each entry is called what its page is called, in one or two words.
- Two to seven groups with nouns as names. A group of one entry is none: leave its `group` out.
- An order that stays: by how things belong together, not by how often they are used.
- The list has two levels, groups and entries. What lies above them are the `areas` of the `AppShell`, and what lies below them are `Tabs` on the page.

## States

- An entry is current also while a person is on a page below it. At most one is.
- Without entries there is no list, and no empty landmark.

In the `areas` of an `AppShell` the list knows from its place that it is a row, and there is nothing to say about it:

- The entries stand beside each other. A gap and a line stand for the heading of a group, which is still spoken.
- With too little room the first entries stay and the current one with them. The others are behind a button at the end, which says how many things wait there. They open in a list as it looks everywhere else, with their headings.
- In a narrow window the areas are in the drawer, and there the list is a column like any other.
- `collapsible` has no effect.

## Keyboard

| Key | What it does |
| --- | --- |
| Tab, Shift Tab | Goes to the next or the previous entry or heading. |
| Enter | Leads to the page, or opens and closes the group. |
| Space | Opens and closes the group. |

The entries are links, so each one is a stop for Tab. Links that lead to other pages are not a list to choose from with arrow keys.

## Accessibility

- It is a landmark for navigation. `label` is its name: every list on a page needs its own.
- The lists have the names of their groups. A screen reader says how many entries each one has.
- The current entry is marked for assistive technology as the current page. Among the areas it is marked as the current one of its list, because the page is an entry of the sidebar.
- The count is read after the name: “Alerts 3”.

## Do and do not

- Do show a count only where somebody has to do something. A number at every entry is noise.
- Do not mark an entry as new or as broken. What is wrong belongs on the page, and into the count of the alerts.
- Do not leave out `current` on a page below an entry: the person would lose their place.

```tsx wrong
<Stack gap="tight">
  <Link href="/machines">Machines</Link>
  <Link href="/alerts">Alerts (3)</Link>
</Stack>
```

```tsx
<NavList
  label="Product"
  items={[
    { id: "machines", label: "Machines", href: "/machines" },
    { id: "alerts", label: "Alerts", href: "/alerts", count: 3 },
  ]}
/>
```

## For styles

<!-- generated: for-styles NavList -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="nav-list"]` |  | always | The whole list. |
| `group` | `[data-livery="nav-list.group"]` | `root` | entries have a `group`, one for each entry | Holds the heading and the entries of one group. Not seen when none of its entries has room in a row. |
| `heading` | `[data-livery="nav-list.heading"]` | `group` | entries have a `group`, and the `arrangement` is `column`, one for each entry | Holds the name of the group. |
| `toggle` | `[data-livery="nav-list.toggle"]` | `heading` | entries have a `group`, and `collapsible` is given, one for each entry | Opens and closes the group. It fills the heading. Acts by keyboard and pointer. |
| `mark` | `[data-livery="nav-list.mark"]` | `toggle` | entries have a `group`, and `collapsible` is given, one for each entry | Shows whether the group is open. |
| `list` | `[data-livery="nav-list.list"]` | `root` | always, one for each entry | Holds the entries of a group, or those without one. Not seen when none of its entries has room in a row. |
| `entry` | `[data-livery="nav-list.entry"]` | `list` | always, one for each entry | One link. Not seen when it has no room in a row. Acts by keyboard and pointer. |
| `icon` | `[data-livery="nav-list.icon"]` | `entry` | one of the entries has an `icon`, one for each entry | Holds the icon. It is there and empty when only other entries have one, so that all words begin at the same place. |
| `label` | `[data-livery="nav-list.label"]` | `entry` | always, one for each entry | Holds the name. |
| `count` | `[data-livery="nav-list.count"]` | `entry` | the entry has a `count` that is not 0, one for each entry | Holds the count. |
| `more` | `[data-livery="nav-list.more"]` | `root` | the `arrangement` is `row`, and not all entries have room beside each other | Holds the button at the end of a row, which opens the entries without room and says how many wait there. |

| Drawn by the base | What it is |
| --- | --- |
| `[data-livery="nav-list.entry"][data-current]::before` | The bar beside the current entry. |
| `[data-livery="nav-list.entry"][data-selecting]::before` | The bar comes from the entry that was the current one. |
| `[data-livery="nav-list"][data-arrangement="row"]     [data-livery="nav-list.entry"][data-current]::before` | The bar stands under the entry. |

| On | Choice |
| --- | --- |
| `root` | `[data-arrangement="column"]` `[data-arrangement="row"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `entry` | `[data-current]` | `current` | The person is on this page or on one below it. | clear |
| `group` | `[data-open]` | `collapsible` is given, and the group has the current entry or was opened | The entries of the group are shown. | free |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [follow](../spec/motion.md#moments) | `entry` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [open](../spec/motion.md#moments) | `list` | `data-starting-style` and `data-ending-style`, with `--livery-height` |
| [select](../spec/motion.md#moments) | `entry` | `data-selecting`, with the place and the size of the other one as for `resize` |
| [count](../spec/motion.md#moments) | `count` | `data-rolling`, `data-digit` and `data-face` in the part |
| [hover](../spec/motion.md#moments) | `entry`, `toggle` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `entry`, `toggle` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `entry`, `toggle` | `:focus-visible` |

Movement: The mark of a group turns with `data-open`. In a row, which entries have room changes with the window, and nothing moves for it.

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `NavList.more` | More | 更多 | The button at the end of a row, and the list that it opens. |

<!-- /generated -->

- The current entry needs a sign beside the colour of its ground: a bar, an edge, a heavier weight.
- `[data-livery="nav-list"][data-arrangement="row"]` is the row. A heavier weight for the current entry would move all the others there each time that another one becomes it.
- What has no room in a row has the attribute `hidden`. It is not shown, also when a rule sets `display` for it.
- `nav-list.mark` turns by a quarter while the group is open. Its icon is mirrored in text from right to left, so it turns the other way there.
