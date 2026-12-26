# Amount

A figure with its unit in a line, a cell or a sentence: 47.3 GB, 214 ms, 99.94%.

## When to use

- A cell of a table, a fact, the line under a name: how large, how long, how many.
- A length of time or an amount of data in a sentence: “Down for 11 min”.

## When not to use

| Instead of an amount for | Use |
| --- | --- |
| A figure that is the point of its tile | `Stat` |
| How much of a limit is used | `Meter` |
| A moment: when, since when, until when | `Time` |
| A version, a port, an ID | `Code`, or plain text |

## Examples

In a column of figures. The table compares the numbers, and the cell writes them.

```tsx
<Table
  label="Backups"
  rows={[
    { id: "1", name: "tracking-2026-03-12", size: 41_200_000_000, took: 2280 },
    { id: "2", name: "tracking-2026-03-11", size: 41_100_000_000, took: 2214 },
  ]}
  columns={[
    { id: "name", label: "Backup", cell: ({ name }) => name },
    {
      id: "size",
      label: "Size",
      kind: "number",
      cell: ({ size }) => <Amount value={size} measure="bytes" />,
      sortValue: ({ size }) => size,
    },
    {
      id: "took",
      label: "Took",
      kind: "number",
      cell: ({ took }) => <Amount value={took} measure="seconds" />,
      sortValue: ({ took }) => took,
    },
  ]}
/>
```

As a fact, and in a sentence:

```tsx
<FactList
  items={[
    { id: "every", label: "Checked every", value: <Amount value={60} measure="seconds" /> },
    { id: "last", label: "Last answer", value: <>After <Amount value={214} unit="ms" /></> },
  ]}
/>
```

## Props

<!-- generated: props Amount -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `value` | number | **required** | The figure, as it was measured. It is not rounded or converted before. |
| `measure` | `"number"` \| `"percent"` \| `"money"` \| `"bytes"` \| `"seconds"` | `"number"` | What is measured. It decides how the figures are written, so give them as they are and do not round or convert them.<br>`number`: A plain number, with the `unit` when it has one.<br>`percent`: A share of a hundred, from 0 to 100.<br>`money`: An amount of money, with the code of its currency as the `unit`: “EUR”.<br>`bytes`: An amount of data, in bytes. Written in kB, MB, GB and so on, a thousand of each to the next.<br>`seconds`: A length of time, in seconds. Written in milliseconds, seconds, minutes, hours or days. |
| `unit` | text |  | What a plain number counts, as short as it is usually written: “ms”, “requests”. For `money` the currency, as its code of three letters: “EUR”. The other measures have their own unit. |

`ref` gives the root, an `HTMLSpanElement`.

<!-- /generated -->

## Content

- Give the figure as it was measured: bytes, seconds, percent from 0 to 100. The component picks the unit and the digits, and writes both as the language does.
- `unit` is for what has no measure of its own: “ms”, “requests”, “€”. For a count of things in a sentence, write the word in the sentence: “12 machines”.
- When all figures of a column have the same unit, the unit stands in the head of the column, and the cell has the number alone.

## States

It has none. Where there is no figure there is no `Amount`: give the cell or the fact `null`, or write why.

## Keyboard

It does not take the focus.

## Accessibility

A screen reader reads the figure and the unit as one text. It is not announced when it changes.

## Do and do not

- Do not round ([Figures](../spec/conventions.md#figures) has the rules), and do not write “€”, “%”, “GB” or “min” by hand. 1024 or 1000, a comma or a point, a space or none depend on the language and are easy to get wrong.
- Do not use it for the main figure of a page.
- Do not write a figure that is good or bad news with it and leave it at that. Say so with a `StatusBadge` beside it.

```tsx wrong
<Amount value={47.3} unit="GB" />
```

```tsx
<Amount value={47_300_000_000} measure="bytes" />
```

## For styles

<!-- generated: for-styles Amount -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="amount"]` |  | always | The figure with its unit. A line does not break between the two. |
| `unit` | `[data-livery="amount.unit"]` | `root` | there is a unit, one for each entry | Holds the unit. |

| On | Choice |
| --- | --- |
| `root` | `[data-measure="number"]` `[data-measure="percent"]` `[data-measure="money"]` `[data-measure="bytes"]` `[data-measure="seconds"]` |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [count](../spec/motion.md#moments) | `root` | `data-rolling`, `data-digit` and `data-face` in the part |

<!-- /generated -->

- It takes font, size and colour from the text around it. Only the unit steps back.
