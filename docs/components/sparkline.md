# Sparkline

The course of a figure, small, in a tile or a row.

## When to use

- Beside a figure, to show whether it is rising, falling or jumping.
- In a table, to compare the course of many things at a glance.

## When not to use

| Instead of a sparkline for | Use |
| --- | --- |
| A course in which a person looks up values or moments | `LineChart` |
| One figure with what to compare it with | `Stat`, which takes the course as `trend` |
| Whether something was up or down | `StatusStrip` |
| How much of a limit is used | `Meter` |

## Examples

It has no scale. What it shows is said in words, which are made from the values.

```tsx
<Sparkline label="Load of api-gateway" values={[12, 14, 13, 18, 22, 19, 24]} measure="percent" />
```

`null` leaves a gap. A line across it would say that something was measured.

```tsx
<Sparkline label="Response time" values={[380, 402, null, null, 640, 410]} unit="ms" />
```

## Props

<!-- generated: props Sparkline -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | What it shows, as a noun, with the object in a row: “Load of api-gateway”. It is spoken, not shown. |
| `values` | `readonly (number \| null)[]` | **required** | The values at equal distances, the oldest first. `null` where nothing was measured, which leaves a gap. |
| `measure` | `"number"` \| `"percent"` \| `"money"` \| `"bytes"` \| `"seconds"` | `"number"` | What is measured. It decides how the figures are written, so give them as they are and do not round or convert them.<br>`number`: A plain number, with the `unit` when it has one.<br>`percent`: A share of a hundred, from 0 to 100.<br>`money`: An amount of money, with the code of its currency as the `unit`: “EUR”.<br>`bytes`: An amount of data, in bytes. Written in kB, MB, GB and so on, a thousand of each to the next.<br>`seconds`: A length of time, in seconds. Written in milliseconds, seconds, minutes, hours or days. |
| `unit` | text |  | What a plain number counts, as short as it is usually written: “ms”, “requests”. For `money` the currency, as its code of three letters: “EUR”. The other measures have their own unit. |
| `status` | `"neutral"` \| `"info"` \| `"success"` \| `"warning"` \| `"danger"` |  | Only when the course itself is good or bad news. Say it in words beside it as well.<br>`neutral`: Nothing to judge: off, paused, unknown, not started.<br>`info`: Under way, or worth knowing. Nothing has to be done.<br>`success`: As it should be: up, passed, finished.<br>`warning`: It works, and somebody should look at it before it stops working.<br>`danger`: It is broken, failed or refused. |

`ref` gives the root, an `SVGSVGElement`.

<!-- /generated -->

## Content

- `label` is a noun and names the object when there are several beside each other: “Load of api-gateway”.
- The values are at equal distances. When they are not, use `LineChart`.
- The scale runs from the lowest to the highest value, so two sparklines beside each other show two courses, and not which one is higher. Say the figure beside it.

## States

| State | What the project does |
| --- | --- |
| Nothing measured | It gives `values` without a number: `[]` or `[null]`. The place is kept, and it says “no data”. |
| One more value | It gives the new list, whether the first value is dropped or not. The line moves on, and its last point is pointed out. |
| Being loaded | It gives the old values, or none. |

## Keyboard

It cannot be focused. Everything it says is in its name.

## Accessibility

- It is an image. Its name is the label, the first and the last value, the lowest and the highest.
- `status` changes the colour only. Say the condition in words beside it.
- Time runs from left to right in every language.

## Do and do not

- Do give all sparklines of a column the same number of values, for the same time.
- Do not give a status to a course because it rises. Rising is not good or bad by itself.
- Do not fill in what is missing.

```tsx wrong
<Sparkline label="Response time" values={[380, 402, 0, 0, 640]} color="red" />
```

```tsx
<Sparkline label="Response time" values={[380, 402, null, null, 640]} unit="ms" status="danger" />
```

## For styles

<!-- generated: for-styles Sparkline -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="sparkline"]` |  | always | The drawing. An image named by the label and what it shows. |
| `area` | `[data-livery="sparkline.area"]` | `root` | at least one value is a number | What lies between the line and the lowest edge. Take it away or fill it. |
| `line` | `[data-livery="sparkline.line"]` | `root` | at least one value is a number | The course. |
| `dot` | `[data-livery="sparkline.dot"]` | `root` | at least one value is a number | The last value, and a value that stands alone between two gaps. |

| On | Choice |
| --- | --- |
| `root` | `[data-measure="number"]` `[data-measure="percent"]` `[data-measure="money"]` `[data-measure="bytes"]` `[data-measure="seconds"]`. They may look alike: No figure stands in the drawing. What is read has them. |
| `root` | `[data-status="neutral"]` `[data-status="info"]` `[data-status="success"]` `[data-status="warning"]` `[data-status="danger"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-empty]` | no value is a number | Nothing was measured. | free |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `line`, `area`, `dot` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `line`, `area`, `dot` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `dot` | `data-ending-style` |
| [arrive](../spec/motion.md#moments) | `dot` | `data-arriving` beside `data-entering` |
| [reorder](../spec/motion.md#moments) | `dot` | `data-moving`, with `--livery-move-x` and `--livery-move-y` |
| [resize](../spec/motion.md#moments) | `line`, `area` | `data-moving`, with `--livery-scale-x` and `--livery-scale-y` as well |
| [change](../spec/motion.md#moments) | `line`, `area` | `data-changing` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Sparkline.summary` | {label}: from {first} to {last}, lowest {low}, highest {high} | {label}：从 {first} 到 {last}，最低 {low}，最高 {high} | What it shows, read after the label. |
| `Sparkline.nothing` | {label}: no data | {label}：没有数据 | Read when nothing was measured. |

<!-- /generated -->

- The drawing is stretched to the size of the root, so it can have any. `vector-effect: non-scaling-stroke` keeps the strokes as wide as they are given.
- `sparkline.dot` is a stroke without length. Its size is `stroke-width`, and its shape is `stroke-linecap`.
- Hide `sparkline.area` for a line alone.
