# StatusStrip

The condition of something over time, one tick for each interval.

## When to use

- For the uptime of a service by day or by hour, the last runs of a job, the checks of a deployment.
- In a list, one strip for each row, so that the same moment stands under each other.

## When not to use

| Instead of a strip for | Use |
| --- | --- |
| The condition now | `StatusBadge` |
| A figure over time, such as a response time | `LineChart`, or `Sparkline` in a row |
| How many of something had each condition | `BarChart` with a status for each series |
| What happened, one event after the other | `Timeline` |

## Examples

```tsx
<StatusStrip
  label="Uptime of api-gateway"
  items={[
    { id: "1", start: "2026-03-01", status: "success" },
    { id: "2", start: "2026-03-02", status: "danger", label: "down for 11 minutes" },
    { id: "3", start: "2026-03-03", status: "success" },
  ]}
/>
```

`slots` says for how many intervals there is room. A service that is new keeps empty places at the start, and its strip lines up with the others.

```tsx
<StatusStrip
  label="Uptime of registry"
  slots={90}
  items={[{ id: "1", start: "2026-03-03", status: "success" }]}
/>
```

## Props

<!-- generated: props StatusStrip -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | What it shows, as a noun, with the object in a row: “Uptime of api-gateway”. It is spoken, not shown. |
| `items` | list of entries, see below | **required** | The intervals, the oldest first. Leave out none in the middle: one that is not known is `neutral`. |
| `slots` | number |  | How many intervals the strip stands for, when not all of them have been measured yet: 90 for 90 days. The missing ones stay empty at the start, so that strips under each other line up. |
| `empty` | content |  | Says why there is nothing to show, when there is nothing: “The first check runs in a minute.” One line, because a strip is no higher. Left out, “No data yet”. |
| `busy` | boolean | `false` | The intervals are being loaded. Keep giving the old ones until the new ones are there. |
| `stale` | boolean | `false` | The last interval may be out of date. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Unique in the list. |
| `start` | string | **required** | The moment at which the interval begins, or the day: “2026-03-01”. |
| `status` | `"neutral"` \| `"info"` \| `"success"` \| `"warning"` \| `"danger"` | **required** | The condition in this interval. The worst one, when it changed.<br>`neutral`: Nothing to judge: off, paused, unknown, not started.<br>`info`: Under way, or worth knowing. Nothing has to be done.<br>`success`: As it should be: up, passed, finished.<br>`warning`: It works, and somebody should look at it before it stops working.<br>`danger`: It is broken, failed or refused. |
| `label` | text |  | What there is to say about it beside its status: “down for 11 minutes”. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

- `label` is a noun with the object in it: “Uptime of api-gateway”. It is not shown, so the name of the object has to stand beside the strip.
- The words for the statuses are the same for every strip. `label` of an interval adds what happened in it, in a few words: “down for 11 minutes”.
- An interval takes the worst condition it had. A day with an outage of a minute is not a good day.
- What was not checked is `neutral`, and is not left out.

## States

| State | What the project does |
| --- | --- |
| Loading for the first time | `busy` with an empty list. The place is kept. |
| Loading again | `busy`, and the old intervals stay. |
| Nothing to show | An empty list. `empty` says why, when there is more to say than “No data yet”. |
| `stale` | The last interval is older than it should be. |
| Failed | The strip has no place for an error. The section or the row around it says what happened. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the strip. |
| Right or Down, Left or Up | The next and the previous interval. |
| Page Down, Page Up | A tenth of the intervals further, or back. |
| Home, End | The first and the last interval. |
| Escape | Hides the card. |

## Accessibility

- The strip is one stop for the keyboard. To assistive technology it is a slider through the intervals, whose value is what the card shows: “Mon, Mar 2, 2026, Problem: down for 11 minutes”.
- Its description counts the intervals by status, the worst first.
- A status is told by its colour, by the height of its tick, and in words at the cursor.
- With less room than the ticks need, neighbours share one, which shows the worst of them. The card then says how many had which status.

## Do and do not

- Do give the intervals in order, the oldest first, all of the same length.
- Do give the same `slots` to all strips of a list.
- Do say the period in the label of the column when strips stand in a `Table`: “Last 30 days”. They leave out their own dates there. The card at the cursor has them.
- Do not use the strip as the only place that says what is wrong now. A tick is small.

```tsx wrong
<StatusStrip days={["up", "up", "down"]} colors={["green", "red"]} />
```

```tsx
<StatusStrip
  label="Uptime of api-gateway"
  items={[{ id: "1", start: "2026-03-01", status: "success" }]}
/>
```

## For styles

<!-- generated: for-styles StatusStrip -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="status-strip"]` |  | always | The strip with its scale of time. A group named by the label. |
| `plot` | `[data-livery="status-strip.plot"]` | `root` | there is an interval | Holds the ticks, all as wide as each other. Takes the focus, and reads one interval after the other. Acts by keyboard and pointer. |
| `gap` | `[data-livery="status-strip.gap"]` | `plot` | `slots` is more than there are intervals, one for each entry | The place of an interval that has not been measured yet. |
| `tick` | `[data-livery="status-strip.tick"]` | `plot` | always, one for each entry | One interval. In a narrow strip it stands for several, with the worst status of them. |
| `cursor` | `[data-livery="status-strip.cursor"]` | `plot` | a person points at an interval, or moves through them with the keyboard | Marks the interval that is being read. |
| `times` | `[data-livery="status-strip.times"]` | `root` | there is an interval, and it does not stand in a `Table` | Says when the first and the last place begin. In a `Table` the head of the column says it once for all rows: “Last 30 days”. Family `axis`. |
| `moment` | `[data-livery="status-strip.moment"]` | `times` | there is an interval, and it does not stand in a `Table`, one for each entry | One of the two moments. |
| `empty` | `[data-livery="status-strip.empty"]` | `root` | there is no interval, and none is being loaded | Says that there is nothing to show. |
| `tooltip` | `[data-livery="status-strip.tooltip"]` | `document` | a person points at an interval, or moves through them with the keyboard | The card with the condition at the cursor. Family `reading`. |
| `heading` | `[data-livery="status-strip.heading"]` | `document` | a person points at an interval, or moves through them with the keyboard | The interval. |
| `reading` | `[data-livery="status-strip.reading"]` | `document` | a person points at an interval, or moves through them with the keyboard, one for each entry | Its status in words, and what there is to say about it. One line for each status when it is several intervals. |
| `mark` | `[data-livery="status-strip.mark"]` | `document` | a person points at an interval, or moves through them with the keyboard, one for each entry | Shows the status. |
| `value` | `[data-livery="status-strip.value"]` | `document` | a person points at an interval, or moves through them with the keyboard, one for each entry | The words for the status. |

| On | Choice |
| --- | --- |
| `tick` | `[data-status="neutral"]` `[data-status="info"]` `[data-status="success"]` `[data-status="warning"]` `[data-status="danger"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-busy]` | `busy` | The intervals are being loaded. | visible |
| `root` | `[data-stale]` | `stale` | The last interval may be out of date. | visible |
| `root` | `[data-empty]` | there is no interval | There is no interval. | free |

| On | Value | What it says |
| --- | --- | --- |
| `plot` | `--livery-slots` | How many intervals there are, with those that are missing. |
| `cursor` | `--livery-x` | Where it begins, from 0 to 1 of the plot. |
| `cursor` | `--livery-room` | How wide one place is, from 0 to 1 of the plot. |
| `mark` | `--livery-series` | The colour of the status. |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `tick`, `gap`, `cursor` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `tick`, `gap` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `tick`, `gap`, `cursor` | `data-ending-style` |
| [arrive](../spec/motion.md#moments) | `tick` | `data-arriving` beside `data-entering` |
| [reorder](../spec/motion.md#moments) | `gap` | `data-moving`, with `--livery-move-x` and `--livery-move-y` |
| [resize](../spec/motion.md#moments) | `tick` | `data-moving`, with `--livery-scale-x` and `--livery-scale-y` as well |
| [change](../spec/motion.md#moments) | `tick` | `data-changing` |
| [load](../spec/motion.md#moments) | `root` | `data-busy`, or the part that says so |
| [stale](../spec/motion.md#moments) | `root` | `data-stale` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `StatusStrip.neutral` | Not judged | 未评估 | The status neutral, in words. |
| `StatusStrip.info` | Note | 提示 | The status info. |
| `StatusStrip.success` | Good | 正常 | The status success. |
| `StatusStrip.warning` | Needs attention | 需要关注 | The status warning. |
| `StatusStrip.danger` | Problem | 异常 | The status danger. |
| `StatusStrip.reading` | {status}: {text} | {status}：{text} | What there is to say about an interval, or how many had this status. |
| `StatusStrip.gaps` | No data: {count} | 无数据：{count} | How many intervals have not been measured. |
| `StatusStrip.nothing` | No data yet | 还没有数据 | When there is nothing to show. |
| `StatusStrip.stale` | May be out of date. | 可能已过时。 | Read out with the description when it may be out of date. |

<!-- /generated -->

- All places are equally wide and take the whole width together. The component takes 5 pixels for the least that a place needs, with the ground beside it, and puts neighbours together below that.
- The five statuses must differ in something other than their colour. Without a style it is the height.
