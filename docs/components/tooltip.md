# Tooltip

Names or explains something in a few words when it is pointed at or focused.

## When to use

- To explain a short term where it is used: “p95”, “TTFB”, “drained”.
- To say more about a `Button` or a `Link` than its words do: what “Reindex” touches, how long it takes.

## When not to use

| Instead of a tooltip for | Use |
| --- | --- |
| Naming a button that shows only an icon | `IconButton`, which shows its label by itself |
| Something a person needs to go on, such as a rule for a field | `help` of `Field` |
| Why something cannot be pressed | A sentence beside it |
| Links, buttons or more than a sentence | `Popover` |
| Text that is cut off | Let it wrap, or show it in full where it is opened |
| The value of a point in a chart | The chart, which does that itself |

On a phone nobody can point. What stands only in a tooltip is not there for those who use one.

## Examples

Around words. They get a dotted line, and the keyboard reaches them.

```tsx
<Tooltip text="95 of 100 requests were faster than this.">p95</Tooltip>
```

Around a button or a link, which stays as it is.

```tsx
<Tooltip text="Reads all records again. The page stays in use meanwhile.">
  <Button icon="refresh">Reindex</Button>
</Tooltip>
```

## Props

<!-- generated: props Tooltip -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `children` | content | **required** | What it explains: a `Button` or a `Link`, or words. Words can then be focused, so that the keyboard reaches the explanation. |
| `text` | text | **required** | The explanation, at most one sentence. Nothing that a person needs to go on. |

`ref` gives the part `target`, an `HTMLElement`.

<!-- /generated -->

## Content

- One sentence with a full stop, or a few words without one. Up to about 80 characters.
- Say what the thing means, not what it is called. Do not repeat the words that are there.

## States

None. It is there while a person points at something or has the focus on it.

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to what is explained, and the tip is there. Words are a stop of their own. |
| Escape | Closes the tip and leaves the focus where it is. In a dialog, a second Escape closes the dialog. |

## Accessibility

- The explanation is read after what it explains, whether the tip is there or not.
- The pointer can move onto the tip without closing it, for people who enlarge the screen.
- An explanation that is the same as the name of the button is not read twice.

## Do and do not

- Do explain a term once, where it appears first. A column of cells needs it in the head only.
- Do not put a tooltip around an `IconButton`. It would show two.
- Do not repeat in it what already stands there.

```tsx wrong
<Tooltip text="Save">
  <Button intent="primary">Save</Button>
</Tooltip>
```

```tsx
<Tooltip text="Takes effect on all machines within a minute.">
  <Button intent="primary">Save</Button>
</Tooltip>
```

## For styles

<!-- generated: for-styles Tooltip -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="tooltip"]` |  | a person points at what it explains for a moment, or moves the focus to it | Shows the explanation. Family `tip`. |
| `target` | `[data-livery="tooltip.target"]` | `document` | `children` is words, and not a `Button` or a `Link` | Holds the words that are explained. A `Button` or a `Link` stands for itself. Acts by in a line. |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `root` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `root` | `data-ending-style` |

<!-- /generated -->

- The tip has the family `tip`, which gives it its look everywhere.
- `target` stands in a line of text. Do not give it room of its own.
