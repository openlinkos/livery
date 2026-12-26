# FilterBar

Narrows down a table or a list: search, filters, and the way to clear them.

## When to use

- Above a `Table`, a `LogViewer` or a list that people narrow down again and again.
- There are one or more facts with a known set of values: region, state, owner.
- What is chosen should be seen at a glance and be easy to take back.

## When not to use

| Instead of a filter bar for | Use |
| --- | --- |
| One choice between two to four views of the same things | `SegmentedControl` |
| Settings that are sent together | `Form` |
| Finding a thing anywhere in the product | `CommandPalette` |
| The order of the rows | The heads of the `Table` |

## Examples

Above a table that is there already. The project keeps the search and the choice, and narrows the rows down itself.

```tsx
import { FilterBar, type FilterValue, Table } from "@openlinkos/livery";
import { useState } from "react";

interface Machine {
  id: string;
  name: string;
  region: string;
}

const regions = ["Frankfurt", "Singapore", "Virginia"];

export function Machines({ machines }: { machines: readonly Machine[] }) {
  const [search, setSearch] = useState("");
  const [value, setValue] = useState<FilterValue>({});
  const found = machines.filter(
    ({ name, region }) => name.includes(search) && (value["region"]?.includes(region) ?? true),
  );
  return (
    <>
      <FilterBar
        label="Filter machines"
        searchLabel="Search names"
        search={search}
        onSearchChange={setSearch}
        items={[
          { id: "region", label: "Region", options: regions.map((id) => ({ id, label: id })) },
        ]}
        value={value}
        onValueChange={setValue}
        count={found.length}
      />
      <Table
        label="Machines"
        rows={found}
        columns={[{ id: "name", label: "Name", cell: ({ name }) => name }]}
        empty="No machine matches these filters."
      />
    </>
  );
}
```

For a list that a server narrows down. `onSearchCommit` waits until a person stops typing, so not every key is a request.

```tsx
<FilterBar
  label="Filter sign-ins"
  searchLabel="Search people and addresses"
  onSearchCommit={(words) => console.log("fetch", words)}
  items={[
    {
      id: "result",
      label: "Result",
      single: true,
      options: [
        { id: "allowed", label: "Allowed", count: 1180 },
        { id: "refused", label: "Refused", count: 24 },
      ],
    },
  ]}
  onValueChange={(value) => console.log("fetch", value)}
  count={1204}
/>
```

## Props

<!-- generated: props FilterBar -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | What is narrowed down: “Filter machines”. It is spoken, not shown. |
| `searchLabel` | text |  | What the search looks through: “Search names and addresses”. It stands in the empty field and is its name. Without it there is no search. |
| `search` | string |  | The words searched for, when the project keeps them. |
| `defaultSearch` | string |  | The words at the start, when the bar keeps them itself. |
| `onSearchChange` | `(value: string) => void` |  | Called at every key. For a list that is there already. |
| `onSearchCommit` | `(value: string) => void` |  | Called when a person stops typing for a moment, presses Enter or clears the search. For asking a server. |
| `items` | list of entries, see below |  | The filters, the most used first. Filters narrow each other down; options of one filter add up. |
| `value` | `{ readonly [filter: string]: readonly string[] }` |  | The IDs of the chosen options for each filter, when the project keeps them, for example in the address of the page. A filter without a choice is not in it. |
| `defaultValue` | `{ readonly [filter: string]: readonly string[] }` |  | What is chosen at the start, when the bar keeps it itself. |
| `onValueChange` | `(value: { readonly [filter: string]: readonly string[] }) => void` |  | Called with the choice in all filters when one of them changes. |
| `children` | content |  | Controls that are no list of options, such as a `SegmentedControl` or a `TimeRangeInput`. They stand after the filters, and the button that clears leaves them alone. |
| `count` | number |  | How many things are left. It is shown and announced, so that a change is noticed without looking. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Its key in `value`. |
| `label` | text | **required** | One or two words: “Region”. |
| `options` | list of entries, see below | **required** | What can be chosen. With more than seven there is a field to find one by typing. |
| `single` | boolean | `false` | Only one option at a time makes sense, such as whether something is on. |

Each entry of `options`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | What stands in `value`. |
| `label` | text | **required** | What it is called. |
| `count` | number |  | How many things it leaves. Give it for all options or for none. |
| `disabled` | boolean | `false` | It cannot be chosen now. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

`FilterValue` is the type of `value`: `{ region: ["fra", "sin"], state: ["up"] }`. A filter without a choice is not in it, so an empty object means that nothing is filtered.

## Content

- `label` says what is narrowed down. It is only heard: “Filter machines”.
- `searchLabel` says what the search looks through, not only “Search”: people should know whether an address is found.
- The label of a filter is the fact, as in the head of the column: “Region”, not “Filter by region”.
- Labels of options are the words that stand in the table.

## States

- A filter with one choice shows its name. With more it shows how many there are, so that the line keeps its place.
- The button that clears is there only while something is set.
- With more than seven options, a field to find one stands above them. It finds words regardless of case and accents.
- `count` stays where it is and is announced when it changes.

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Goes to the next control. |
| Escape in the search | Empties it. |
| Enter in the search | Commits it at once. |
| Enter, Space, Down on a filter | Opens it. |
| Down, Up in a filter | Goes to the next or the previous option. |
| Enter in a filter | Chooses the option, or takes it back. |
| Letters in a filter | Finds an option. |
| Escape in a filter | Closes it and goes back to its button. |

## Accessibility

- The bar is a search region, so people can jump to it.
- A filter is named by its label alone; what is chosen is its value.
- `count` is a status: it is read when it changes, after what the person is doing.
- While an input method is building a word, nothing is committed and Enter belongs to the input method.
- Clearing takes its own button away. The focus goes to the first control of the bar.

## Do and do not

- Do put the bar right above what it narrows down.
- Do say in the empty state of the table that filters are set.
- Do keep the choice in the address of the page, so that it survives a reload and can be shared.
- Do not offer an option that never leaves anything. Show its `count` or leave it out.
- Do not use a filter for something that is always set, such as the period of a report.

A name that people see twice, and a search that does not say what it finds:

```tsx wrong
<FilterBar
  label="Filters"
  searchLabel="Search…"
  items={[{ id: "region", label: "Filter by region", options: [{ id: "fra", label: "Frankfurt" }] }]}
/>
```

```tsx
<FilterBar
  label="Filter machines"
  searchLabel="Search names and addresses"
  items={[{ id: "region", label: "Region", options: [{ id: "fra", label: "Frankfurt" }] }]}
/>
```

## For styles

<!-- generated: for-styles FilterBar -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="filter-bar"]` |  | always | The line of controls. It wraps when there is no room. |
| `search` | `[data-livery="filter-bar.search"]` | `root` | `searchLabel` | Holds the `SearchInput`. |
| `filter` | `[data-livery="filter-bar.filter"]` | `root` | `items`, one for each entry | Holds the button of a filter. |
| `content` | `[data-livery="filter-bar.content"]` | `filter` | `items`, one for each entry | The name of the filter with what is chosen, in one line. |
| `value` | `[data-livery="filter-bar.value"]` | `content` | something is chosen in the filter, one for each entry | What is chosen, after the name of the filter: one by its name, more as a number. |
| `mark` | `[data-livery="filter-bar.mark"]` | `content` | `items`, one for each entry | Shows that the button opens a list. |
| `popup` | `[data-livery="filter-bar.popup"]` | `document` | a person opens a filter | The surface with the options. Family `overlay`. |
| `find` | `[data-livery="filter-bar.find"]` | `popup` | a person opens a filter with more than seven options | Where one types to find an option. Acts by keyboard and pointer. |
| `option` | `[data-livery="filter-bar.option"]` | `popup` | a person opens a filter, one for each entry | One option. Family `option`. |
| `check` | `[data-livery="filter-bar.check"]` | `option` | a person opens a filter, one for each entry | Marks an option that is chosen. Its room is there in the others too. |
| `amount` | `[data-livery="filter-bar.amount"]` | `option` | the option has a `count`, one for each entry | How many things the option leaves. |
| `empty` | `[data-livery="filter-bar.empty"]` | `popup` | a person types something that no option contains | Says that no option matches what was typed. |
| `count` | `[data-livery="filter-bar.count"]` | `root` | `count` | Says how many things are left. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `filter` | `[data-open]` | a person opens it | Its list is open. | free |
| `option` | `[data-selected]` | `value` has its ID | It is chosen. | by `check` |
| `option` | `[data-highlighted]` | a person moves to it with the arrow keys or the pointer | Enter would choose it. | clear |
| `option` | `[data-disabled]` | the option is `disabled` | It cannot be chosen now. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `filter`, `count` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `filter`, `count` | `data-ending-style` |
| [reorder](../spec/motion.md#moments) | `filter` | `data-moving`, with `--livery-move-x` and `--livery-move-y` |
| [change](../spec/motion.md#moments) | `value` | `data-changing` |
| [count](../spec/motion.md#moments) | `amount` | `data-rolling`, `data-digit` and `data-face` in the part |
| [hover](../spec/motion.md#moments) | `filter` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `filter` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `filter` | `:focus-visible` |

Movement: The list that a filter opens has the moments of `Popover`.

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `FilterBar.any` | Any | 不限 | The first option of a filter with `single`: takes the choice away. |
| `FilterBar.find` | Find in {filter} | 在{filter}中查找 | Name of the field to find an option, and what stands in it. |
| `FilterBar.noMatch` | Nothing found for “{text}”. | 没有找到“{text}”。 | Stands there when no option was found. |
| `FilterBar.clear` | Clear | 清除 | The button that empties the search and all filters. |
| `FilterBar.count` | Results: {count} | 结果：{count} | How many things are left. |

<!-- /generated -->

- The buttons of the filters are `Button`s, the search is a `SearchInput`. Restyle those, or reach them from `filter` and `search`.
- `popup` belongs to the family of overlays and `option` to the family of options, so a style that has set those has set these.
- `find` sticks to the top of the list. It needs a background.
- `count` stands at the end of the line. When the line wraps it stays at the end of its own line.
