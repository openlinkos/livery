# Stat

One figure with its unit and what to compare it with.

## When to use

- At the top of a page about one object, for the two to four figures that a person opens it for.
- On an overview, for a figure that leads to a page with the details.

## When not to use

| Instead of a stat for | Use |
| --- | --- |
| How much of a limit is used | `Meter` |
| How a figure developed, with values to look up | `LineChart` |
| A fact that is not a figure: a region, a version, an owner | `FactList` |
| A condition | `StatusBadge` |
| Many figures of many things | `Table` |

## Examples

The label says what it is, the reference what it covers.

```tsx
<Stat label="Average response" value={414} unit="ms" reference="Last 24 hours" />
```

With `previous` it says by how much the figure changed. The reference then goes on with the sentence: “8.9% more than the day before”.

```tsx
<Stat
  label="Average response"
  value={414}
  unit="ms"
  previous={380}
  reference="than the day before"
  trend={[380, 402, 395, 640, 430, 414]}
/>
```

`measure` writes percentages, amounts of data and lengths of time. Give the figure as it is, in percent, in bytes or in seconds.

```tsx
<Stat label="Traffic" value={1536000000} measure="bytes" reference="of 2 TB in March" />
```

## Props

<!-- generated: props Stat -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | What the figure is, as a noun: “Average response”. No colon. |
| `value` | number or `null` | **required** | The figure. `null` when it is not known. |
| `reference` | text | **required** | What makes the figure mean something: the time it covers, the limit, or what it was before. “Last 24 hours”, “of 500 GB”, “than last week”. |
| `measure` | `"number"` \| `"percent"` \| `"money"` \| `"bytes"` \| `"seconds"` | `"number"` | What is measured. It decides how the figures are written, so give them as they are and do not round or convert them.<br>`number`: A plain number, with the `unit` when it has one.<br>`percent`: A share of a hundred, from 0 to 100.<br>`money`: An amount of money, with the code of its currency as the `unit`: “EUR”.<br>`bytes`: An amount of data, in bytes. Written in kB, MB, GB and so on, a thousand of each to the next.<br>`seconds`: A length of time, in seconds. Written in milliseconds, seconds, minutes, hours or days. |
| `unit` | text |  | What a plain number counts, as short as it is usually written: “ms”, “requests”. For `money` the currency, as its code of three letters: “EUR”. The other measures have their own unit. |
| `previous` | number |  | The same figure before, when there is one to compare with. The component says by how much it changed. `reference` then says when that was. |
| `status` | `"neutral"` \| `"info"` \| `"success"` \| `"warning"` \| `"danger"` |  | Only when the figure itself is good or bad news. Leave it out for a figure that is just a figure: a rise is not good or bad by itself.<br>`neutral`: Nothing to judge: off, paused, unknown, not started.<br>`info`: Under way, or worth knowing. Nothing has to be done.<br>`success`: As it should be: up, passed, finished.<br>`warning`: It works, and somebody should look at it before it stops working.<br>`danger`: It is broken, failed or refused. |
| `trend` | `readonly (number \| null)[]` |  | How the figure got there: its values at equal distances, the oldest first. `null` where nothing was measured. |
| `href` | string |  | Where the details are. The label leads there. |
| `busy` | boolean | `false` | The figure is being loaded. An old one stays until the new one is there. |
| `stale` | boolean | `false` | The figure may be out of date. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

- A figure without a reference says nothing, so `reference` is required. It names the time (“Last 24 hours”), the limit (“of 500 GB”), or what it was before (“than last week”).
- `label` is a noun without the time and without the unit: “Average response”, not “Average response time in ms (24 h)”.
- Do not round, and say with `measure` what the figure is: `percent`, `money`, `bytes`, `seconds`. The component knows then which digits matter, and never writes 99.996 % as 100 %. See [Figures](../spec/conventions.md#figures).

## States

| State | What the project does |
| --- | --- |
| Loading for the first time | `value={null}` with `busy`. The label and the reference are already there. |
| Loading again | `busy`, and the old value stays. |
| `stale` | The last answer is too old, or the last request failed. Say since when in `reference`: “At 09:12”. |
| Another figure | Give the new `value` to the same `Stat`. Its digits go from the old one to the new one. With another `key` it is another tile, and nothing moves. |
| Not known | `value={null}`. Say why in `reference`: “No check has run”. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the label when it has an address. |
| Enter | Opens the address. |

## Accessibility

- It is a group with the label as its name, so a screen reader reads the figure with what it means.
- The arrow of a change is read as “more” or “less”, the icon of a status with its meaning.
- A figure that changes by itself is not announced. When a person has to know at once, use `toast` or a `Callout`.

## Do and do not

- Do give a status only when the figure itself is good or bad news. A rise in traffic is neither.
- Do show two to four beside each other, each with a figure of its own. One big number for decoration is not needed.
- Do not put the unit into the label or the value.

```tsx wrong
<Stat label="Average response (ms, 24 h)" value="414 ms" status="success" />
```

```tsx
<Stat label="Average response" value={414} unit="ms" reference="Last 24 hours" />
```

## For styles

<!-- generated: for-styles Stat -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="stat"]` |  | always | The whole tile. A group named by the label. |
| `label` | `[data-livery="stat.label"]` | `root` | always | Holds the label. |
| `figure` | `[data-livery="stat.figure"]` | `root` | always | Holds the figure with its unit, or a dash when it is not known. While a first one is loaded, a skeleton as high as the figure will be. |
| `mark` | `[data-livery="stat.mark"]` | `figure` | `status` and `value` | Holds the icon of the status, before the figure. |
| `unit` | `[data-livery="stat.unit"]` | `figure` | the measure has a unit, or `unit` is given | Holds the unit, before or after the number as the language has it. |
| `change` | `[data-livery="stat.change"]` | `root` | `previous` and `value` | Says by how much the figure changed: an arrow and an amount. |
| `reference` | `[data-livery="stat.reference"]` | `root` | always | Holds the reference. |
| `trend` | `[data-livery="stat.trend"]` | `root` | `trend` | Holds the sparkline. |

| On | Choice |
| --- | --- |
| `root` | `[data-measure="number"]` `[data-measure="percent"]` `[data-measure="money"]` `[data-measure="bytes"]` `[data-measure="seconds"]` |
| `root` | `[data-status="neutral"]` `[data-status="info"]` `[data-status="success"]` `[data-status="warning"]` `[data-status="danger"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-busy]` | `busy` | The figure is being loaded. | visible |
| `root` | `[data-stale]` | `stale` | The figure may be out of date. | visible |
| `root` | `[data-empty]` | no `value` and no `busy` | The figure is not known. | free |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `change`, `trend`, `reference` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `root` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `change`, `trend`, `reference` | `data-ending-style` |
| [change](../spec/motion.md#moments) | `root` | `data-changing` |
| [count](../spec/motion.md#moments) | `figure` | `data-rolling`, `data-digit` and `data-face` in the part |
| [load](../spec/motion.md#moments) | `root` | `data-busy`, or the part that says so |
| [stale](../spec/motion.md#moments) | `root` | `data-stale` |
| [attention](../spec/motion.md#moments) | `root` | `data-status="danger"` or `data-status="warning"` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Stat.none` | not known | 未知 | Read instead of the dash when the figure is not known. |
| `Stat.up` | {change} more | 上升 {change} | Read for a figure that rose. |
| `Stat.down` | {change} less | 下降 {change} | Read for a figure that fell. |
| `Stat.same` | No change | 没有变化 | For a figure that did not change. |
| `Stat.points` | {change} points | {change} 个百分点 | The change of a percentage, which is not a percentage of it. |
| `Stat.stale` | may be out of date | 可能已过时 | Read after a figure that may be out of date. |
| `Stat.neutral` | Not judged | 未评估 | The status neutral, in words. |
| `Stat.info` | Note | 提示 | The status info. |
| `Stat.success` | Good | 正常 | The status success. |
| `Stat.warning` | Needs attention | 需要关注 | The status warning. |
| `Stat.danger` | Problem | 异常 | The status danger. |

<!-- /generated -->

- The number and its unit stand in one element inside `stat.figure`. The language decides which comes first.
- When the figure changes, its digits are elements in `[data-rolling]` for a moment, drawn over the text. See [figures](../spec/motion.md#figures).
- `stat.trend` holds a `Sparkline`, which takes the width it gets and has a height of its own.
- The tile has no frame. A style may give it one, but on most pages a `Card` stands around it.
