# Stack

Puts things under each other.

## When to use

- Things of different kinds that stand under each other in one part of a `Split`, a `Drawer` or a tile.
- Two or three short texts that belong together, with the gap `tight`.

## When not to use

| Instead of a stack for | Use |
| --- | --- |
| Everything on a page | `Page`, which keeps the distance between its children |
| The fields of a form, or anything else with a name | `Section`, `Card`, `Dialog`: they arrange what is in them |
| Things beside each other | `Inline`, or `Grid` for things of one kind |
| Entries of one kind, one in each line | `NavList`, `Table`, `FactList`, `Timeline` |

## Examples

The word says how closely the things belong together. A name and its explanation are parts of one thing.

```tsx
<Stack gap="tight">
  <Link href="/machines/db-primary">db-primary</Link>
  <span>PostgreSQL, eu-central-1</span>
</Stack>
```

Groups that stand for themselves, in the side part of a `Split`. What is left out by a condition leaves no gap.

```tsx
function Facts({ alerts }: { alerts: number }) {
  return (
    <Stack gap="wide">
      <Section title="Address">10.0.4.12, port 22</Section>
      {alerts > 0 && <Section title="Alerts">{`Open alerts: ${alerts}`}</Section>}
    </Stack>
  );
}
```

With another `align` than `stretch`, each thing is only as wide as it needs.

```tsx
<Stack align="start">
  <span>No machine has been added yet.</span>
  <Button icon="add" href="/machines/new">Add a machine</Button>
</Stack>
```

## Props

<!-- generated: props Stack -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `children` | content | **required** | The things, from top to bottom. What is left out by a condition leaves no gap behind. |
| `gap` | `"none"` \| `"tight"` \| `"close"` \| `"normal"` \| `"wide"` \| `"section"` | `"normal"` | How closely the things belong together. Choose the word by that, not by how much room looks right.<br>`none`: They touch, because they draw their own edges.<br>`tight`: Parts of one thing: a name and the line under it.<br>`close`: Things used together: the buttons of a row, a set of tags.<br>`normal`: Entries of one group: the fields of a form, the paragraphs of a text.<br>`wide`: Groups beside each other: cards, panels, columns.<br>`section`: Sections of a page. |
| `align` | `"start"` \| `"center"` \| `"end"` \| `"stretch"` | `"stretch"` | Where things of different width meet. Anything but `stretch` also lets each be only as wide as it needs.<br>`start`: At the start: the top of a row, the left of a stack in English.<br>`center`: In the middle.<br>`end`: At the end.<br>`stretch`: All are as large as the largest. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

Anything. The order is the order in which it is read, seen and gone through with Tab.

## States

It has none. An empty stack takes no room. When something in it comes or goes, what stands after it goes to its new place. Give things that come from a list the same `key` as long as they are the same.

## Keyboard

It does not take the focus.

## Accessibility

It is a plain `div` and says nothing to assistive technology. What a group means comes from what is in it: give it a `Section` if it has a name.

## Do and do not

- Do choose the gap by how the things belong together. If the result looks wrong, the word is wrong, or the style is.
- Do not put a stack around what is already in a `Page`, a `Section` or a `Card`.
- Do not add an empty element for more distance.

```tsx wrong
<Stack gap="none">
  <SearchInput label="Search machines" />
  <br />
  <EmptyState reason="nothing-yet" title="There is no machine yet" />
</Stack>
```

```tsx
<Stack>
  <SearchInput label="Search machines" />
  <EmptyState reason="nothing-yet" title="There is no machine yet" />
</Stack>
```

## For styles

<!-- generated: for-styles Stack -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="stack"]` |  | always | Holds the things. It has no look of its own. |

| On | Choice |
| --- | --- |
| `root` | `[data-gap="none"]` `[data-gap="tight"]` `[data-gap="close"]` `[data-gap="normal"]` `[data-gap="wide"]` `[data-gap="section"]` |
| `root` | `[data-align="start"]` `[data-align="center"]` `[data-align="end"]` `[data-align="stretch"]` |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [reorder](../spec/motion.md#moments) | what is in it | `data-moving`, with `--livery-move-x` and `--livery-move-y` |

Movement: What a project puts into it moves when a neighbour comes or goes.

<!-- /generated -->

- The gaps are the roles `space.*` of the same name. A style changes the roles and not the stack.
- What stands in it has `data-moving` while it goes to another place, also an element of the project. Do not give it a `transition` for its place as well.
