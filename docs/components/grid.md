# Grid

Puts things of one kind into columns of equal width.

## When to use

- Objects as tiles: a `Card` for each service, each integration.
- Figures or charts that are looked at together.

## When not to use

| Instead of a grid for | Use |
| --- | --- |
| Many things that are compared by the same facts | `Table` |
| A main part and a side part | `Split` |
| Things of different width in a line | `Inline` |
| A form with two columns | `Section` with a `Grid` of two columns in it, only when all answers are short |
| Names and values of one object | `FactList` |

## Examples

```tsx
<Grid>
  <Card title="api-gateway" href="/services/api-gateway" description="Every 1 min" />
  <Card title="billing" href="/services/billing" description="Every 5 min" />
  <Card title="search" href="/services/search" description="Every 1 min" />
</Grid>
```

`columns` is the most that stand beside each other. In a narrow window there are fewer, without anything to write for it.

```tsx
<Grid columns="2" gap="normal">
  <Field label="First name">
    <TextInput name="first-name" autoComplete="given-name" />
  </Field>
  <Field label="Last name">
    <TextInput name="last-name" autoComplete="family-name" />
  </Field>
</Grid>
```

## Props

<!-- generated: props Grid -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `children` | content | **required** | Things of one kind, such as `Card`s or figures. They fill the first line before the second begins. |
| `columns` | `"2"` \| `"3"` \| `"4"` \| `"6"` | `"3"` | The most that stand beside each other, by how much room each one needs. There are fewer when there is no room.<br>`2`: Large things: charts, long cards.<br>`3`: Cards with a name and a few facts.<br>`4`: Small cards, figures with a line under them.<br>`6`: Figures alone. |
| `gap` | `"tight"` \| `"close"` \| `"normal"` \| `"wide"` | `"wide"` | How closely the things belong together. `wide` for things that stand for themselves.<br>`tight`: Parts of one thing: a name and the line under it.<br>`close`: Things used together: the buttons of a row, a set of tags.<br>`normal`: Entries of one group: the fields of a form, the paragraphs of a text.<br>`wide`: Groups beside each other: cards, panels, columns. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

Things of one kind and of about the same length. All in a line are as high as the highest of them.

## States

It has none. An empty grid takes no room: say in its place why there is nothing, with `EmptyState`.

## Keyboard

It does not take the focus. The things in it are reached one after the other, line by line.

## Accessibility

It is a plain `div`, not a grid in the sense of ARIA. The things are read in the order in which they are written.

## Do and do not

- Do choose `columns` by how much room one thing needs, not by how many there are.
- Do leave the last line unfilled. The things keep their width, so that they can be compared.
- Do not put a single thing into a grid.

```tsx wrong
<Grid columns="6">
  <Card title="db-primary-eu-central-1a" href="/machines/1" description="PostgreSQL 18, primary" />
</Grid>
```

```tsx
<Grid columns="3">
  <Card title="db-primary-eu-central-1a" href="/machines/1" description="PostgreSQL 18, primary" />
  <Card title="db-replica-eu-central-1b" href="/machines/2" description="PostgreSQL 18, replica" />
</Grid>
```

## For styles

<!-- generated: for-styles Grid -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="grid"]` |  | always | Holds the things. It has no look of its own. |

| On | Choice |
| --- | --- |
| `root` | `[data-columns="2"]` `[data-columns="3"]` `[data-columns="4"]` `[data-columns="6"]` |
| `root` | `[data-gap="tight"]` `[data-gap="close"]` `[data-gap="normal"]` `[data-gap="wide"]` |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [reorder](../spec/motion.md#moments) | what is in it | `data-moving`, with `--livery-move-x` and `--livery-move-y` |

Movement: As in `Stack`.

<!-- /generated -->

- The number of columns is part of the behaviour: a style does not set `grid-template-columns`.
- Edges that run into each other, as between panels without a gap, belong to what stands in the grid.
