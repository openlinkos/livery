# LiveIndicator

Says whether a page that changes by itself still does.

## When to use

- On a page whose numbers, rows or charts change without a person doing something, so that they know whether to trust them.
- Once for the page, in its head. All that the page shows comes over the same connection.

## When not to use

| Instead of a live indicator for | Use |
| --- | --- |
| The condition of a machine or a service | `StatusBadge` |
| Data that could not be loaded at all | `EmptyState` with the reason `failed` |
| Data that is loaded when a person asks | A `Time` that says when it was, and a `Button` |
| Work that goes on | `Progress` |

## Examples

The page knows its connection.

```tsx
function Connection({
  connected,
  connecting,
  lastData,
  connect,
}: {
  connected: boolean;
  connecting: boolean;
  lastData: string;
  connect: () => void;
}) {
  return (
    <LiveIndicator stale={!connected} busy={connecting} since={lastData} onRetry={connect} />
  );
}
```

The connection is lost, and what is on the page stays there.

```tsx
<LiveIndicator stale since="2026-03-01T14:02:00Z" onRetry={connect} />
```

## Props

<!-- generated: props LiveIndicator -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `stale` | boolean | `false` | The connection is lost, and what is shown may be out of date. Set it after a few seconds, not for every short gap. |
| `busy` | boolean | `false` | The page is connecting, for the first time or again. |
| `since` | string |  | When the last data came, as `2026-03-01T14:02:00Z`. Shown while the page is `stale`, in the zone of the reader. |
| `onRetry` | `() => void` |  | Called when a person wants to connect again. Without this it has no button for that. Give it also when the page tries by itself. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

It brings its own words. There is nothing to write but the time.

- `since` is when the last data came, not when the page noticed that none came.

## States

| State | What the project gives | What the page does |
| --- | --- | --- |
| Connecting for the first time | `busy` | Shows a `Skeleton` where the data will be. |
| Live | Nothing | Changes by itself. |
| Lost | `stale` and `since` | Keeps the old values and marks them with `stale` where the component has it. |
| Connecting again | `stale` and `busy` | The same. |

A gap of one or two seconds is normal. If the sign changes each time, nobody looks at it any more. Wait about five seconds before it is `stale`, and try again by yourself with longer and longer pauses.

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to “Connect again”, while it is there. |

## Accessibility

- When the condition changes, its words are read in their turn. New data is not read.
- The condition is said in words, not by the colour or the icon alone.
- Nothing in it moves by itself for longer than it takes to connect.
- When the page is live again and the focus was on the button, the focus stays at the sign.

## Do and do not

- Do keep the old values on the page when the connection is lost. They are better than none.
- Do say it once for the page, not at each card.
- Do not use it as decoration on a page that does not change by itself.

```tsx wrong
<>
  <LiveIndicator />
  <Callout status="danger">The connection is lost.</Callout>
</>
```

```tsx
<LiveIndicator stale since="2026-03-01T14:02:00Z" busy onRetry={connect} />
```

## For styles

<!-- generated: for-styles LiveIndicator -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="live-indicator"]` |  | always | Holds the sign and its button, in one line. |
| `condition` | `[data-livery="live-indicator.condition"]` | `root` | always | Holds the sign and its words. Read out when they change. |
| `mark` | `[data-livery="live-indicator.mark"]` | `condition` | always | Holds the icon. |
| `label` | `[data-livery="live-indicator.label"]` | `condition` | always | Says how it is. |
| `time` | `[data-livery="live-indicator.time"]` | `root` | `stale` and `since` | Says when the last data came: words with a `Time`. Not read out by itself. |
| `actions` | `[data-livery="live-indicator.actions"]` | `root` | `stale` and `onRetry` | Holds the button that connects again. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-live]` | no `stale` and no `busy` | The page changes by itself. | by `label` |
| `root` | `[data-stale]` | `stale` | What is shown may be out of date. | by `label` |
| `root` | `[data-busy]` | `busy` | The page is connecting. | by `label` |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [change](../spec/motion.md#moments) | `condition` | `data-changing` |
| [load](../spec/motion.md#moments) | `mark` | `data-busy`, or the part that says so |
| [live](../spec/motion.md#moments) | `mark` | `data-live` |
| [stale](../spec/motion.md#moments) | `mark` | `data-stale` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `LiveIndicator.live` | Live | 实时更新 | The page changes by itself. |
| `LiveIndicator.stale` | Not live | 已停止更新 | The connection is lost. |
| `LiveIndicator.connecting` | Connecting | 正在连接 | The page is connecting. |
| `LiveIndicator.since` | Last data: {time} | 最近数据：{time} | Stands after the words, also while the page is connecting again. |
| `LiveIndicator.retry` | Connect again | 重新连接 | The button that connects again. |

<!-- /generated -->

- Do not let the sign pulse while the page is live. It would move for as long as the page is open (WCAG 2.2.2).
