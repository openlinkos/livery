# Timeline

Shows what happened, one entry after the other.

## When to use

- The history of one object: who changed what, and when.
- What happened while a person was away: messages, alerts, the work of agents.
- The steps of long work: which are done, which one is under way.

## When not to use

| Instead of a timeline for | Use |
| --- | --- |
| Lines that a program wrote | `LogViewer` |
| Entries that are filtered, sorted or compared, such as an audit log | `Table` |
| The answer to something that the person just did | `Toasts` |
| Pages to go through one after the other | A `Button` on each that leads on |

## Examples

```tsx
<Timeline
  items={[
    {
      id: "2",
      label: "Restart failed",
      at: "2026-03-01T14:05:00Z",
      by: { label: "deploy-bot", kind: "agent" },
      status: "danger",
      description: "The port 8080 is in use.",
    },
    {
      id: "1",
      label: "Created",
      at: "2026-02-19T16:41:00Z",
      by: { label: "Ada Lin" },
    },
  ]}
/>
```

The steps of a piece of work stand in the order in which they are done. A step that is still to come has no time and no status.

```tsx
<Timeline
  items={[
    { id: "build", label: "Built", status: "success", at: "2026-03-01T13:50:00Z" },
    { id: "deploy", label: "Being deployed", status: "info", at: "2026-03-01T13:58:00Z" },
    { id: "check", label: "Not checked yet" },
  ]}
/>
```

Every page loads the newest first, and a button brings more:

```tsx
function History() {
  const [items, setItems] = useState([{ id: "2", label: "Restarted" }]);
  const older = [{ id: "1", label: "Created" }];
  return (
    <>
      <Timeline items={items} />
      <Button onPress={() => setItems([...items, ...older])}>Show older entries</Button>
    </>
  );
}
```

## Props

<!-- generated: props Timeline -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `items` | list of entries, see below | **required** | What happened, the newest first. They are shown in this order. Put the steps of one piece of work in the order in which they are done. |
| `busy` | boolean | `false` | Entries are being loaded. Without entries it keeps their place; with entries they stay. |
| `empty` | content |  | Says that there are no entries yet, when there are none: a sentence, or an `EmptyState`. Left out, “Nothing has happened yet.” |
| `error` | text |  | Why there are no entries, or no new ones. The entries that are there stay. |
| `onRetry` | `() => void` |  | Called when a person wants to try again after an error. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Its ID, unique in the list. |
| `label` | text | **required** | What happened, in the past tense: “Deployed v2.14.0”. Says it when something failed: the mark is not read. |
| `at` | string |  | When, in ISO 8601 with a time zone: `2026-03-01T14:05:00Z`, or the day. Shown in the time zone of the reader. Leave it out for a step that is still to come. |
| `by` | `{ … }`, see below |  | Who or what did it. |
| `description` | content |  | More about it: the reason, what changed, a `Link` to the log. Short, or in a `Collapsible`. |
| `status` | `"neutral"` \| `"info"` \| `"success"` \| `"warning"` \| `"danger"` |  | How it went. Decides the mark. Leave it out for what is neither good nor bad, so that the others stand out.<br>`neutral`: Nothing to judge: off, paused, unknown, not started.<br>`info`: Under way, or worth knowing. Nothing has to be done.<br>`success`: As it should be: up, passed, finished.<br>`warning`: It works, and somebody should look at it before it stops working.<br>`danger`: It is broken, failed or refused. |
| `icon` | [icon name](../spec/conventions.md#icons) |  | What kind of thing happened. Takes the place of the mark of the status. |
| `href` | string |  | Where to read more. The label is then a link. |
| `unread` | boolean | `false` | The person has not seen it yet. |

`by` is made of:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | The name. |
| `kind` | `"person"` \| `"agent"` \| `"machine"` \| `"thing"` | `"person"` | What has this name, as in `Identity`.<br>`person`: A human being. The mark is the picture, or the initials.<br>`agent`: A program that acts by itself. Its mark says so, so that nobody takes it for a person.<br>`machine`: A computer or a server.<br>`thing`: Anything else with a name: a workspace, a cluster, a monitor. `icon` says what. |
| `picture` | string |  | The address of a square picture. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

- `label` is one thing that happened, in the past tense, with the object if it is not the one of the page: “Deployed v2.14.0”, “Restart failed”.
- It says itself how it went. “Backup” with a red mark says nothing to somebody who does not see the mark.
- Give a `status` only to what a person should judge. If every entry has a green mark, none stands out.
- `description` is a sentence or two. A long text goes to the page behind `href`.

## States

| State | What the project does |
| --- | --- |
| Nothing has happened | Give an empty list. It says so |
| The entries are loading | `busy`, with an empty list |
| It is looking for new ones | Nothing. Put them at the start when they come, each with its own `id`. They are pointed out for a moment |
| More are being loaded | Leave the entries, and set `busy` on the button that loads them |
| Loading failed | `error` with one sentence about what went wrong, and `onRetry`. Entries that are there stay below it |
| Entries that the person has not seen | `unread`, until the page has been open for a moment |

## Keyboard

The list does not take the focus. The links and buttons in it do.

## Accessibility

- It is a list, so a screen reader says how many entries there are. Before an unread one it says “New”.
- The day stands once above the first entry of it: “Today”, “Yesterday”, “Sun, Mar 1”. Below it every entry has its time of day. Both are those of the reader’s time zone, and machines get the exact moment.
- New entries are not announced. Where one has to be noticed at once, show a `Toasts` message or a `Callout` too.

## Do and do not

- Do show who did it, above all when it was an agent.
- Do not change old entries. If something was undone, that is a new entry.
- Do not load all of them. Twenty at a time are enough.

```tsx wrong
<Timeline items={[{ id: "1", label: "Backup", status: "danger" }]} />
```

```tsx
<Timeline items={[{ id: "1", label: "Backup failed", status: "danger" }]} />
```

## For styles

<!-- generated: for-styles Timeline -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="timeline"]` |  | always | Holds the list, or what stands in its place. |
| `problem` | `[data-livery="timeline.problem"]` | `root` | `error` | Says that loading failed: a `Callout` above the entries, or an `EmptyState` in their place. |
| `list` | `[data-livery="timeline.list"]` | `root` | there are entries | The list. |
| `entry` | `[data-livery="timeline.entry"]` | `list` | `items`, one for each entry | One thing that happened. The marks are connected by a line. |
| `day` | `[data-livery="timeline.day"]` | `entry` | the entry before it happened on another day, or there is none, one for each entry | Names the day, above the first entry of it: “Today”, “Sun, Mar 1”. |
| `mark` | `[data-livery="timeline.mark"]` | `entry` | always, one for each entry | Its icon, the icon of its status, or empty: a dot. |
| `label` | `[data-livery="timeline.label"]` | `entry` | always, one for each entry | Holds what happened. |
| `by` | `[data-livery="timeline.by"]` | `entry` | an entry has `by`, one for each entry | Holds the `Identity` of who did it. |
| `time` | `[data-livery="timeline.time"]` | `entry` | an entry has an `at` with a time, one for each entry | Holds the time of day, a `Time`. The day stands above. |
| `description` | `[data-livery="timeline.description"]` | `entry` | an entry has a `description`, one for each entry | Holds the rest. |

| Drawn by the base | What it is |
| --- | --- |
| `[data-livery="timeline.entry"]:not(:last-child)::before` | The line to the next one. It starts under the mark. |
| `[data-livery="timeline.mark"]:empty::before` | The ring of an entry that has neither a status nor an icon. |

| On | Choice |
| --- | --- |
| `entry` | `[data-status="neutral"]` `[data-status="info"]` `[data-status="success"]` `[data-status="warning"]` `[data-status="danger"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-busy]` | `busy` | Entries are being loaded. | A skeleton takes the place of what is not there yet. |
| `entry` | `[data-unread]` | the entry is `unread` | The person has not seen it yet. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `entry`, `problem` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `entry` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `entry`, `problem` | `data-ending-style` |
| [arrive](../spec/motion.md#moments) | `entry` | `data-arriving` beside `data-entering` |
| [reorder](../spec/motion.md#moments) | `entry` | `data-moving`, with `--livery-move-x` and `--livery-move-y` |
| [load](../spec/motion.md#moments) | `root` | `data-busy`, or the part that says so |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Timeline.unread` | New: | 新： | Spoken before an unread entry. |
| `Timeline.nothing` | Nothing has happened yet. | 还没有任何记录。 | Stands there when there are no entries. |

<!-- /generated -->

- The day is a part of the entry that it stands above, so that the list has no items that are none. It begins at the edge of the list, and the mark below it.
- The mark is a box of the same size with an icon in it, or empty. The base draws a small ring into an empty one.
- The line between the marks belongs to the entry (`::before`), and the last entry has none.
