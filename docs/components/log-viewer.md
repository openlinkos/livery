# LogViewer

Shows thousands of lines that keep coming, and follows the end.

## When to use

- People read what a program wrote, line by line: a service, a job, a build.
- The lines keep coming, or there are too many for a page.

## When not to use

| Instead of a log viewer for | Use |
| --- | --- |
| What people and systems did to an object | `Timeline` |
| Records that people sort and compare | `Table` |
| A short output to copy | `CodeBlock` |
| A shell to type into, or the output of a program that draws on the screen | `Terminal` |

## Examples

A live log. New lines go to the end of the list, and old ones are dropped at the start, so that a page that stays open does not grow for ever.

```tsx
import { type LogLine, LogViewer } from "@openlinkos/livery";
import { useEffect, useState } from "react";

const most = 50_000;

export function ServiceLog({ service }: { service: string }) {
  const [lines, setLines] = useState<readonly LogLine[]>([]);
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    const source = new EventSource(`/services/${service}/log`);
    source.onopen = () => setConnected(true);
    source.onmessage = ({ data }) => {
      const line: LogLine = JSON.parse(data);
      setLines((lines) => [...lines, line].slice(-most));
    };
    return () => source.close();
  }, [service]);
  return <LogViewer label={`Log of ${service}`} lines={lines} live busy={!connected} />;
}
```

A finished job. It starts at the first line.

```tsx
<LogViewer
  label="Log of the backup"
  lines={[
    { id: "1", at: "2026-05-04T02:00:00Z", text: "dump of db-primary started" },
    { id: "2", at: "2026-05-04T02:01:03Z", text: "4.2 GB written", status: "success" },
  ]}
/>
```

A job that failed. What went wrong is at the end, so the log opens there.

```tsx
<LogViewer
  label="Log of the run"
  startAt="last"
  lines={[
    { id: "1", at: "2026-05-04T02:00:00Z", text: "restarting 48 machines, 4 at a time" },
    { id: "2", at: "2026-05-04T02:11:40Z", text: "bus-07 did not come back", status: "danger" },
  ]}
/>
```

Earlier lines from a server, fetched when a person scrolls up to the first one.

```tsx
interface HistoryProps {
  lines: readonly { id: string; text: string }[];
  hasEarlier: boolean;
  fetching: boolean;
  fetchEarlier: () => void;
}

function History({ lines, hasEarlier, fetching, fetchEarlier }: HistoryProps) {
  return (
    <LogViewer
      label="Log of the last week"
      lines={lines}
      live
      busy={fetching}
      onLoadMore={hasEarlier ? fetchEarlier : undefined}
    />
  );
}
```

## Props

<!-- generated: props LogViewer -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | Whose lines they are: “Log of api-gateway”. It is spoken, not shown. |
| `lines` | list of entries, see below | **required** | The lines, the oldest first. New ones go to the end. Those at the start may be dropped to save memory, and what a person reads stays in place. |
| `live` | boolean | `false` | More lines are coming. It starts at the end and follows it until a person scrolls away. Without this it opens where `startAt` says. |
| `startAt` | `"first"` \| `"last"` | `"first"` | Where it opens when it is not `live`.<br>`first`: At the first line: what came first is the reason for the rest.<br>`last`: At the last line: a run that has ended, where the failure is. |
| `onLoadMore` | `() => void` |  | Called when the first line comes into view and there may be earlier ones. Put them before the others. Leave it out when there are none. |
| `busy` | boolean | `false` | The first lines are on their way, or earlier ones. |
| `error` | text |  | Why there are no lines, or no new ones. The lines that are there stay. |
| `onRetry` | `() => void` |  | Called when a person wants to try again after an error. |
| `empty` | content |  | Says why there is nothing, when there is nothing. |
| `actions` | content |  | Buttons that belong to the log, such as one that saves it as a file. |

Each entry of `lines`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Stays with the line, also when others come before it or are dropped. |
| `text` | string | **required** | What it says. Codes for colours in a terminal are taken out. It may have line breaks. |
| `at` | string |  | When it was written, as an ISO 8601 date with time. |
| `status` | `"neutral"` \| `"info"` \| `"success"` \| `"warning"` \| `"danger"` | `"neutral"` | How bad it is: an error is `danger`.<br>`neutral`: Nothing to judge: off, paused, unknown, not started.<br>`info`: Under way, or worth knowing. Nothing has to be done.<br>`success`: As it should be: up, passed, finished.<br>`warning`: It works, and somebody should look at it before it stops working.<br>`danger`: It is broken, failed or refused. |
| `source` | string |  | What wrote it, when several do. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

`LogLine` is the type of an entry of `lines`. The `id` has to stay with its line: by it the viewer knows what a person was reading. The place in the list is no `id`.

When lines come faster than people read, collect them and set the list some times a second, not at each line.

## Content

- Give the moment in `at`, apart from the text. The viewer writes it in the way of the person's language and in the reader's time zone. The whole date shows when one points at it.
- Give the status only for what is worth a look. When every line has a mark, none stands out.
- Give the text as the program wrote it. Codes for colours are taken out. A progress bar that writes over itself shows its last state.
- `source` is for logs of several programs in one list.

## States

- At the end, a `live` log follows new lines. Scrolling up stops that, and a button says how many lines have come since.
- What a person reads stays where it is when lines are added or dropped, at either end.
- With `busy` and no lines there are placeholders. With lines there is a note above the first one.
- An `error` stands above the lines and leaves them there.
- With `empty` say what has to happen before there are lines.

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Goes through the tools, then to the lines. |
| Arrow keys, Page Up, Page Down in the lines | Scroll. |
| Home, End in the lines | Go to the first or the last line. |
| Ctrl or ⌘ and F | Goes to the field to find something, from anywhere in the viewer. |
| Enter in the field | Goes to the next line that was found. |
| Shift and Enter in the field | Goes to the one before. |
| Escape in the field | Empties it. |

## Accessibility

- The lines are a log with a name. New ones are not read out: a program writes faster than anyone can listen. The button to the end says how many have come.
- The status is a word for screen readers and an icon for everyone, not a colour alone.
- Only the lines in view are in the page. Therefore the search of the browser finds nothing, and the viewer has its own.
- “Copy all lines” gives all of them with time and source, for reading elsewhere.

## Do and do not

- Do set `live` only while lines can still come. A finished log starts at its beginning.
- Do limit how many lines the page keeps.
- Do put filters by status or source into a `FilterBar` above, and give the lines that are left.
- Do not turn the order around. The newest line is the last one, as in every terminal.
- Do not put secrets into a log. Take them out where it is written.

The place in the list is no name for a line. When old lines are dropped, every line gets the name of another, and what a person reads runs away:

```tsx wrong
function Log({ texts }: { texts: readonly string[] }) {
  const lines = texts.map((text, index) => ({ id: String(index), text }));
  return <LogViewer label="Log of api" lines={lines} live />;
}
```

```tsx
function Log({ entries }: { entries: readonly { offset: number; text: string }[] }) {
  const lines = entries.map(({ offset, text }) => ({ id: String(offset), text }));
  return <LogViewer label="Log of api" lines={lines} live />;
}
```

## For styles

<!-- generated: for-styles LogViewer -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="log-viewer"]` |  | always | The log with its tools. |
| `tools` | `[data-livery="log-viewer.tools"]` | `root` | always | The line above the lines. |
| `find` | `[data-livery="log-viewer.find"]` | `tools` | always | Holds the field to find something in the lines. |
| `found` | `[data-livery="log-viewer.found"]` | `tools` | a person types something to find | Says how many lines were found, and holds the buttons from one to the next. |
| `actions` | `[data-livery="log-viewer.actions"]` | `tools` | always | Holds the button that copies, and what the project adds. |
| `problem` | `[data-livery="log-viewer.problem"]` | `root` | `error` | Says that something went wrong: a `Callout` above the lines, or an `EmptyState` in their place. |
| `scroll` | `[data-livery="log-viewer.scroll"]` | `root` | always | Holds the lines and scrolls. Acts by keyboard and pointer. |
| `earlier` | `[data-livery="log-viewer.earlier"]` | `scroll` | `busy` and `lines` | Says that earlier lines are on their way. |
| `line` | `[data-livery="log-viewer.line"]` | `scroll` | `lines`, one for each entry | One line. |
| `mark` | `[data-livery="log-viewer.mark"]` | `line` | the line has a `status` other than `neutral`, one for each entry | Says by its form how bad the line is. |
| `time` | `[data-livery="log-viewer.time"]` | `line` | the line has an `at`, one for each entry | When it was written, to the thousandth of a second. |
| `source` | `[data-livery="log-viewer.source"]` | `line` | the line has a `source`, one for each entry | What wrote it. |
| `text` | `[data-livery="log-viewer.text"]` | `line` | `lines`, one for each entry | What it says. |
| `match` | `[data-livery="log-viewer.match"]` | `text` | a person finds something, one for each entry | A piece of the text that a person is looking for. |
| `loading` | `[data-livery="log-viewer.loading"]` | `scroll` | `busy` and no `lines` and no `error` | Holds the `Skeleton` while the first lines are loaded. |
| `jump` | `[data-livery="log-viewer.jump"]` | `root` | a person is not at the end | Holds the button that leads to the end. It lies over the last lines. |

| On | Choice |
| --- | --- |
| `root` | `[data-start-at="first"]` `[data-start-at="last"]` |
| `line` | `[data-status="neutral"]` `[data-status="info"]` `[data-status="success"]` `[data-status="warning"]` `[data-status="danger"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-live]` | `live` | More lines are coming. | visible |
| `line` | `[data-highlighted]` | a person finds something | It is the line that was found last. | clear |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `problem`, `jump`, `found` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `problem`, `jump`, `found` | `data-ending-style` |
| [arrive](../spec/motion.md#moments) | `line` | `data-arriving` beside `data-entering` |
| [live](../spec/motion.md#moments) | `root` | `data-live` |

Movement: Lines that come faster than ten at a time do not move, and neither does what is scrolled into view.

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `LogViewer.find` | Find in the lines | 在日志中查找 | Name of the field to find something. |
| `LogViewer.found` | {current} of {count} lines | 第 {current} 行，共 {count} 行匹配 | Which of the lines that were found is marked. |
| `LogViewer.noMatch` | Nothing found | 未找到 | No line was found. |
| `LogViewer.previous` | Previous match | 上一个匹配 | The button to the line found before. |
| `LogViewer.next` | Next match | 下一个匹配 | The button to the line found next. |
| `LogViewer.copy` | Copy all lines | 复制全部行 | The button that copies all lines. |
| `LogViewer.toEnd` | Go to the end | 跳到末尾 | The button that leads to the end. |
| `LogViewer.newLines` | New lines: {count} | 新增 {count} 行 | The same button, when lines have come that a person has not seen. |
| `LogViewer.earlier` | Loading earlier lines | 正在加载更早的日志 | Earlier lines are on their way. |
| `LogViewer.loading` | Loading | 正在加载 | Said while the first lines are on their way. |
| `LogViewer.nothing` | No lines yet | 暂无日志 | There are no lines. |
| `LogViewer.info` | Info | 信息 | Said before a line with the status info. |
| `LogViewer.success` | Success | 成功 | Said before a line with the status success. |
| `LogViewer.warning` | Warning | 警告 | Said before a line with the status warning. |
| `LogViewer.danger` | Error | 错误 | Said before a line with the status danger. |

<!-- /generated -->

- Lines can have any height, they are measured. Do not put a margin on `line`: use padding, margins are not measured.
- `scroll` needs a limit to its height, or all lines are drawn. While `live` the height is fixed, so that what stands below does not move.
- `scroll` has `overflow-anchor: none`, because the component keeps the place itself.
- `jump` lies over the end of `scroll` in the same place of the grid. It needs a ground of its own.
- `highlighted` stands over the look of a status, and `match` over both.
