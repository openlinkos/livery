# Inline

Puts things beside each other and wraps when there is no room.

## When to use

- A few things of different width in a line: buttons, tags, a name with a word beside it.
- Two controls that answer one question together, such as host and port.

## When not to use

| Instead of an inline for | Use |
| --- | --- |
| Buttons of a page, a section or a card | The prop `actions` there |
| Things of one kind in columns | `Grid` |
| A main part and a side part | `Split` |
| Search and filters above a table | `FilterBar` |
| Words of one sentence | The sentence. It wraps by itself |

## Examples

Buttons that are used together. The distance `close` is the default.

```tsx
<Inline>
  <Button intent="primary" onPress={createMachine}>Create machine</Button>
  <Button href="/machines">Cancel</Button>
</Inline>
```

Two things that say something about the same stand at both ends.

```tsx
<Inline distribute="between" gap="wide">
  <span>12 of 40 machines</span>
  <Link href="/machines">Show all machines</Link>
</Inline>
```

Texts of different size meet on the line that they stand on.

```tsx
<Inline align="baseline" gap="tight">
  <strong>414</strong>
  <span>ms on average</span>
</Inline>
```

## Props

<!-- generated: props Inline -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `children` | content | **required** | The things, in the direction of the text. What is left out by a condition leaves no gap behind. |
| `gap` | `"none"` \| `"tight"` \| `"close"` \| `"normal"` \| `"wide"` | `"close"` | How closely the things belong together. It is also the distance between the lines when they wrap.<br>`none`: They touch, because they draw their own edges.<br>`tight`: Parts of one thing: a name and the line under it.<br>`close`: Things used together: the buttons of a row, a set of tags.<br>`normal`: Entries of one group: the fields of a form, the paragraphs of a text.<br>`wide`: Groups beside each other: cards, panels, columns. |
| `align` | `"start"` \| `"center"` \| `"end"` \| `"baseline"` | `"center"` | Where things of different height meet. `baseline` for texts of different size, `start` when one of them can have several lines.<br>`start`: At the start: the top of a row, the left of a stack in English.<br>`center`: In the middle.<br>`end`: At the end.<br>`baseline`: On the line that their text stands on. |
| `distribute` | `"start"` \| `"end"` \| `"between"` | `"start"` | Where the room goes that is left over.<br>`start`: After them: they stand at the start.<br>`end`: Before them: they stand at the end, as the buttons of a dialog do.<br>`between`: Between them: the first stands at the start, the last at the end. For two things that say different things about the same. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

Short things. Something longer than the line gets a line of its own and wraps there.

## States

It has none. An empty one takes no room.

## Keyboard

It does not take the focus. The things in it are reached one after the other.

## Accessibility

- It is a plain `div` and says nothing to assistive technology.
- The order is the same for the eye, for Tab and for a screen reader, whatever `distribute` says.

## Do and do not

- Do let it wrap. There is nothing to write for narrow windows.
- Do not use `distribute="between"` with more than two things. The distances then say nothing.
- Do not push one of the things away with an empty element.

```tsx wrong
<Inline gap="none">
  <Button>Pause</Button>&nbsp;
  <Button>Edit</Button>
</Inline>
```

```tsx
<Inline>
  <Button>Pause</Button>
  <Button>Edit</Button>
</Inline>
```

## For styles

<!-- generated: for-styles Inline -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="inline"]` |  | always | Holds the things. It has no look of its own. |

| On | Choice |
| --- | --- |
| `root` | `[data-gap="none"]` `[data-gap="tight"]` `[data-gap="close"]` `[data-gap="normal"]` `[data-gap="wide"]` |
| `root` | `[data-align="start"]` `[data-align="center"]` `[data-align="end"]` `[data-align="baseline"]` |
| `root` | `[data-distribute="start"]` `[data-distribute="end"]` `[data-distribute="between"]` |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [reorder](../spec/motion.md#moments) | what is in it | `data-moving`, with `--livery-move-x` and `--livery-move-y` |

Movement: As in `Stack`.

<!-- /generated -->

- The gaps are the roles `space.*` of the same name, between the things and between the lines.
