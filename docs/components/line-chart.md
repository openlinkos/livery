# LineChart

Figures over time, with limits, events and marked stretches.

## When to use

- To see how a figure developed, when it jumped, and what happened at that moment.
- To compare the course of up to six things that are measured in the same unit.
- For amounts over time, such as memory in use, and for parts of a whole over time, such as requests by outcome.

## When not to use

| Instead of a line chart for | Use |
| --- | --- |
| Amounts per hour or per day | `BarChart` with `axis="time"` |
| Things that are compared at one moment | `BarChart` |
| A course without values to look up, in a tile or a row | `Sparkline` |
| Whether something was up or down | `StatusStrip` |
| Two figures in different units | Two charts below each other, with the same `start` and `end` |

## Examples

Each series has its points, and each point its moment.

```tsx
<LineChart
  label="Response time"
  unit="ms"
  series={[
    {
      id: "fra",
      label: "Frankfurt",
      points: [
        { at: "2026-03-01T09:00:00Z", value: 402 },
        { at: "2026-03-01T09:05:00Z", value: null },
        { at: "2026-03-01T09:10:00Z", value: 414 },
      ],
    },
  ]}
/>
```

When a person chose the time, `start` and `end` say so. A chart of 24 hours is then 24 hours wide, however much data there is.

```tsx
function ResponseTime({
  points,
}: {
  points: { at: string; value: number | null }[];
}) {
  return (
    <LineChart
      label="Response time"
      unit="ms"
      start="2026-03-01T00:00:00Z"
      end="2026-03-02T00:00:00Z"
      series={[{ id: "fra", label: "Frankfurt", points }]}
      limits={[{ id: "alert", label: "Alert", value: 600, status: "danger" }]}
      events={[{ id: "v24", label: "Deployed v2.4", at: "2026-03-01T06:30:00Z" }]}
      stretches={[
        {
          id: "outage",
          label: "Outage",
          start: "2026-03-01T12:00:00Z",
          end: "2026-03-01T12:40:00Z",
          status: "danger",
        },
      ]}
    />
  );
}
```

`figures` says what the values are. Amounts are drawn as areas from zero. Parts stand on top of each other, and their sum is the upper edge.

```tsx
function Requests({
  passed,
  failed,
}: {
  passed: { at: string; value: number }[];
  failed: { at: string; value: number }[];
}) {
  return (
    <LineChart
      label="Requests by outcome"
      figures="parts"
      unit="requests"
      series={[
        { id: "passed", label: "Passed", points: passed, status: "success" },
        { id: "failed", label: "Failed", points: failed, status: "danger" },
      ]}
    />
  );
}
```

## Props

<!-- generated: props LineChart -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | What the chart shows, as a noun: “Response time”. It is spoken, not shown, because the title of the section or card around it says the same. |
| `series` | list of entries, see below | **required** | What is measured, one entry for each thing. Their order gives them their colours, so an entry that has no data now stays in the list, with no points. The seventh and all after it look the same, as “Other”. |
| `measure` | `"number"` \| `"percent"` \| `"money"` \| `"bytes"` \| `"seconds"` | `"number"` | What is measured. It decides how the figures are written, so give them as they are and do not round or convert them.<br>`number`: A plain number, with the `unit` when it has one.<br>`percent`: A share of a hundred, from 0 to 100.<br>`money`: An amount of money, with the code of its currency as the `unit`: “EUR”.<br>`bytes`: An amount of data, in bytes. Written in kB, MB, GB and so on, a thousand of each to the next.<br>`seconds`: A length of time, in seconds. Written in milliseconds, seconds, minutes, hours or days. |
| `unit` | text |  | What a plain number counts, as short as it is usually written: “ms”, “requests”. For `money` the currency, as its code of three letters: “EUR”. The other measures have their own unit. |
| `figures` | `"levels"` \| `"amounts"` \| `"parts"` | `"levels"` | What kind of figures they are, which decides how they may be drawn.<br>`levels`: Each is a height of its own: a response time, a load. Drawn as lines.<br>`amounts`: How much there is, counted from zero: memory in use. Drawn as areas.<br>`parts`: Parts of a whole that can be added up: requests by outcome. Drawn as areas on top of each other. |
| `start` | string |  | The moment at which the chart begins. Give it with `end` when a person chose the time: a chart of 24 hours is 24 hours wide, also when there are only three minutes of data. Left out, the first point. |
| `end` | string |  | The moment at which it ends. Left out, the last point. |
| `min` | number |  | Where the scale begins, unless a value is lower. Left out, at zero. Set it only when zero says nothing, such as 99 for an uptime in percent. |
| `max` | number |  | Where the scale ends, unless a value is higher: 100 for a percentage, the size of a disk. Left out, above the highest value. |
| `limits` | list of entries, see below |  | Values that are not to be passed: a line across, with its name. |
| `events` | list of entries, see below |  | What happened at a moment and may explain the figures. |
| `stretches` | list of entries, see below |  | What lasted for a time: an outage, a maintenance. |
| `description` | text |  | What the chart says, in one sentence, for people who do not see it: “Steady at 400 ms, except for ten minutes at noon”. Left out, the component reads out the lowest and the highest figures. |
| `empty` | content |  | Why there is nothing to show, when there is nothing: “The first check runs in a minute.” Left out, “No data in this time”. |
| `busy` | boolean | `false` | The figures are being loaded. Keep giving the old ones until the new ones are there. Without any, the place is kept. |
| `stale` | boolean | `false` | The figures may be out of date. |
| `error` | text |  | Why the figures could not be loaded, and what to do about it. Figures that are given as well stay below it. |
| `onRetry` | `() => void` |  | Called when a person asks to load again. Without it there is no button for it. |

Each entry of `series`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Unique in the list. |
| `label` | text | **required** | What is measured, or where: “Frankfurt”. |
| `points` | `readonly { at: string; value: number \| null }[]` | **required** | The values, each with its moment. `null` where nothing could be measured, which leaves a gap. Leaving the moment out draws a line across. |
| `status` | `"neutral"` \| `"info"` \| `"success"` \| `"warning"` \| `"danger"` |  | For series that are conditions, such as requests by outcome. They then have the colours of the statuses. Give it to all series or to none.<br>`neutral`: Nothing to judge: off, paused, unknown, not started.<br>`info`: Under way, or worth knowing. Nothing has to be done.<br>`success`: As it should be: up, passed, finished.<br>`warning`: It works, and somebody should look at it before it stops working.<br>`danger`: It is broken, failed or refused. |

Each entry of `limits`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Unique in the list. |
| `label` | text | **required** | What the limit is: “Alert”. |
| `value` | number | **required** | The value. |
| `status` | `"neutral"` \| `"info"` \| `"success"` \| `"warning"` \| `"danger"` |  | In what condition the thing is beyond it. Left out for a goal or an average.<br>`neutral`: Nothing to judge: off, paused, unknown, not started.<br>`info`: Under way, or worth knowing. Nothing has to be done.<br>`success`: As it should be: up, passed, finished.<br>`warning`: It works, and somebody should look at it before it stops working.<br>`danger`: It is broken, failed or refused. |

Each entry of `events`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Unique in the list. |
| `label` | text | **required** | What happened: “Deployed v2.4”. |
| `at` | string | **required** | The moment. |
| `status` | `"neutral"` \| `"info"` \| `"success"` \| `"warning"` \| `"danger"` |  | Whether it was good or bad news.<br>`neutral`: Nothing to judge: off, paused, unknown, not started.<br>`info`: Under way, or worth knowing. Nothing has to be done.<br>`success`: As it should be: up, passed, finished.<br>`warning`: It works, and somebody should look at it before it stops working.<br>`danger`: It is broken, failed or refused. |

Each entry of `stretches`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Unique in the list. |
| `label` | text | **required** | What it was: “Maintenance”. |
| `start` | string | **required** | The moment at which it began. |
| `end` | string |  | The moment at which it ended. Left out while it goes on. |
| `status` | `"neutral"` \| `"info"` \| `"success"` \| `"warning"` \| `"danger"` |  | In what condition the thing was meanwhile.<br>`neutral`: Nothing to judge: off, paused, unknown, not started.<br>`info`: Under way, or worth knowing. Nothing has to be done.<br>`success`: As it should be: up, passed, finished.<br>`warning`: It works, and somebody should look at it before it stops working.<br>`danger`: It is broken, failed or refused. |

`ref` gives the root, an `HTMLElement`.

<!-- /generated -->

## Content

- `label` is a noun: “Response time”. It is not shown, so the section or the card around the chart needs a title.
- `description` is worth writing when the chart says one thing: “Steady at 400 ms, except for ten minutes at noon.” Without it the component reads the lowest, the highest and the latest figure of each series.
- The names of events and stretches are short. They stand in one line above the plot, and are cut when the next one is close.
- A limit is named by what it means: “Alert”. The value is written behind it.

## States

| State | What the project does |
| --- | --- |
| Loading for the first time | `busy` with an empty list. The place is kept. |
| Loading again | `busy`, and the old series stay. |
| Nothing to show | An empty list, or series without points. `empty` says why, when there is more to say than “No data in this time”. |
| Failed | `error` says what happened, `onRetry` offers to load again. Old series are given as well and stay below. |
| New points | Give them with the same `id` for the series. The line goes on from where it was. For quite another time, it is drawn anew. |
| `stale` | The last answer is too old. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the button for the table, then to the plot. |
| Right, Left | The next and the previous moment. |
| Page Down, Page Up | A tenth of the moments further, or back. |
| Home, End | The first and the last moment. |
| Escape | Hides the card with the values. |
| Enter, Space | On the button: shows the values as a table, or the plot again. |

## Accessibility

- The plot is one stop for the keyboard. To assistive technology it is a slider through the moments, whose value is what the card shows: “Mar 1, 2026, 9:00 AM, Frankfurt: 402 ms”.
- Everything that is drawn can be read as a table.
- Series are told apart by colour, and named in the legend, in the card and in the table. Six colours are the most that people can tell apart. All after the sixth have the one colour for others.
- Moments are shown in the reader's time zone. Time runs from left to right in every language.
- A finger that moves sideways reads the values, one that moves up or down scrolls the page.

## Do and do not

- Do give `null` where a measurement failed. Leaving the point out draws a line across the gap, as if nothing had happened.
- Do keep a series in its place when it has no data now. The others would change their colours.
- Do not put two units into one chart. A second scale makes two courses look related that are not.
- Do not set `min` to make small changes look large. Only where zero says nothing, as for an uptime.

```tsx wrong
<LineChart
  label="Response time"
  series={[{ id: "fra", label: "Frankfurt", points: [["09:00", 402]], color: "blue" }]}
/>
```

```tsx
<LineChart
  label="Response time"
  unit="ms"
  series={[
    { id: "fra", label: "Frankfurt", points: [{ at: "2026-03-01T09:00:00Z", value: 402 }] },
  ]}
/>
```

## For styles

<!-- generated: for-styles LineChart -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="line-chart"]` |  | always | The chart with everything that belongs to it. A figure named by the label. |
| `head` | `[data-livery="line-chart.head"]` | `root` | there is something to show | The line above the plot: what the scale counts, the legend, the button. |
| `unit` | `[data-livery="line-chart.unit"]` | `head` | `unit` is given, with `measure="number"`, and there is a scale | What the numbers of the scale count. The units of the other measures stand at each number. Family `axis`. |
| `legend` | `[data-livery="line-chart.legend"]` | `head` | there are at least two series | Says what each colour stands for. Family `legend`. |
| `key` | `[data-livery="line-chart.key"]` | `legend` | there are at least two series, one for each entry | One entry of the legend: the swatch and the name of a series. |
| `swatch` | `[data-livery="line-chart.swatch"]` | `key` | there are at least two series, one for each entry | Shows how the series looks. |
| `frame` | `[data-livery="line-chart.frame"]` | `root` | there is something to show | The plot with its scales. Not seen when the table is shown instead. |
| `scale` | `[data-livery="line-chart.scale"]` | `frame` | values are read from a scale, and not written beside their bars | The scale of the values. Family `axis`. |
| `level` | `[data-livery="line-chart.level"]` | `scale` | values are read from a scale, and not written beside their bars, one for each entry | One figure of the scale. |
| `times` | `[data-livery="line-chart.times"]` | `frame` | there is something to show over time | The scale of time. Family `axis`. |
| `moment` | `[data-livery="line-chart.moment"]` | `times` | there is something to show over time, one for each entry | One moment of the scale of time. |
| `plot` | `[data-livery="line-chart.plot"]` | `frame` | there is something to show | Where the figures are drawn. Takes the focus, and reads one moment or entry after the other. Acts by keyboard and pointer. |
| `grid` | `[data-livery="line-chart.grid"]` | `plot` | values are read from a scale, and not written beside their bars | The lines at the figures of the scale. |
| `cursor` | `[data-livery="line-chart.cursor"]` | `plot` | a person points into the plot, or moves through it with the keyboard | Marks the moment or the entry that is being read. |
| `tooltip` | `[data-livery="line-chart.tooltip"]` | `document` | a person points into the plot, or moves through it with the keyboard | The card with the values at the cursor. Family `reading`. |
| `heading` | `[data-livery="line-chart.heading"]` | `document` | a person points into the plot, or moves through it with the keyboard | The moment or the entry that the values belong to. |
| `reading` | `[data-livery="line-chart.reading"]` | `document` | a person points into the plot, or moves through it with the keyboard, one for each entry | One value with the name of its series. |
| `mark` | `[data-livery="line-chart.mark"]` | `document` | a person points into the plot, or moves through it with the keyboard, and there are at least two series, one for each entry | Shows how the series of a value looks. |
| `value` | `[data-livery="line-chart.value"]` | `document` | a person points into the plot, or moves through it with the keyboard, one for each entry | The value itself. |
| `table` | `[data-livery="line-chart.table"]` | `root` | a person asked for the table | The values as a table, in the place of the plot. It scrolls in itself. Acts by keyboard and pointer. |
| `column` | `[data-livery="line-chart.column"]` | `table` | a person asked for the table, one for each entry | The head of a column of the table. |
| `row` | `[data-livery="line-chart.row"]` | `table` | a person asked for the table, one for each entry | One moment or entry in the table. |
| `cell` | `[data-livery="line-chart.cell"]` | `row` | a person asked for the table, one for each entry | One value in the table. |
| `names` | `[data-livery="line-chart.names"]` | `plot` | `events`, or `stretches` | The line above the drawing, for the names of events and stretches. |
| `name` | `[data-livery="line-chart.name"]` | `plot` | there is a limit, an event or a stretch with room for its name, one for each entry | The name of a limit, an event or a stretch. Cut when the next one is too close, and left out when there is no room. The tooltip has the whole. |
| `drawing` | `[data-livery="line-chart.drawing"]` | `plot` | there is something to show | The `svg` with everything that follows. |
| `stretch` | `[data-livery="line-chart.stretch"]` | `drawing` | always, one for each entry | The ground of a stretch, behind the lines. |
| `limit` | `[data-livery="line-chart.limit"]` | `drawing` | always, one for each entry | The line of a limit. |
| `event` | `[data-livery="line-chart.event"]` | `drawing` | always, one for each entry | The line at the moment of an event. |
| `series` | `[data-livery="line-chart.series"]` | `drawing` | always, one for each entry | One series: its area, its line and its dots. |
| `area` | `[data-livery="line-chart.area"]` | `series` | the series has a value, and the figures are amounts or parts, one for each entry | What lies under the line, down to zero or to the series below. |
| `line` | `[data-livery="line-chart.line"]` | `series` | the series has a value, one for each entry | The line of a series. Broken where nothing was measured. |
| `dot` | `[data-livery="line-chart.dot"]` | `drawing` | the series has a value, one for each entry | The latest value, a value that stands alone between two gaps, and the value at the cursor. |
| `note` | `[data-livery="line-chart.note"]` | `document` | the cursor is at an event or in a stretch, one for each entry | The name of an event or a stretch in the tooltip. |

| On | Choice |
| --- | --- |
| `root` | `[data-measure="number"]` `[data-measure="percent"]` `[data-measure="money"]` `[data-measure="bytes"]` `[data-measure="seconds"]` |
| `root` | `[data-figures="levels"]` `[data-figures="amounts"]` `[data-figures="parts"]` |
| `series` | `[data-status="neutral"]` `[data-status="info"]` `[data-status="success"]` `[data-status="warning"]` `[data-status="danger"]` |
| `limit` | `[data-status="neutral"]` `[data-status="info"]` `[data-status="success"]` `[data-status="warning"]` `[data-status="danger"]` |
| `event` | `[data-status="neutral"]` `[data-status="info"]` `[data-status="success"]` `[data-status="warning"]` `[data-status="danger"]` |
| `stretch` | `[data-status="neutral"]` `[data-status="info"]` `[data-status="success"]` `[data-status="warning"]` `[data-status="danger"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-busy]` | `busy` | The figures are being loaded. | visible |
| `root` | `[data-stale]` | `stale` | The figures may be out of date. | visible |
| `root` | `[data-empty]` | no value is a number | There is no figure to show. | free |
| `column` | `[data-numeric]` | it is the head of a series or a sum | Below it stand figures. | free |
| `cell` | `[data-numeric]` | it belongs to a series or a sum | It holds a figure. | free |

| On | Value | What it says |
| --- | --- | --- |
| `series`, `dot`, `swatch`, `mark` | `--livery-series` | The colour of the series: that of its place in the list, or of its status. |
| `moment`, `name` | `--livery-x` | The place from the left, from 0 to 1 of the plot. A name in `names` begins there. The name of a limit has the same share of its own width before that place, so it ends there with 1. |
| `level`, `name` | `--livery-y` | The place from the top, from 0 to 1 of the drawing. On the name of a limit. |
| `name` | `--livery-room` | The room until the next name, from 0 to 1 of the plot. On a name in `names`. |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `line`, `area`, `dot`, `stretch`, `limit`, `event`, `cursor` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `line`, `area`, `stretch`, `limit`, `event` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `series`, `dot`, `stretch`, `limit`, `event`, `cursor` | `data-ending-style` |
| [reorder](../spec/motion.md#moments) | `dot` | `data-moving`, with `--livery-move-x` and `--livery-move-y` |
| [resize](../spec/motion.md#moments) | `line`, `area` | `data-moving`, with `--livery-scale-x` and `--livery-scale-y` as well |
| [change](../spec/motion.md#moments) | `line`, `area` | `data-changing` |
| [load](../spec/motion.md#moments) | `root` | `data-busy`, or the part that says so |
| [stale](../spec/motion.md#moments) | `root` | `data-stale` |

Movement: Points that were there go to their new places together, with the scales. The cursor and the tooltip go from point to point.

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `LineChart.table` | Show the values as a table | 以表格显示数值 | The button that shows the values as a table, and the plot again. |
| `LineChart.other` | Other | 其他 | The seventh series and all after it, in the legend and the tooltip. |
| `LineChart.nothing` | No data in this time | 这段时间没有数据 | In the place of the figures when there are none, and `empty` is left out. |
| `LineChart.none` | no data | 无数据 | Instead of a value where nothing was measured. |
| `LineChart.reading` | {label}: {value} | {label}：{value} | One value with the name of its series, read out at the cursor. |
| `LineChart.stale` | The figures may be out of date. | 数据可能已过时。 | Read out with the description when the figures may be out of date. |
| `LineChart.time` | Time | 时间 | Head of the first column of the table, for moments and intervals. |
| `LineChart.summary` | {label}: lowest {low}, highest {high}, latest {latest}. | {label}：最低 {low}，最高 {high}，最新 {latest}。 | What one series shows, read out as the description of the chart. |
| `LineChart.limit` | {label} at {value}. | {label}：{value}。 | A limit, read out with the description. |
| `LineChart.notes` | What happened | 发生了什么 | Head of the column with events and stretches in the table. |

<!-- /generated -->

- The height of the drawing is the second row of `line-chart.frame`. Any height does: the component measures it and draws again.
- `line-chart.plot` has to share the first two rows of the frame with `names` and the drawing, so that the scale stands beside the drawing alone.
- The frame keeps `direction: ltr`.
- A line that is drawn for the first time is uncovered with `clip-path`. `stroke-dasharray` is free for the look. With `data-moving` it is stretched for a moment, and `vector-effect: non-scaling-stroke` keeps its width. See [charts](../spec/motion.md#charts).
