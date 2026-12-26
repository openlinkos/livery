# Skeleton

Keeps the place of what is still loading.

## When to use

- The first time that something is loaded and its shape is known.
- For each area of a page that loads by itself, in the place where its content will be.

## When not to use

| Instead of a skeleton for | Use |
| --- | --- |
| Content that is there and is loaded again | `busy` of the component. The old content stays. |
| A component that has `busy`, such as `Table` | Its `busy`. It has a skeleton of its own. |
| Something that a person started with a button | `busy` of the `Button` |
| Work of which the end is known | `Progress` |
| Data that did not come | `EmptyState` with the reason `failed` |

## Examples

In the place of a list.

```tsx
function Machines({ names }: { names: string[] | undefined }) {
  if (!names) return <Skeleton shape="rows" label="Machines" />;
  return (
    <ul>
      {names.map((name) => (
        <li key={name}>{name}</li>
      ))}
    </ul>
  );
}
```

Several areas that load by themselves. Each says what it is.

```tsx
<>
  <Skeleton shape="block" label="Load of the last day" />
  <Skeleton shape="rows" count={8} label="Events" />
</>
```

Cards beside each other, in the lines that a `Grid` gives them.

```tsx
<Skeleton shape="cards" count={6} label="Channels" />
```

A page of settings.

```tsx
<Skeleton shape="fields" count={4} label="Settings" />
```

## Props

<!-- generated: props Skeleton -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `shape` | `"text"` \| `"rows"` \| `"fields"` \| `"cards"` \| `"block"` | `"text"` | What will stand here. The closer it is, the less the page moves.<br>`text`: Lines of a text.<br>`rows`: Entries under each other: a list, a table, a timeline.<br>`fields`: Fields with their labels: a form, a page of settings.<br>`cards`: Cards beside each other, as in a `Grid`.<br>`block`: One area: a chart, a picture, a map. |
| `count` | number |  | How many lines, rows, fields, cards or areas. As many as are expected, and no more than fit into the window. Without this: 3 lines, 5 rows, 3 fields, 3 cards, 1 area. |
| `label` | text |  | What is loading: “Machines”. It is only read out. Give it when several things load at the same time. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

- `label` is the name of what is loading, as it stands above the content: “Machines”.
- It shows no words. If a person should know why it takes long, `Progress` or a sentence says it.

## States

It has none. The project shows it until the first answer is there, and never again after that.

| What happened | What the project shows |
| --- | --- |
| The answer comes within a third of a second | Only the content. The skeleton was not seen. |
| It takes longer | The skeleton, then the content in the same place |
| It fails | `EmptyState` with the reason `failed` |
| It is loaded again | The old content with `busy` |

## Keyboard

There is nothing in it that takes the focus.

## Accessibility

- It is read once: “Loading: Machines”. The bars are hidden from screen readers.
- It pulses slowly. With reduced motion it stands still.
- What had the focus before it came should keep it. Do not replace a whole page when only a part of it is loading.

## Do and do not

- Do take the shape that is closest to the content, so that the page does not move when it comes.
- Do not build a drawing of the page from many of them. One for each area is enough.
- Do not show it for old content that is loaded again.

```tsx wrong
<>
  <Skeleton count={1} />
  <Skeleton count={1} />
  <Skeleton count={1} />
</>
```

```tsx
<Skeleton count={3} label="Notes" />
```

## For styles

<!-- generated: for-styles Skeleton -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="skeleton"]` |  | always | Takes the place of the content. Appears after a short wait. |
| `entry` | `[data-livery="skeleton.entry"]` | `root` | always, one for each entry | One line, row, field, card or area. |
| `bar` | `[data-livery="skeleton.bar"]` | `entry` | always, one for each entry | One piece of it: 1 in a line, in a card and in an area, 2 in a field (the label and the control), 3 in a row. |

| On | Choice |
| --- | --- |
| `root` | `[data-shape="text"]` `[data-shape="rows"]` `[data-shape="fields"]` `[data-shape="cards"]` `[data-shape="block"]` |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `root` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `root` | `data-ending-style` |
| [load](../spec/motion.md#moments) | `bar` | `data-busy`, or the part that says so |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Skeleton.loading` | Loading | 正在加载 | Read out. |
| `Skeleton.loadingThis` | Loading: {label} | 正在加载：{label} | Read out when it is known what is loading. |

<!-- /generated -->

- The wait before it is seen is a part of the interface. A style that changes the movement keeps the wait.
- The entries should be as high as the real ones: a line, a row, a label with its control.
