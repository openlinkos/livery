# Meter

How much of a limit is used.

## When to use

- For something that has a limit and can come close to it: a disk, a quota, a budget, a pool of connections.
- For a share of a hundred at one moment, such as the load of a processor.
- In a table, one in each row, to compare how full things are.

## When not to use

| Instead of a meter for | Use |
| --- | --- |
| Work that goes on until it is finished | `Progress` |
| A figure without a limit | `Stat` |
| Amounts that are compared with each other, not with a limit | `BarChart` |
| How it got there | `LineChart` with a limit, or `Sparkline` |

## Examples

Without `max` the value is a percentage.

```tsx
<Meter label="Processor of db-primary" value={42} />
```

With `max` both figures are written. Give them as they are, and let `measure` choose the unit.

```tsx
<Meter
  label="Disk of db-primary"
  value={58.2e9}
  max={64e9}
  measure="bytes"
  status="warning"
  description="Full in about 9 days"
/>
```

In a row that says what it is about, the label is only spoken.

```tsx
<Meter label="Memory of edge-1" labelPosition="hidden" value={3.1e9} max={8e9} measure="bytes" />
```

## Props

<!-- generated: props Meter -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | What is limited, as a noun: “Disk of db-primary”. No colon. |
| `value` | number or `null` | **required** | How much is used. It may be more than `max`, and is written as it is. `null` when it is not known. |
| `max` | number |  | What the value can reach. Left out, the value is a share of a hundred, and written as a percentage. |
| `measure` | `"number"` \| `"percent"` \| `"money"` \| `"bytes"` \| `"seconds"` | `"number"` | What is measured. It decides how the figures are written, so give them as they are and do not round or convert them.<br>`number`: A plain number, with the `unit` when it has one.<br>`percent`: A share of a hundred, from 0 to 100.<br>`money`: An amount of money, with the code of its currency as the `unit`: “EUR”.<br>`bytes`: An amount of data, in bytes. Written in kB, MB, GB and so on, a thousand of each to the next.<br>`seconds`: A length of time, in seconds. Written in milliseconds, seconds, minutes, hours or days. |
| `unit` | text |  | What a plain number counts, as short as it is usually written: “ms”, “requests”. For `money` the currency, as its code of three letters: “EUR”. The other measures have their own unit. |
| `status` | `"neutral"` \| `"info"` \| `"success"` \| `"warning"` \| `"danger"` |  | What the project makes of it. Left out, it is just a figure.<br>`neutral`: Nothing to judge: off, paused, unknown, not started.<br>`info`: Under way, or worth knowing. Nothing has to be done.<br>`success`: As it should be: up, passed, finished.<br>`warning`: It works, and somebody should look at it before it stops working.<br>`danger`: It is broken, failed or refused. |
| `labelPosition` | `"above"` \| `"hidden"` | `"above"` | Where the label is.<br>`above`: The label stands above the track, with the figure at the end of the line.<br>`hidden`: The label is only spoken, because something beside it says the same: the head of a column. The figure stands beside the track. |
| `description` | text |  | What else there is to know: “Starts again on March 1”. |
| `busy` | boolean | `false` | The figure is being loaded. An old one stays until the new one is there. |
| `stale` | boolean | `false` | The figure may be out of date. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

- `label` names what is limited, with the object in it where several are near each other: “Disk of db-primary”.
- Do not write the figure into the label. The component writes it.
- `description` says what follows from it: when it will be full, when it starts again.

## States

| State | What the project does |
| --- | --- |
| Loading for the first time | `value` is `null` and `busy` is set. The label and the track are already there. |
| Loading again | `busy`, and the old value stays. |
| Not known | `value` is `null`. It says so, and the track is empty. |
| More than the limit | The value as it is. The track is full and the text says how much: “70 GB of 64 GB”. |
| `stale` | The last answer is too old. |

## Keyboard

It cannot be reached with the keyboard. Nothing can be done with it.

## Accessibility

- It has the role `meter`, with the name, the figures and the text that is shown: “58.2 GB of 64 GB, Needs attention”.
- A screen reader leaves out what is inside a meter, so everything that is shown is also in its value or its description.
- A status has a mark and words, not only a colour.
- A change is not announced. What a person has to know at once belongs into a `Callout` or a `toast`.

## Do and do not

- Do let the project decide from when on it is a warning. A disk that is 90 % full can be fine.
- Do not give a status to every meter. One that is as it should be needs no colour.
- Do not use it for work that ends. A meter goes up and down.

```tsx wrong
<Meter label="Disk: 91 % used" percent={91} color="orange" />
```

```tsx
<Meter label="Disk" value={91} status="warning" />
```

## For styles

<!-- generated: for-styles Meter -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="meter"]` |  | always | The whole meter, named by the label. |
| `label` | `[data-livery="meter.label"]` | `root` | `labelPosition="above"` | Holds the label. |
| `value` | `[data-livery="meter.value"]` | `root` | there is a figure, or it is not being loaded | The figure, with what it can reach. |
| `mark` | `[data-livery="meter.mark"]` | `value` | `status` and `value` | Holds the icon of the status, before the figure. |
| `track` | `[data-livery="meter.track"]` | `root` | always | The whole length. |
| `description` | `[data-livery="meter.description"]` | `root` | `description` | Holds the description. |
| `fill` | `[data-livery="meter.fill"]` | `track` | some of it is used | How much is used. |

| On | Choice |
| --- | --- |
| `root` | `[data-measure="number"]` `[data-measure="percent"]` `[data-measure="money"]` `[data-measure="bytes"]` `[data-measure="seconds"]` |
| `root` | `[data-status="neutral"]` `[data-status="info"]` `[data-status="success"]` `[data-status="warning"]` `[data-status="danger"]` |
| `root` | `[data-label-position="above"]` `[data-label-position="hidden"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-busy]` | `busy` | The figure is being loaded. | visible |
| `root` | `[data-stale]` | `stale` | The figure may be out of date. | visible |
| `root` | `[data-empty]` | no `value` and no `busy` | The figure is not known. | free |

| On | Value | What it says |
| --- | --- | --- |
| `fill` | `--livery-share` | How much of the track is filled, from 0 to 1. Not set while that is not known. |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `fill` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `fill` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [resize](../spec/motion.md#moments) | `fill` | `data-moving`, with `--livery-scale-x` and `--livery-scale-y` as well |
| [change](../spec/motion.md#moments) | `root` | `data-changing` |
| [count](../spec/motion.md#moments) | `value` | `data-rolling`, `data-digit` and `data-face` in the part |
| [load](../spec/motion.md#moments) | `root` | `data-busy`, or the part that says so |
| [stale](../spec/motion.md#moments) | `root` | `data-stale` |
| [attention](../spec/motion.md#moments) | `root` | `data-status="danger"` or `data-status="warning"` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Meter.of` | {value} of {max} | {value} / {max} | The figure with what it can reach. |
| `Meter.neutral` | Not judged | 未评估 | The status neutral, in words. |
| `Meter.info` | Note | 提示 | The status info. |
| `Meter.success` | Good | 正常 | The status success. |
| `Meter.warning` | Needs attention | 需要关注 | The status warning. |
| `Meter.danger` | Problem | 异常 | The status danger. |
| `Meter.none` | not known | 未知 | Instead of the figure when it is not known. |
| `Meter.loading` | loading | 加载中 | Read instead of the figure while it is loaded for the first time. |
| `Meter.stale` | may be out of date | 可能已过时 | Read after a figure that may be out of date. |

<!-- /generated -->

- `fill` has its width from `--livery-share`. With another value it has `data-moving` and is scaled from its old length. Do not give it a `transition` for its width.
- `fill` is not there when nothing is used, so that it can have a least length.
- With the label hidden, the figure stands beside the track. Give it the same width in every row, so that the tracks of a column can be compared.
