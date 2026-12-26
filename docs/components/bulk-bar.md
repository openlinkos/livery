# BulkBar

Says how many rows are chosen and what can be done with them.

## When to use

- Under a `Table` with `selectable`, when people do the same thing with many rows.

## When not to use

| Instead of a bulk bar for | Use |
| --- | --- |
| What can be done with one row | `rowActions` of the `Table` |
| What can be done without choosing rows, such as adding one | A `Button` in the head of the page |
| Saving a form with changes | `SaveBar` |

## Examples

The bar stands after the table and is always there. While nothing is chosen there is nothing to see.

```tsx
import { BulkBar, Table } from "@openlinkos/livery";
import { useState } from "react";

interface Machine {
  id: string;
  name: string;
}

interface MachinesProps {
  machines: readonly Machine[];
  total: number;
  allIds: readonly string[];
  restart: (ids: readonly string[]) => void;
  remove: (ids: readonly string[]) => void;
}

export function Machines({ machines, total, allIds, restart, remove }: MachinesProps) {
  const [selected, setSelected] = useState<readonly string[]>([]);
  return (
    <>
      <Table
        label="Machines"
        rows={machines}
        columns={[{ id: "name", label: "Name", cell: ({ name }) => name }]}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
      />
      <BulkBar
        count={selected.length}
        total={total}
        onSelectAll={() => setSelected(allIds)}
        onClear={() => setSelected([])}
        items={[
          { id: "restart", label: "Restart", icon: "refresh", onPress: () => restart(selected) },
          { id: "delete", label: "Delete", intent: "danger", onPress: () => remove(selected) },
        ]}
      />
    </>
  );
}
```

An action that takes a while. It keeps the focus, and the others wait.

```tsx
<BulkBar
  count={12}
  items={[
    { id: "restart", label: "Restart", busy: true },
    { id: "delete", label: "Delete", intent: "danger", disabled: true },
  ]}
/>
```

## Props

<!-- generated: props BulkBar -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `count` | number | **required** | How many are chosen, on all pages. With 0 there is nothing to see. Keep the bar in the page all the same, so that it can announce the first choice. |
| `total` | number |  | How many could be chosen: everything that the filters leave, on all pages. |
| `items` | list of entries, see below | **required** | What can be done with the chosen ones. What destroys comes last. |
| `onSelectAll` | `() => void` |  | Called when a person wants everything that the filters leave, not only what is in view. Offered while `count` is less than `total`. |
| `onClear` | `() => void` |  | Called when a person gives the choice up. Set `count` to 0. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Tells the actions apart. |
| `label` | text | **required** | The verb: “Restart”. The bar says already how many. |
| `icon` | [icon name](../spec/conventions.md#icons) |  | An icon before the words. |
| `intent` | `"neutral"` \| `"primary"` \| `"danger"` | `"neutral"` | What pressing it means.<br>`neutral`: An ordinary action.<br>`primary`: The main action of the page or dialog. At most one is in view.<br>`danger`: It deletes, stops or revokes something, and that cannot simply be undone. |
| `disabled` | boolean | `false` | It cannot be done with what is chosen. |
| `busy` | boolean | `false` | It is under way. |
| `onPress` | `() => void` |  | Called when it is pressed. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

- Labels are verbs. The bar says how many already, so not “Restart 12 machines”.
- An action that destroys comes last, has the intent `danger`, and asks before it does anything.
- Two to four actions. With more, the bar covers what it is about.

## States

- With `count` 0 only an empty status is left in the page. It takes no room.
- When fewer than `total` are chosen and there is `onSelectAll`, the bar offers all. People who tick the box in the head of a table have chosen one page, and the bar says so.
- `disabled` is for an action that cannot be done with what is chosen. Say why near the table when it is not plain.

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Goes from the table into the bar, and out of it. |
| Right, Left | Goes to the next or the previous button. |
| Home, End | Goes to the first or the last button. |
| Enter, Space | Presses the button. |

## Accessibility

- The number is a status. It is announced when it changes, from the first choice to “None selected”.
- The buttons are a toolbar and one stop on the way of Tab.
- When the bar goes away while it has the focus, the focus goes back to where it came from, or near it when that row is gone.

## Do and do not

- Do put the bar right after its table.
- Do keep it in the page while nothing is chosen, with `count={0}`.
- Do empty the choice when the filters change: nobody should act on rows they cannot see and did not mean.
- Do keep the choice when an action fails, so that it can be tried again.
- Do not mix in actions that have nothing to do with what is chosen.

A bar that comes and goes cannot announce the first choice:

```tsx wrong
function Bar({ count }: { count: number }) {
  return count > 0 && <BulkBar count={count} items={[{ id: "stop", label: "Stop" }]} />;
}
```

```tsx
function Bar({ count }: { count: number }) {
  return <BulkBar count={count} items={[{ id: "stop", label: "Stop" }]} />;
}
```

## For styles

<!-- generated: for-styles BulkBar -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="bulk-bar"]` |  | always | The bar. It stays in view at the end of what it belongs to. Not seen when nothing is chosen. |
| `count` | `[data-livery="bulk-bar.count"]` | `root` | always | Says how many are chosen. In the page even when it is empty. |
| `tools` | `[data-livery="bulk-bar.tools"]` | `root` | `count` is not 0 | Holds everything that can be pressed. |
| `actions` | `[data-livery="bulk-bar.actions"]` | `tools` | `items` | Holds the actions, apart from what changes the choice. |
| `action` | `[data-livery="bulk-bar.action"]` | `actions` | `items`, one for each entry | Holds the button of one action. |

| On | Choice |
| --- | --- |
| `action` | `[data-intent="neutral"]` `[data-intent="primary"]` `[data-intent="danger"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-empty]` | `count={0}` | Nothing is chosen. | free |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `tools` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `tools` | `data-ending-style` |
| [count](../spec/motion.md#moments) | `count` | `data-rolling`, `data-digit` and `data-face` in the part |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `BulkBar.label` | With the selected rows | 对所选行的操作 | Name of the group of buttons. |
| `BulkBar.count` | {count} selected | 已选 {count} 项 | How many are chosen. |
| `BulkBar.all` | All {count} selected | 已选全部 {count} 项 | All that there are, on all pages, are chosen. |
| `BulkBar.none` | None selected | 未选择 | Said when the choice is given up. |
| `BulkBar.selectAll` | Select all {total} | 选择全部 {total} 项 | The button that chooses what is on other pages as well. |
| `BulkBar.clear` | Clear | 取消选择 | The button that gives the choice up. |

<!-- /generated -->

- The bar sticks to the lower edge of the box that scrolls. A style may put it elsewhere, but not over the last row: leave the room.
- With `data-empty` it must take no room and show nothing. Do not hide it with `display: none`: a status that is not drawn is not announced.
- The buttons are `Button`s. `action` says with `data-intent` which one destroys.
