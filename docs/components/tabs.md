# Tabs

Switches between views of one thing.

## When to use

- The pages of one object, in the `tabs` of its `PageHeader`. Each has an address.
- Short things that say the same in another form, in their place on the page: a request in different languages, a file and what it looks like.

## When not to use

| Instead of tabs for | Use |
| --- | --- |
| The parts of the product or of the settings | `NavList` |
| Filtering a list by a condition | `FilterBar` |
| Choosing a value of a form | `SegmentedControl`, `RadioGroup` |
| Steps that follow each other | A page for each, with a `Button` that leads on |
| Things that have to be compared | Both on the page, in a `Grid` |

## Examples

The pages of an object. Every entry has an address, the project's router shows the page, and `value` follows from the address.

```tsx
<Tabs
  label="db-primary"
  value="metrics"
  items={[
    { id: "overview", label: "Overview", href: "/machines/db-primary" },
    { id: "metrics", label: "Metrics", href: "/machines/db-primary/metrics" },
    { id: "alerts", label: "Alerts", href: "/machines/db-primary/alerts", count: 0 },
  ]}
/>
```

Views in one place. The tabs keep by themselves which one is shown.

```tsx
<Tabs
  label="Install the agent"
  items={[
    { id: "linux", label: "Linux", children: "Run the script as root." },
    { id: "docker", label: "Docker", children: "Start the image with the token." },
    { id: "windows", label: "Windows", children: "Open the installer." },
  ]}
/>
```

## Props

<!-- generated: props Tabs -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | What the views are of, as a noun: “api-gateway”, “Example request”. It is spoken, not shown. |
| `items` | list of entries, see below | **required** | The views, two to seven. Either every entry has `children`, and the views change in their place, or every entry has an `href`, and each view is a page of its own. |
| `value` | string |  | The `id` of the view that is shown, when the project keeps it. With addresses always give it: the address decides. |
| `defaultValue` | string |  | The `id` of the view that is shown at the start, when the tabs keep it themselves. Left out, it is the first. |
| `onValueChange` | `(value: string) => void` |  | Called with the `id` of the view that was chosen. Entries with an address lead there instead. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Tells the entry apart. It is the `value` while its view is shown. |
| `label` | text | **required** | What the view shows, as a noun in one or two words: “Checks”. |
| `count` | number |  | How many there are in the view, when it is a list. Zero is shown as well. |
| `children` | content |  | The view. It is taken off the page while another one is shown, and what was typed into it is gone. |
| `href` | string |  | The address of the view, for the pages of one object. The project's router shows the page. Without `children`. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

- Two to seven entries, each with a noun of one or two words.
- The first one is what most people come for.
- A count is how many there are in the view. A person sees without a press that there is nothing.
- Entries stay where they are. What does not exist for an object has an empty view that says so.

## States

- One entry is current. If the project takes the view away that is shown, the first one is shown.
- The view that is left is taken off the page. A form in it loses what was typed: use pages with addresses for forms, or keep the values in the project.

## Keyboard

Views in one place are one stop for Tab.

| Key | What it does |
| --- | --- |
| Tab | Goes to the entry of the current view, then to what can be pressed in the view, or to the view when there is nothing, then on. |
| Right, Left | Shows the next or the previous view, and the first after the last. The other way round in text from right to left. |
| Home, End | Shows the first or the last view. |

Pages with addresses are links: every one is a stop for Tab, and Enter leads there.

## Accessibility

- Views are a list of tabs with the name in `label`. The view has the name of its entry.
- Pages are a landmark for navigation with that name, and the current one is marked as such. A screen reader does not say “tab” there, because the whole page changes.
- The current entry has a line under it, not only another colour.
- The count is read after the name.

## Do and do not

- Do give an `href` to every entry or to none.
- Do not put tabs into the view of other tabs.
- Do not hide a mistake in a view that is not shown. What is wrong is said above the tabs.

```tsx wrong
<Tabs
  label="Machines"
  items={[
    { id: "all", label: "All", children: "12 machines" },
    { id: "offline", label: "Offline", children: "3 machines" },
  ]}
/>
```

```tsx
<Tabs
  label="db-primary"
  value="overview"
  items={[
    { id: "overview", label: "Overview", href: "/machines/db-primary" },
    { id: "log", label: "Log", href: "/machines/db-primary/log" },
  ]}
/>
```

## For styles

<!-- generated: for-styles Tabs -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="tabs"]` |  | always | The entries and the view under them. |
| `list` | `[data-livery="tabs.list"]` | `root` | always | Holds the entries, in as many lines as it takes. |
| `entry` | `[data-livery="tabs.entry"]` | `list` | always, one for each entry | Stands for one view. Acts by keyboard and pointer. |
| `label` | `[data-livery="tabs.label"]` | `entry` | always, one for each entry | Holds the name of the view. |
| `count` | `[data-livery="tabs.count"]` | `entry` | the entry has a `count`, one for each entry | Holds the count. |
| `panel` | `[data-livery="tabs.panel"]` | `root` | the entries have no `href` | Holds the view. |

| Drawn by the base | What it is |
| --- | --- |
| `[data-livery="tabs.entry"][data-current]::after` | The line under the current entry, which says it without the colour of the words. |
| `[data-livery="tabs.entry"][data-selecting]::after` | The line comes from the entry that was the current one. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `entry` | `[data-current]` | it is the entry that `value` names, or that was chosen last | Its view is shown. | clear |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `panel` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `panel` | `data-ending-style` |
| [select](../spec/motion.md#moments) | `entry` | `data-selecting`, with the place and the size of the other one as for `resize` |
| [count](../spec/motion.md#moments) | `count` | `data-rolling`, `data-digit` and `data-face` in the part |
| [hover](../spec/motion.md#moments) | `entry` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `entry` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `entry` | `:focus-visible` |

<!-- /generated -->

- Entries are `button` elements for views and `a` elements in a list for pages. Both have the same parts, so one rule styles both.
- The line under the current entry belongs to that entry. To let it come from the entry before, move it with `data-selecting`, as [the recipe](../spec/motion.md#select-a-ground-that-slides) does.
- The entries wrap. A look in which they stand in one box has to hold in two lines as well.
