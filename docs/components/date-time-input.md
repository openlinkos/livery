# DateTimeInput

Takes a day, or a day and a time.

## When to use

- For one moment: when a maintenance starts, when a key expires, until when somebody is on leave.
- For one day: a birthday, a due date.

## When not to use

| Instead of a date input for | Use |
| --- | --- |
| A stretch of time, such as the last 24 hours | `TimeRangeInput` |
| A moment that is only shown | `Time` |
| A choice of a few, such as “in 30 days” | `Select`, or `RadioGroup` |
| A length of time, such as a timeout | `NumberInput` with a unit |

## Examples

It gives a moment in UTC, and shows it on the clock of the reader.

```tsx
function Starts({ at, change }: { at: string; change: (at: string) => void }) {
  return (
    <Field label="Starts" required>
      <DateTimeInput value={at} onValueChange={change} />
    </Field>
  );
}
```

A day has no time and no time zone. With `clearable` it can be taken back, and `onValueChange` gives `null`.

```tsx
<Field label="Expires" help="Leave it empty for a key that does not expire.">
  <DateTimeInput clearable type="day" name="expires" min="2026-03-01" />
</Field>
```

## Props

<!-- generated: props DateTimeInput -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `value` | string or `null` |  | The moment or the day, when the project keeps it. `null` when there is none. A moment may be given with any offset, and is shown in the time zone of the reader. |
| `defaultValue` | string or `null` |  | The value at the start, when the input keeps it itself. |
| `onValueChange` | `(value: string \| null) => void` |  | Called with a moment in UTC, “2026-03-01T08:00:00Z”, or with a day, “2026-03-01”. When it is `clearable`, with `null` while a piece of it is missing. Every digit that makes a day or a moment is a change: whoever types “30” has given the third for a moment. |
| `clearable` | boolean | `false` | It can be emptied again, and `onValueChange` then gives `null`. Without it `onValueChange` only gives values, so a project that always has one can keep it as it is. When a person empties the input all the same and leaves it, the value of the project comes back. |
| `type` | `"moment"` \| `"day"` | `"moment"` | What is asked for.<br>`moment`: A day and a time, in the time zone of the reader.<br>`day`: A day, which is the same day in every time zone. |
| `min` | string |  | The first moment or day that is accepted, written like the value. |
| `max` | string |  | The last moment or day that is accepted, written like the value. A day is accepted to its end. |
| `label` | text |  | Its name when it does not stand in a `Field`. It is spoken, not shown. |
| `name` | string |  | Its name in the data of a form. |
| `disabled` | boolean | `false` | It cannot be used now, and is not sent with a form. |
| `readOnly` | boolean | `false` | It can be read and focused, and not changed. |

`ref` gives the part `segment`, an `HTMLSpanElement`.

<!-- /generated -->

## Content

- The label asks for what the moment means: “Starts”, “Expires”. Not “Date”.
- The order of day and month, the signs between them and the clock with 12 or 24 hours come from the language. Do not explain them in `help`.
- Say in `help` what an empty one means.

## States

| State | What the project does |
| --- | --- |
| Empty | Gives `null` for the value. Every piece shows the letters of what belongs there. |
| Entered in part | Nothing. With `clearable` it gives `null` until the last piece is there. Without, it gives nothing, and shows the last value again when a person leaves it. |
| A value with seconds | It shows no seconds. They are kept until a person changes something, and are then 0. |
| An hour that comes twice, when the clocks go back | A value in the second of the two stays there. Whoever types such a time gets the first. Where the second matters, use UTC in `LiveryProvider`. |
| Before `min` or after `max` | It looks wrong, and still gives the value. The project says in the `error` of the field what is allowed. |
| Not accepted | The `Field` has an `error`. |
| `disabled` | Say beside it why, when that is not obvious. |
| `readOnly` | The value can be read, piece by piece. There is no button for the calendar. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves through the pieces, then to the button for the calendar. |
| Left, Right | Move from piece to piece. |
| Digits | Fill in a piece, and go on with the next when it is full. |
| Up, Down | One more or one less in this piece. |
| Backspace | Deletes the last digit of the piece. |
| Alt with Down | Opens the calendar. |
| Paste | Takes a day or a moment that is written as “2026-03-01”, “2026-03-01 08:00” or “2026-03-01T08:00:00Z”. A day leaves the time as it is. |

In the calendar:

| Key | What it does |
| --- | --- |
| Arrows | The day before and after, the same day a week earlier and later. |
| Page Up, Page Down | The month before and after. With Shift the year. |
| Home, End | The first and the last day of the month. |
| Enter, Space | Takes the day. |
| Escape | Closes the calendar, and changes nothing. |

## Accessibility

- To assistive technology it is a group with the name of the field. Every piece is a number that can be raised and lowered: “month, Starts, 3 – March”.
- The time zone belongs to the description of the group.
- After a day was chosen in the calendar, the focus is on the hour, because the time comes next. For a day alone it is back at the button.
- A person never has to use the calendar. Everything can be typed.

## Do and do not

- Do use `type="day"` for what is a day everywhere, such as a birthday. As a moment it would be another day elsewhere.
- Do give `min` and `max` when something is out of the question. The calendar then does not offer it.
- Do not ask for a moment where people think in lengths: “for 2 hours” is easier than an end.

```tsx wrong
<DateTimeInput value={new Date()} format="dd.MM.yyyy" showTime />
```

```tsx
<DateTimeInput label="Starts" defaultValue="2026-03-01T08:00:00Z" />
```

## For styles

<!-- generated: for-styles DateTimeInput -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="date-time-input"]` |  | always | The frame. Pressing it leads to the control. Family `field`. |
| `control` | `[data-livery="date-time-input.control"]` | `root` | always | Holds the pieces of the value, in the order and with the signs between them that the language has, and the time zone. |
| `segment` | `[data-livery="date-time-input.segment"]` | `control` | always, one for each entry | One piece: the year, the month, the day, the hour, the minute, or the half of the day. Family `segment`. Acts by in a line. |
| `zone` | `[data-livery="date-time-input.zone"]` | `control` | `type="moment"` | Names the time zone, as short as the language has it. |
| `popup` | `[data-livery="date-time-input.popup"]` | `document` | it is open | Holds the calendar and the buttons below it. Family `overlay`. |
| `calendar` | `[data-livery="date-time-input.calendar"]` | `document` | it is open | The calendar with everything that belongs to it. |
| `head` | `[data-livery="date-time-input.head"]` | `document` | it is open | Its first line: the month, and one back or on. |
| `month` | `[data-livery="date-time-input.month"]` | `document` | it is open | Names the month. |
| `grid` | `[data-livery="date-time-input.grid"]` | `document` | it is open | The table of days. |
| `weekday` | `[data-livery="date-time-input.weekday"]` | `document` | it is open, one for each entry | The name of a day of the week, above its column. |
| `day` | `[data-livery="date-time-input.day"]` | `document` | it is open, one for each entry | One day. The days of other months keep their place and cannot be chosen. Not seen when it belongs to another month. Family `day`. Acts by keyboard and pointer. |
| `actions` | `[data-livery="date-time-input.actions"]` | `document` | it is open | Holds the buttons for now or today, unless that is outside the limits, and for no value. |

| On | Choice |
| --- | --- |
| `root` | `[data-type="moment"]` `[data-type="day"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-disabled]` | `disabled` | It cannot be used. | visible |
| `day` | `[data-disabled]` | it is before `min` or after `max` | The day cannot be chosen. | visible |
| `root` | `[data-readonly]` | `readOnly` | It cannot be changed. | visible |
| `root` | `[data-required]` | it stands in a `Field` with `required` | It has to be filled in. | free |
| `root` | `[data-invalid]` | it stands in a `Field` with an `error`, or the value is before `min` or after `max` | Its value was not accepted. | visible |
| `root` | `[data-open]` | it is open | The calendar is open. | free |
| `day` | `[data-selected]` | it is the day of the value | The day is the value. | clear |
| `segment` | `[data-empty]` | there is no value, or a piece of it was deleted | Nothing has been entered for this piece. It shows what belongs there. | free |
| `day` | `[data-today]` | it is the day of now | It is today. | visible |
| `day` | `[data-outside]` | the first or last week has days of another month | It belongs to the month before or after. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `popup` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `month` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `popup` | `data-ending-style` |
| [select](../spec/motion.md#moments) | `day` | `data-selecting`, with the place and the size of the other one as for `resize` |
| [hover](../spec/motion.md#moments) | `day` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `day` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `segment`, `day` | `:focus-visible` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `DateTimeInput.open` | Choose a day | 选择日期 | The button that opens the calendar, and the name of what it opens. |
| `DateTimeInput.previous` | Previous month | 上个月 | The button that goes one month back. |
| `DateTimeInput.next` | Next month | 下个月 | The button that goes one month on. |
| `DateTimeInput.now` | Now | 现在 | The button that takes this moment. |
| `DateTimeInput.today` | Today | 今天 | The button that takes today. |
| `DateTimeInput.clear` | Clear | 清除 | The button that takes the value away. |

<!-- /generated -->

- It is as wide as its pieces, not as the form. A style does not stretch it.
- A piece that has the focus has to be easy to find among the others. The frame shows the focus as well.
- A day can be today and chosen at once, so the two need different means.
- The days of other months are in the table and take their room. Without a style they cannot be seen.
