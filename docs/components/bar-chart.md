# BarChart

Amounts beside each other or on top of each other.

## When to use

- To compare the amounts of up to about twenty things: disk use by machine, failures by reason.
- For amounts per hour, day or month.
- When each of them is divided into parts, such as passed and failed.

## When not to use

| Instead of a bar chart for | Use |
| --- | --- |
| A figure that is measured again and again, such as a load | `LineChart` |
| How much of a limit is used | `Meter` |
| Hundreds of things | `Table`, sorted by the amount |
| The condition of something over time | `StatusStrip` |
| One figure | `Stat` |

## Examples

Things with a name stand under each other, in the order given.

```tsx
<BarChart
  label="Disk use by machine"
  measure="bytes"
  items={[
    { id: "db", label: "db-primary", value: 412e9 },
    { id: "registry", label: "registry", value: 268e9 },
    { id: "edge", label: "edge-1", value: 12e9 },
  ]}
/>
```

Intervals of time stand beside each other. Each has the moment at which it begins, and ends with the next one.

```tsx
<BarChart
  label="Jobs per day"
  axis="time"
  items={[
    { id: "1", start: "2026-03-01", value: 412 },
    { id: "2", start: "2026-03-02", value: 0 },
    { id: "3", start: "2026-03-03", value: 380 },
  ]}
/>
```

With `series`, each entry has several amounts. As `parts` they are added up, as `amounts` they are compared.

```tsx
<BarChart
  label="Checks by outcome"
  series={[
    { id: "passed", label: "Passed", status: "success" },
    { id: "failed", label: "Failed", status: "danger" },
  ]}
  items={[
    { id: "web", label: "Website", values: { passed: 1380, failed: 12 } },
    { id: "api", label: "API", values: { passed: 1402, failed: 8 } },
  ]}
/>
```

With an `href`, an entry leads to what it counts. The bar and its name are one link, and the name in the table is another. An entry without one can stand beside them.

```tsx
<BarChart
  label="Failed runs by team"
  items={[
    { id: "platform", label: "Platform", value: 41, href: "/runs?team=platform&outcome=failed" },
    { id: "tracking", label: "Tracking", value: 26, href: "/runs?team=tracking&outcome=failed" },
    { id: "none", label: "Without a team", value: 3 },
  ]}
/>
```

## Props

<!-- generated: props BarChart -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | What the chart shows, as a noun: “Response time”. It is spoken, not shown, because the title of the section or card around it says the same. |
| `items` | list of entries, see below | **required** | What is compared: machines, reasons, hours. They stand in the order given, so sort things, the largest first. Of time, give every interval in order, also those in which nothing happened. |
| `axis` | `"names"` \| `"time"` | `"names"` | What the entries are.<br>`names`: Things with a name. They stand under each other, so that long names can be read, and every bar has its amount beside it.<br>`time`: Intervals of time. They stand beside each other, with a scale at the side. |
| `series` | list of entries, see below |  | What each entry is divided into, when there is more than one amount to it: people and agents, passed and failed. Their order gives them their colours. The seventh and all after it are one, as “Other”. |
| `measure` | `"number"` \| `"percent"` \| `"money"` \| `"bytes"` \| `"seconds"` | `"number"` | What is measured. It decides how the figures are written, so give them as they are and do not round or convert them.<br>`number`: A plain number, with the `unit` when it has one.<br>`percent`: A share of a hundred, from 0 to 100.<br>`money`: An amount of money, with the code of its currency as the `unit`: “EUR”.<br>`bytes`: An amount of data, in bytes. Written in kB, MB, GB and so on, a thousand of each to the next.<br>`seconds`: A length of time, in seconds. Written in milliseconds, seconds, minutes, hours or days. |
| `unit` | text |  | What a plain number counts, as short as it is usually written: “ms”, “requests”. For `money` the currency, as its code of three letters: “EUR”. The other measures have their own unit. |
| `figures` | `"parts"` \| `"amounts"` | `"parts"` | What the amounts of one entry are to each other. It only matters with `series`.<br>`parts`: Parts of a whole that can be added up. The bars of an entry stand on top of each other, and their length is the sum.<br>`amounts`: Amounts that are compared, such as sent and received. The bars of an entry stand beside each other. |
| `max` | number |  | Where the scale ends, unless an amount is larger. Give it so that two charts can be compared. Left out, the largest amount. |
| `description` | text |  | What the chart says, in one sentence, for people who do not see it: “Steady at 400 ms, except for ten minutes at noon”. Left out, the component reads out the lowest and the highest figures. |
| `empty` | content |  | Why there is nothing to show, when there is nothing: “The first check runs in a minute.” Left out, “No data in this time”. |
| `busy` | boolean | `false` | The figures are being loaded. Keep giving the old ones until the new ones are there. Without any, the place is kept. |
| `stale` | boolean | `false` | The figures may be out of date. |
| `error` | text |  | Why the figures could not be loaded, and what to do about it. Figures that are given as well stay below it. |
| `onRetry` | `() => void` |  | Called when a person asks to load again. Without it there is no button for it. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Unique in the list. |
| `label` | text |  | The name of the thing. With `axis="names"`. |
| `start` | string |  | The moment at which the interval begins, or the day: “2026-03-01”. With `axis="time"`. |
| `value` | number or `null` |  | The amount, when there is one to an entry. `null` when it is not known, which is not zero. |
| `values` | `Readonly<Record<string, number \| null>>` |  | The amounts, when there are `series`: each under the `id` of its series. What is left out counts as nothing. |
| `href` | string |  | Where to see what the amount counts: the list of these runs, the page of this machine. The bar is then a link with its name and its amount, and so is the name in the table. |

Each entry of `series`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Unique in the list, and the name under which `values` has the amount. |
| `label` | text | **required** | What the amounts are: “Agents”. |
| `status` | `"neutral"` \| `"info"` \| `"success"` \| `"warning"` \| `"danger"` |  | For series that are conditions, such as passed and failed. They then have the colours of the statuses. Give it to all series or to none.<br>`neutral`: Nothing to judge: off, paused, unknown, not started.<br>`info`: Under way, or worth knowing. Nothing has to be done.<br>`success`: As it should be: up, passed, finished.<br>`warning`: It works, and somebody should look at it before it stops working.<br>`danger`: It is broken, failed or refused. |

`ref` gives the root, an `HTMLElement`.

<!-- /generated -->

## Content

- `label` is a noun: “Disk use by machine”. It is not shown, so the section or the card around the chart needs a title.
- Names may be long. They take up to two fifths of the width and go on in the next line.
- Sort things by their amount, the largest first, unless they have an order of their own, such as severities.
- Group the rest into one entry when there are more than about twenty: “17 others”.
- An `href` leads to exactly what the bar counts: the list with the same filter and the same time. A person who presses 41 expects 41 rows.

## States

| State | What the project does |
| --- | --- |
| Loading for the first time | `busy` with an empty list. The place is kept. |
| Loading again | `busy`, and the old entries stay. |
| Nothing to show | An empty list. `empty` says why, when there is more to say than “No data in this time”. |
| Failed | `error` says what happened, `onRetry` offers to load again. Old entries are given as well and stay below. |
| `stale` | The last answer is too old. |
| One amount is not known | Its `value` is `null`. It is written as “no data”, and not as zero. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the button for the table, then to the plot. |
| Down or Right, Up or Left | The next and the previous entry. |
| Page Down, Page Up | A tenth of the entries further, or back. |
| Home, End | The first and the last entry. |
| Enter | On an entry with an `href`: opens it. |
| Escape | Hides the card with the values. |
| Enter, Space | On the button: shows the values as a table, or the plot again. |

## Accessibility

- The plot is one stop for the keyboard. To assistive technology it is a slider through the entries, whose value is what the card shows: “db-primary, 412 GB”.
- As soon as one entry has an `href`, the plot is a list instead, and its entries are links with the name and the amount as their name: “Platform, 41”. It is still one stop: Tab goes to the first entry, or to the latest of time, and the same keys go from one to the next. An entry without an `href` can be reached and read as well.
- A bar of many beside each other can be narrower than the 24 pixels that a pointer needs. The table has the same links in rows of full height.
- Everything that is drawn can be read as a table.
- Bars always begin at zero. A bar that begins elsewhere lies about how much more one is than the other.
- With names, the amount is written beside every bar.

## Do and do not

- Do give every interval of time, those with nothing in them with a zero. One that is left out makes the others move together.
- Do not add up what is no part of a whole. For sent and received traffic use `figures="amounts"`.
- Do not let only some bars lead somewhere without a reason that can be seen, such as “17 others”.
- Do not use a series for each entry to give the bars different colours. One colour says that they are the same kind of amount.

```tsx wrong
<BarChart label="Disk use" items={[{ name: "db-primary", value: "412 GB", color: "blue" }]} />
```

```tsx
<BarChart
  label="Disk use by machine"
  measure="bytes"
  items={[{ id: "db", label: "db-primary", value: 412e9 }]}
/>
```

## For styles

<!-- generated: for-styles BarChart -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="bar-chart"]` |  | always | The chart with everything that belongs to it. A figure named by the label. |
| `head` | `[data-livery="bar-chart.head"]` | `root` | there is something to show | The line above the plot: what the scale counts, the legend, the button. |
| `unit` | `[data-livery="bar-chart.unit"]` | `head` | `unit` is given, with `measure="number"` and `axis="time"` | What the numbers of the scale count. The units of the other measures stand at each number. Family `axis`. |
| `legend` | `[data-livery="bar-chart.legend"]` | `head` | `series` | Says what each colour stands for. Family `legend`. |
| `key` | `[data-livery="bar-chart.key"]` | `legend` | `series`, one for each entry | One entry of the legend: the swatch and the name of a series. |
| `swatch` | `[data-livery="bar-chart.swatch"]` | `key` | `series`, one for each entry | Shows how the series looks. |
| `frame` | `[data-livery="bar-chart.frame"]` | `root` | there is something to show | The plot with its scales. Not seen when the table is shown instead. |
| `scale` | `[data-livery="bar-chart.scale"]` | `frame` | there is something to show, with `axis="time"` | The scale of the values. Family `axis`. |
| `level` | `[data-livery="bar-chart.level"]` | `scale` | there is something to show, with `axis="time"`, one for each entry | One figure of the scale. |
| `times` | `[data-livery="bar-chart.times"]` | `frame` | there is something to show, with `axis="time"` | The scale of time. Family `axis`. |
| `moment` | `[data-livery="bar-chart.moment"]` | `times` | there is something to show, with `axis="time"`, one for each entry | One moment of the scale of time. |
| `plot` | `[data-livery="bar-chart.plot"]` | `frame` | there is something to show | Where the figures are drawn. Takes the focus, and reads one moment or entry after the other. Acts by keyboard and pointer. |
| `grid` | `[data-livery="bar-chart.grid"]` | `plot` | there is something to show, with `axis="time"` | The lines at the figures of the scale. |
| `cursor` | `[data-livery="bar-chart.cursor"]` | `plot` | a person points into the plot, or moves through it with the keyboard | Marks the moment or the entry that is being read. |
| `tooltip` | `[data-livery="bar-chart.tooltip"]` | `document` | a person points into the plot, or moves through it with the keyboard | The card with the values at the cursor. Family `reading`. |
| `heading` | `[data-livery="bar-chart.heading"]` | `document` | a person points into the plot, or moves through it with the keyboard | The moment or the entry that the values belong to. |
| `reading` | `[data-livery="bar-chart.reading"]` | `document` | a person points into the plot, or moves through it with the keyboard, one for each entry | One value with the name of its series. |
| `mark` | `[data-livery="bar-chart.mark"]` | `document` | a person points into the plot, or moves through it with the keyboard, and there are at least two series, one for each entry | Shows how the series of a value looks. |
| `value` | `[data-livery="bar-chart.value"]` | `document` | a person points into the plot, or moves through it with the keyboard, one for each entry | The value itself. |
| `table` | `[data-livery="bar-chart.table"]` | `root` | a person asked for the table | The values as a table, in the place of the plot. It scrolls in itself. Acts by keyboard and pointer. |
| `column` | `[data-livery="bar-chart.column"]` | `table` | a person asked for the table, one for each entry | The head of a column of the table. |
| `row` | `[data-livery="bar-chart.row"]` | `table` | a person asked for the table, one for each entry | One moment or entry in the table. |
| `cell` | `[data-livery="bar-chart.cell"]` | `row` | a person asked for the table, one for each entry | One value in the table. |
| `entry` | `[data-livery="bar-chart.entry"]` | `plot` | always, one for each entry | One entry, and the room that a pointer can hit to read it. |
| `link` | `[data-livery="bar-chart.link"]` | `entry` | the entry has an `href`, one for each entry | Leads to what an entry counts. It has no words of its own and lies over all of the entry, before `name` and `track` in the document. Acts by keyboard and pointer. |
| `name` | `[data-livery="bar-chart.name"]` | `entry` | there is something to show, with `axis="names"`, one for each entry | The name of an entry, before its bars. Family `axis`. |
| `track` | `[data-livery="bar-chart.track"]` | `entry` | there is something to show, one for each entry | The room in which bars grow. One to an entry, or one to each of its series when they stand beside each other. |
| `bar` | `[data-livery="bar-chart.bar"]` | `track` | the entry has an amount that is not zero, one for each entry | One amount. |
| `amount` | `[data-livery="bar-chart.amount"]` | `entry` | there is something to show, with `axis="names"`, one for each entry | The amount in figures, after the track. Of parts it is the sum. Family `axis`. |

| On | Choice |
| --- | --- |
| `root` | `[data-axis="names"]` `[data-axis="time"]` |
| `root` | `[data-measure="number"]` `[data-measure="percent"]` `[data-measure="money"]` `[data-measure="bytes"]` `[data-measure="seconds"]` |
| `root` | `[data-figures="parts"]` `[data-figures="amounts"]` |
| `key` | `[data-status="neutral"]` `[data-status="info"]` `[data-status="success"]` `[data-status="warning"]` `[data-status="danger"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-busy]` | `busy` | The figures are being loaded. | visible |
| `root` | `[data-stale]` | `stale` | The figures may be out of date. | visible |
| `root` | `[data-empty]` | no value is a number | There is no figure to show. | free |
| `column` | `[data-numeric]` | it is the head of a series or a sum | Below it stand figures. | free |
| `cell` | `[data-numeric]` | it belongs to a series or a sum | It holds a figure. | free |

| On | Value | What it says |
| --- | --- | --- |
| `bar`, `swatch`, `mark` | `--livery-series` | The colour of the series: that of its place in the list, or of its status. |
| `moment` | `--livery-x` | The place from the left, from 0 to 1 of the plot. |
| `level` | `--livery-y` | The place from the top, from 0 to 1 of the drawing. |
| `bar` | `--livery-from` | Where it begins, at the lower end, from 0 to 1 of the track. |
| `bar` | `--livery-to` | Where it ends, from 0 to 1 of the track. |
| `bar` | `--livery-way` | `-1` for an amount below zero, otherwise `1`. Used with `scale`, it turns the bar around, so that its round end points away from zero. |
| `entry` | `--livery-tracks` | How many tracks it has, for the name to stand beside all of them. |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `bar`, `entry`, `cursor` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `bar` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `entry`, `cursor` | `data-ending-style` |
| [reorder](../spec/motion.md#moments) | `entry` | `data-moving`, with `--livery-move-x` and `--livery-move-y` |
| [resize](../spec/motion.md#moments) | `bar` | `data-moving`, with `--livery-scale-x` and `--livery-scale-y` as well |
| [count](../spec/motion.md#moments) | `amount` | `data-rolling`, `data-digit` and `data-face` in the part |
| [hover](../spec/motion.md#moments) | `link` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `link` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `link` | `:focus-visible` |
| [load](../spec/motion.md#moments) | `root` | `data-busy`, or the part that says so |
| [stale](../spec/motion.md#moments) | `root` | `data-stale` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `BarChart.table` | Show the values as a table | 以表格显示数值 | The button that shows the values as a table, and the plot again. |
| `BarChart.other` | Other | 其他 | The seventh series and all after it, in the legend and the tooltip. |
| `BarChart.nothing` | No data in this time | 这段时间没有数据 | In the place of the figures when there are none, and `empty` is left out. |
| `BarChart.none` | no data | 无数据 | Instead of a value where nothing was measured. |
| `BarChart.reading` | {label}: {value} | {label}：{value} | One value with the name of its series, read out at the cursor. |
| `BarChart.stale` | The figures may be out of date. | 数据可能已过时。 | Read out with the description when the figures may be out of date. |
| `BarChart.time` | Time | 时间 | Head of the first column of the table, for moments and intervals. |
| `BarChart.summary` | Highest: {highest}, {high}. Lowest: {lowest}, {low}. | 最高：{highest}，{high}。最低：{lowest}，{low}。 | What the chart shows, read out as its description. |
| `BarChart.name` | Name | 名称 | Head of the first column of the table, for things with a name. |
| `BarChart.amount` | Amount | 数量 | Head of the second column when there is one amount to an entry. |
| `BarChart.total` | Total | 合计 | The sum of the parts, in the table and the tooltip. |

<!-- /generated -->

- With `axis="names"` the plot is a grid of three columns that all entries share. With `axis="time"` the entries are columns of the same width.
- `link` lies over the whole entry and is empty. A style that shows it changes `name`, `track` and `amount`, which come after it.
- Bars are boxes, so they can have round ends, an edge or a pattern.
