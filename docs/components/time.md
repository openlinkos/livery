# Time

A moment, exact or as seen from now, in the reader's time zone.

## When to use

- For every moment and every day that is shown: when something happened, when it is due, since when it is so.
- Also inside a sentence.

## When not to use

| Instead of a time for | Use |
| --- | --- |
| How long something took | `Amount` with `measure="seconds"` |
| A moment that a person enters | `DateTimeInput` |
| An entry of a log | `LogViewer`, which writes its own times |
| Whether a page is up to date | `LiveIndicator` |

## Examples

Without `format` it is written as seen from now, and changes by itself. The exact moment is in a tooltip.

```tsx
<Time at="2026-03-01T08:00:00Z" />
```

Where people compare moments or write them down, it is exact.

```tsx
<Time at="2026-03-01T08:00:00Z" format="exact" />
```

A day is not a moment. It stays the same day in every time zone.

```tsx
<Time at="2026-03-01" format="day" />
```

## Props

<!-- generated: props Time -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `at` | string | **required** | The moment with its time zone, as computers write it: “2026-03-01T08:00:00Z”. Or a day: “2026-03-01”, which is the same day everywhere. |
| `format` | `"relative"` \| `"exact"` \| `"day"` \| `"time"` | `"relative"` | How the moment is written.<br>`relative`: As seen from now: “3 minutes ago”, “in 2 hours”, “yesterday”. It changes by itself. A week away and more it is the day. The exact moment is in a tooltip.<br>`exact`: Day and time: “Mar 1, 2026, 9:00 AM”.<br>`day`: The day alone: “Mar 1, 2026”.<br>`time`: The time of day alone, where something beside it says the day: “9:00 AM”. |

`ref` gives the root, an `HTMLTimeElement`.

<!-- /generated -->

## Content

- Which form is right depends on the question. “Is this new?” is answered by `relative`, “When exactly was it?” by `exact`.
- In a list of what happened, use the same form in all rows.
- For something that never happened there is no `Time`. Write “Never”.
- The words around it are the project's: “Updated”, “Expires”. Leave room for both “in 3 days” and “Mar 1”.

## States

| State | What the project does |
| --- | --- |
| Not known yet | It shows a skeleton or a word in the place of the component. |
| A text that is no moment | Nothing. The text is shown as it is, so that the mistake can be seen. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to a time with a tooltip, and shows the tooltip. |
| Escape | Hides the tooltip. |

## Accessibility

- It is an element `time` with the moment as computers write it.
- A screen reader says what is shown, and the exact moment as its description.
- With `relative` it takes the focus, so that the exact moment is there for people without a pointer. A finger gets it with a tap.
- It changes without being announced.

## Do and do not

- Do give the moment with its time zone, best in UTC. Without one it is read as the time of the reader, which is wrong for everybody else.
- Do not put a `relative` time into a button or a link. It takes the focus, and things that do so cannot stand in each other. Use another `format` there.
- Do not write dates by hand. The component knows the language, the time zone and the daylight saving time of the reader.

```tsx wrong
<Time date={new Date()} relative className="muted" />
```

```tsx
<Time at="2026-03-01T08:00:00Z" />
```

## For styles

<!-- generated: for-styles Time -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="time"]` |  | always | The moment, as an element `time`. It takes the focus when there is a tooltip to it. Acts by in a line. |

| On | Choice |
| --- | --- |
| `root` | `[data-format="relative"]` `[data-format="exact"]` `[data-format="day"]` `[data-format="time"]` |

Movement: A clock that runs would draw the eye to it all the time.

<!-- /generated -->

- It has the font and the colour of the text around it, with digits of equal width, so that it does not move when it changes.
