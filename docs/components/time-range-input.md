# TimeRangeInput

Takes a stretch of time, with ready choices such as the last 24 hours.

## When to use

- Above charts, logs and lists of events, to say which time they show.
- In a report that a person asks for, such as the traffic of a month.

## When not to use

| Instead of a time range for | Use |
| --- | --- |
| One moment or one day | `DateTimeInput` |
| Only ready choices, such as 1, 7 or 30 days | `Select`, or `SegmentedControl` for a few |
| A length, such as how long a snapshot is kept | `NumberInput` with a unit |
| A range that is only shown | `Time`, twice |

## Examples

The charts below it take the two moments from `resolveTimeRange`. Keep them together with the data, so that a chart is as wide as the time that was asked for.

```tsx
import { resolveTimeRange, TimeRangeInput } from "@openlinkos/livery";
import { useEffect } from "react";

export function Traffic({
  range,
  change,
  load,
}: {
  range: string;
  change: (range: string) => void;
  load: (start: string, end: string) => void;
}) {
  useEffect(() => {
    const time = resolveTimeRange(range);
    if (time) load(time.start, time.end);
  }, [range, load]);
  return <TimeRangeInput label="Time" value={range} onValueChange={change} />;
}
```

Other choices, and where the records begin.

```tsx
<Field label="Time">
  <TimeRangeInput defaultValue="P1D" choices={["P1D", "P7D", "P90D"]} min="2026-01-01" />
</Field>
```

In a filter, no value means that any time will do.

```tsx
<TimeRangeInput label="Created" name="created" placeholder="Any time" />
```

## Props

<!-- generated: props TimeRangeInput -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `value` | string or `null` |  | The stretch of time, when the project keeps it. A length, “PT24H”, is the time until now and moves on with it. Two moments, “2026-03-01T08:00:00Z/2026-03-02T08:00:00Z”, stay where they are, and the second is the first that no longer belongs to it. One of the two may be a length: “2026-03-01T08:00:00Z/PT1H”. All of them are written as in ISO 8601. `null` when there is none. `resolveTimeRange` makes two moments of either. |
| `defaultValue` | string or `null` |  | The value at the start, when the input keeps it itself. |
| `onValueChange` | `(value: string \| null) => void` |  | Called when a ready choice is taken or a range of one's own is applied, written like the value. With `null` when a `clearable` one is cleared. |
| `clearable` | boolean | `false` | What is picked can be taken back: there is a button for it, and `onValueChange` then gives `null`. Without it `onValueChange` only gives values, so a project that always has one can keep it as it is. |
| `choices` | list of strings |  | The lengths that are offered, each as the time until now. Left out, an hour, 24 hours, 7 days and 30 days: `PT1H`, `PT24H`, `P7D`, `P30D`. |
| `min` | string |  | The first moment or day that a range of one's own may have, such as the one at which the records begin. |
| `max` | string |  | The last moment or day that a range of one's own may have. |
| `placeholder` | text |  | What stands in it without a value. Say what that means, such as “Any time”. Left out, it asks for a choice. |
| `label` | text |  | Its name when it does not stand in a `Field`. It is spoken, not shown. |
| `name` | string |  | Its name in the data of a form. |
| `disabled` | boolean | `false` | It cannot be used now, and is not sent with a form. |
| `readOnly` | boolean | `false` | It can be read and focused, and does not open. |

`ref` gives the part `control`, an `HTMLButtonElement`.

`resolveTimeRange: (value: string | null, options?: { now?: string; timeZone?: string }) => { start: string; end: string } | undefined`: Gives the two moments that a value means now, or at the moment `now`. A length has other moments at every call, so call it when data is fetched and not while something is drawn. Days begin in the `timeZone`, that of the browser when it is left out: give it the one that `LiveryProvider` has. Gives nothing for a value that is `null` or cannot be read.

<!-- /generated -->

## Content

- The words come from the value and the language. Do not write a summary beside it.
- Three to six choices are enough. Order them from short to long.
- A length counts in what it is given in: `PT24H` is “24 hours” and `P1D` is “1 day”, which has 23 or 25 hours when the clocks change.

## States

| State | What the project does |
| --- | --- |
| No value | Gives `null` for the value, and says in `placeholder` what that means. With `clearable` a person can go back to it, and `onValueChange` gives `null`. |
| Two ends that cannot be | The input says what is wrong below them and gives nothing. |
| Not accepted | The `Field` has an `error`. |
| Loading | The charts show it, not the input. It can be changed meanwhile. |
| `disabled`, `readOnly` | Read-only can be focused and read, and does not open. |

## Keyboard

| Key | What it does |
| --- | --- |
| Enter, Space, Down | Open it. The focus is on the choice that is the value, or on the first piece of a range of one's own. |
| Up, Down | Move through the choices. |
| Enter, Space | Take the choice. |
| Tab | Moves on to the first end, the second end, the calendar and the buttons. |
| Digits, Up, Down, Left, Right | In an end: as in `DateTimeInput`. |
| Enter | In an end: applies the two ends. |
| Escape | Closes it, and changes nothing. |

In the calendar the keys are those of `DateTimeInput`. The first Enter begins the range, the second ends it.

## Accessibility

- To assistive technology it is a combobox with the name of the field, and its value is what it shows. What it opens is a dialog.
- The two ends are groups named “From” and “To”, each with its time zone, because the clocks may change between them.
- What is wrong with the ends is read out when they are applied, and the focus goes to the end that is wrong.
- A person never has to use the calendar. Everything can be typed.

## Do and do not

- Do keep the value as it is, in the address of the page as well. A link to “the last 24 hours” then shows the last 24 hours to whoever opens it.
- Do not turn a length into two moments when it is chosen. It would stop moving on.
- Do not call `resolveTimeRange` while something is drawn. “Now” is another moment each time, and the page would load without end.

```tsx wrong
<TimeRangeInput from={new Date()} to={new Date()} presets={[{ label: "Last hour", hours: 1 }]} />
```

```tsx
<TimeRangeInput label="Time" defaultValue="PT1H" />
```

## For styles

<!-- generated: for-styles TimeRangeInput -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="time-range-input"]` |  | always | The frame. Family `field`. |
| `control` | `[data-livery="time-range-input.control"]` | `root` | always | What is pressed to open it. It fills the frame. Acts by keyboard and pointer. |
| `value` | `[data-livery="time-range-input.value"]` | `control` | `value` | Says the value in words: “Last 24 hours”, “Mar 1 – 7, 2026”. |
| `placeholder` | `[data-livery="time-range-input.placeholder"]` | `control` | no `value` | Stands there without a value. |
| `icon` | `[data-livery="time-range-input.icon"]` | `control` | always | A calendar. |
| `popup` | `[data-livery="time-range-input.popup"]` | `document` | it is open | Holds the ready choices and what is needed for a range of one's own. Family `overlay`. |
| `choices` | `[data-livery="time-range-input.choices"]` | `document` | it is open and has choices | Holds the ready choices. |
| `option` | `[data-livery="time-range-input.option"]` | `document` | it is open and has choices, one for each entry | One ready choice. Family `option`. Acts by keyboard and pointer. |
| `own` | `[data-livery="time-range-input.own"]` | `document` | it is open | Holds what is needed for a range of one's own. |
| `bound` | `[data-livery="time-range-input.bound"]` | `document` | it is open, one for each entry | One of the two ends: its name and its pieces. |
| `name` | `[data-livery="time-range-input.name"]` | `document` | it is open, one for each entry | Names the end. |
| `frame` | `[data-livery="time-range-input.frame"]` | `document` | it is open, one for each entry | Holds the pieces of one end, with the time zone. Family `field`. |
| `segment` | `[data-livery="time-range-input.segment"]` | `document` | it is open, one for each entry | One piece: the year, the month, the day, the hour, the minute, or the half of the day. Family `segment`. Acts by in a line. |
| `zone` | `[data-livery="time-range-input.zone"]` | `document` | it is open, one for each entry | Names the time zone, as short as the language has it. |
| `calendar` | `[data-livery="time-range-input.calendar"]` | `document` | it is open | The calendar with everything that belongs to it. |
| `head` | `[data-livery="time-range-input.head"]` | `document` | it is open | Its first line: the month, and one back or on. |
| `month` | `[data-livery="time-range-input.month"]` | `document` | it is open | Names the month. |
| `grid` | `[data-livery="time-range-input.grid"]` | `document` | it is open | The table of days. |
| `weekday` | `[data-livery="time-range-input.weekday"]` | `document` | it is open, one for each entry | The name of a day of the week, above its column. |
| `day` | `[data-livery="time-range-input.day"]` | `document` | it is open, one for each entry | One day. The days of other months keep their place and cannot be chosen. Not seen when it belongs to another month. Family `day`. Acts by keyboard and pointer. |
| `error` | `[data-livery="time-range-input.error"]` | `document` | a range was applied that cannot be | Says what is wrong with the two ends. |
| `actions` | `[data-livery="time-range-input.actions"]` | `document` | it is open | Holds the buttons below the calendar. |

| Drawn by the base | What it is |
| --- | --- |
| `[data-livery="time-range-input.option"][data-selected]::before` | The bar beside the chosen range. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-disabled]` | `disabled` | It cannot be used. | visible |
| `day` | `[data-disabled]` | it is before `min` or after `max` | The day cannot be chosen. | visible |
| `root` | `[data-readonly]` | `readOnly` | It cannot be changed. | visible |
| `root` | `[data-required]` | it stands in a `Field` with `required` | It has to be filled in. | free |
| `root` | `[data-invalid]` | it stands in a `Field` with an `error` | Its value was not accepted. | visible |
| `root` | `[data-open]` | it is open | The choices are in view. | free |
| `option` | `[data-selected]` | it is the value | The choice is the value. | clear |
| `segment` | `[data-empty]` | there is no value, or a piece of it was deleted | Nothing has been entered for this piece. It shows what belongs there. | free |
| `day` | `[data-today]` | it is the day of now | It is today. | visible |
| `day` | `[data-outside]` | the first or last week has days of another month | It belongs to the month before or after. | visible |
| `day` | `[data-within]` | it is one of the days from the first end to the second | The day belongs to the range. | visible |
| `day` | `[data-start]` | the first end is on it | The day on which the range begins. | visible |
| `day` | `[data-end]` | the second end is on it | The day on which the range ends. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `popup`, `error` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `option` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `popup`, `error` | `data-ending-style` |
| [change](../spec/motion.md#moments) | `value` | `data-changing` |
| [hover](../spec/motion.md#moments) | `root`, `option`, `day` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `root`, `option`, `day` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `root`, `option`, `segment`, `day` | `:focus-visible` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `TimeRangeInput.choose` | Choose a time | 选择时间范围 | Stands there without a value, when there is no `placeholder`. |
| `TimeRangeInput.last` | Last {duration} | 最近 {duration} | Says a length: “Last 24 hours”. |
| `TimeRangeInput.popup` | Time range | 时间范围 | The name of what opens. |
| `TimeRangeInput.choices` | Usual ranges | 常用范围 | The name of the ready choices. It is spoken, not shown. |
| `TimeRangeInput.own` | Own range | 自定义范围 | The name of the range of one's own. It is spoken, not shown. |
| `TimeRangeInput.from` | From | 开始 | Names the first end. |
| `TimeRangeInput.to` | To | 结束 | Names the second end. |
| `TimeRangeInput.previous` | Previous month | 上个月 | The button that goes one month back. |
| `TimeRangeInput.next` | Next month | 下个月 | The button that goes one month on. |
| `TimeRangeInput.apply` | Apply | 应用 | The button that takes the two ends. |
| `TimeRangeInput.clear` | Clear | 清除 | The button that takes the value away. |
| `TimeRangeInput.incomplete` | Fill in both ends. | 请填写完整的开始和结束时间。 | Said when a piece of an end is missing. |
| `TimeRangeInput.order` | The end has to be after the start. | 结束时间必须晚于开始时间。 | Said when the second end is not after the first. |
| `TimeRangeInput.early` | It cannot begin before {min}. | 开始时间不能早于 {min}。 | Said when the range begins before `min`. |
| `TimeRangeInput.late` | It cannot end after {max}. | 结束时间不能晚于 {max}。 | Said when the range ends after `max`. |

<!-- /generated -->

- The frame is as wide as the words of the value, not as the form. A style does not stretch it.
- The choices stand beside the rest, and above it where there is no room. That is decided by the width of the popup, not of the window.
- `within` holds for the two ends as well. A range of one day has `start` and `end` on the same day.
