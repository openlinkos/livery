# Progress

How far some work is.

## When to use

- For work that takes more than a few seconds and says how far it is: an upload, a backup, a migration.
- When it is known that the end will be known soon, such as while files are being counted.

## When not to use

| Instead of a progress for | Use |
| --- | --- |
| A page or a list that is being loaded | `busy` of that component, or `Skeleton` |
| A button whose work has started | `busy` of the `Button` |
| Work of which nobody ever knows how far it is | `StatusBadge`, and `Time` for since when |
| How much of a limit is used | `Meter` |
| Steps that are done one after the other | `Timeline` |

## Examples

```tsx
<Progress
  label="Backup of db-primary"
  value={38.4e9}
  max={64e9}
  measure="bytes"
  description="About 2 minutes left"
/>
```

With things that can be counted, `unit` says what they are.

```tsx
<Progress label="Import" value={3} max={12} unit="files" description="customers.csv" />
```

`null` says that it goes on, and that it is not known yet how far it is.

```tsx
<Progress label="Import" value={null} description="Counting files" />
```

## Props

<!-- generated: props Progress -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | The work, as a person would name it: “Backup of db-primary”. No colon. |
| `value` | number or `null` | **required** | How much is done. `null` while it is not known how much there is to do, such as when files are still being counted. |
| `max` | number |  | What the value can reach. Left out, the value is a share of a hundred, and written as a percentage. |
| `measure` | `"number"` \| `"percent"` \| `"money"` \| `"bytes"` \| `"seconds"` | `"number"` | What is measured. It decides how the figures are written, so give them as they are and do not round or convert them.<br>`number`: A plain number, with the `unit` when it has one.<br>`percent`: A share of a hundred, from 0 to 100.<br>`money`: An amount of money, with the code of its currency as the `unit`: “EUR”.<br>`bytes`: An amount of data, in bytes. Written in kB, MB, GB and so on, a thousand of each to the next.<br>`seconds`: A length of time, in seconds. Written in milliseconds, seconds, minutes, hours or days. |
| `unit` | text |  | What a plain number counts, as short as it is usually written: “ms”, “requests”. For `money` the currency, as its code of three letters: “EUR”. The other measures have their own unit. |
| `status` | `"neutral"` \| `"info"` \| `"success"` \| `"warning"` \| `"danger"` |  | What the project makes of it. Left out, it is just a figure.<br>`neutral`: Nothing to judge: off, paused, unknown, not started.<br>`info`: Under way, or worth knowing. Nothing has to be done.<br>`success`: As it should be: up, passed, finished.<br>`warning`: It works, and somebody should look at it before it stops working.<br>`danger`: It is broken, failed or refused. |
| `labelPosition` | `"above"` \| `"hidden"` | `"above"` | Where the label is.<br>`above`: The label stands above the track, with the figure at the end of the line.<br>`hidden`: The label is only spoken, because something beside it says the same: the head of a column. The figure stands beside the track. |
| `description` | text |  | The step it is at, or what is left: “Copying tables”, “About 2 minutes left”. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

- `label` names the work, not the state: “Backup of db-primary”, not “Backing up…”.
- `description` says the step, or what is left. Say how long it still takes only when that is a good guess.
- Give what can be counted instead of a percentage: “3 of 12 files” says more than “25%”.

## States

| State | What the project does |
| --- | --- |
| Not known yet | `value` is `null`. |
| Under way | `value`, and `max` when it is not a percentage. |
| Failed | `status="danger"`, the value where it stopped, and the reason in `description`. A button to try again stands beside it. |
| Finished | The value reaches `max`. Then the project shows the result in its place. |

## Keyboard

It cannot be reached with the keyboard. A button to stop the work stands beside it.

## Accessibility

- It has the role `progressbar`, with the name, the figures and the text that is shown.
- A screen reader leaves out what is inside, so everything that is shown is also in its value or its description.
- While it is not known how far it is, it says “Under way”, and the track has stripes. They stand still for people who want less movement.
- The end is not announced. Say it with `toast` when the person may be elsewhere on the page.

## Do and do not

- Do never go back. When there turns out to be more to do, raise `max`.
- Do not keep it at 99 % for minutes. Give `null` when the end is not known.
- Do not use it for a page that is loaded. The old content stays, or a skeleton stands in its place.

```tsx wrong
<Progress label="Uploading… 25 %" percentage={0.25} animated />
```

```tsx
<Progress label="Upload of backup.tar" value={25} />
```

## For styles

<!-- generated: for-styles Progress -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="progress"]` |  | always | The whole of it, named by the label. |
| `label` | `[data-livery="progress.label"]` | `root` | `labelPosition="above"` | Holds the label. |
| `value` | `[data-livery="progress.value"]` | `root` | always | How much is done, and of how much. In words while it is not known. |
| `mark` | `[data-livery="progress.mark"]` | `value` | `status` and `value` | Holds the icon of the status, before the figure. |
| `track` | `[data-livery="progress.track"]` | `root` | always | The whole length. |
| `description` | `[data-livery="progress.description"]` | `root` | `description` | Holds the description. |
| `fill` | `[data-livery="progress.fill"]` | `track` | some of it is done, or it is not known how much | How much is done. |

| On | Choice |
| --- | --- |
| `root` | `[data-measure="number"]` `[data-measure="percent"]` `[data-measure="money"]` `[data-measure="bytes"]` `[data-measure="seconds"]` |
| `root` | `[data-status="neutral"]` `[data-status="info"]` `[data-status="success"]` `[data-status="warning"]` `[data-status="danger"]` |
| `root` | `[data-label-position="above"]` `[data-label-position="hidden"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-indeterminate]` | no `value` | It is not known how much there is to do. | visible |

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
| [load](../spec/motion.md#moments) | `fill` | `data-busy`, or the part that says so |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Progress.of` | {value} of {max} | {value} / {max} | The figure with what it can reach. |
| `Progress.neutral` | Not judged | 未评估 | The status neutral, in words. |
| `Progress.info` | Note | 提示 | The status info. |
| `Progress.success` | Good | 正常 | The status success. |
| `Progress.warning` | Needs attention | 需要关注 | The status warning. |
| `Progress.danger` | Problem | 异常 | The status danger. |
| `Progress.indeterminate` | Under way | 进行中 | Instead of the figure while it is not known how much there is to do. |

<!-- /generated -->

- In the state `indeterminate` the fill takes the whole track. It must not look like a part of it, also without movement.
- With the label hidden, the figure stands beside the track. Give it the same width in every row, so that the tracks of a column can be compared.
