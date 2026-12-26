# EmptyState

Says why there is nothing to show and what to do about it.

## When to use

- In the place of a list, a chart or a whole page when there is nothing in it.
- When something could not be loaded. There is no other component for errors.

## When not to use

| Instead of an empty state for | Use |
| --- | --- |
| Something that is still loading | `Skeleton`, or `busy` of the component |
| Data that is still there and could not be refreshed | `Callout` above it, or `LiveIndicator` |
| Something a person tried to do and that failed | The `error` of the form or the dialog |
| One value that is missing in a row or a list of facts | The component that shows the value |

A `Table` has one of its own. It gets the words for it and keeps its heads.

## Examples

Nothing yet: what it is for, and the first step.

```tsx
<EmptyState
  reason="nothing-yet"
  icon="machine"
  title="No machines yet"
  description="Connect a machine to see its load and to restart it from here."
  actions={<Button intent="primary" onPress={connect}>Connect a machine</Button>}
/>
```

Nothing matches: the way back to all of them.

```tsx
<EmptyState
  reason="no-match"
  title="No machine matches “gatway”"
  actions={<Button onPress={clear}>Clear the search</Button>}
/>
```

It failed: what went wrong, and once more.

```tsx
function Machines({ load }: { load: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <EmptyState
      reason="failed"
      title="The machines could not be loaded"
      description="The server did not answer within 30 seconds."
      busy={busy}
      onRetry={() => {
        setBusy(true);
        load().finally(() => setBusy(false));
      }}
    />
  );
}
```

No access: who can give it.

```tsx
<EmptyState
  reason="no-access"
  title="You cannot see the machines of this project"
  description={
    <>
      The owners of the project can add you. <Link href="/projects/atlas/owners">See who they are</Link>
    </>
  }
/>
```

## Props

<!-- generated: props EmptyState -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `reason` | `"nothing-yet"` \| `"no-match"` \| `"no-access"` \| `"not-found"` \| `"failed"` | **required** | Why there is nothing. It decides the icon and how urgently it is read out.<br>`nothing-yet`: There is none so far. Say what it is for, and offer the first step.<br>`no-match`: There are some, and none fits what was searched for. Offer to clear it.<br>`no-access`: There may be some, and this person may not see them. Say who can give access.<br>`not-found`: The address leads to nothing, or to something that was deleted.<br>`failed`: It could not be loaded. Say what went wrong, and offer to try again. |
| `title` | text | **required** | What is so, in a few words with the name of the thing: “No machines yet”. |
| `description` | content |  | What it means and what to do, in one or two sentences. May contain a `Link`. |
| `icon` | [icon name](../spec/conventions.md#icons) |  | The thing that is missing, such as `machine`. Without this, an icon for the reason. |
| `actions` | content |  | The one or two steps that help: `Button`. |
| `onRetry` | `() => void` |  | Called when a person wants to try again. Without this it has no button for that. For the reason `failed`. |
| `busy` | boolean | `false` | It is being tried again. The button for that keeps the focus. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

- `title` says what is so and names the thing: “No machines yet”, not “Nothing here”.
- `description` says what a person can do, or who can. Leave it out when the button says it.
- For `not-found`, do not say that it was deleted unless it is known.
- For `no-access`, say it only when the person may know that the thing exists. If not, the reason is `not-found`.
- No jokes and no apologies. People come here when something did not go as they thought.

## States

| Reason | What the page offers |
| --- | --- |
| `nothing-yet` | The first step, as the main button. |
| `no-match` | To clear the search or the filters. Never the first step: there are some. |
| `no-access` | Who can give access. |
| `not-found` | The list where it would be. |
| `failed` | `onRetry`. Sets `busy` until the answer is there. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the links and buttons in it. |

## Accessibility

- When it comes while the page is there, such as after a search, it is read in its turn. With `failed` it is read at once.
- The icon is hidden from screen readers. The title says the same.
- On a `Page` without a head, the title is the title of the page: “This page does not exist”. It then stands where the title of a page stands, at the start and not in the middle. Elsewhere it is no heading, because the page has its own.
- When the content comes and the focus was on “Try again”, the focus goes to the place of the content.

## Do and do not

- Do say why there is nothing. An empty table with no words looks broken.
- Do not offer to try again when it cannot help, such as without access.
- Do not show it for a moment before the data comes.

```tsx wrong
<EmptyState reason="nothing-yet" title="No data" />
```

```tsx
<EmptyState
  reason="nothing-yet"
  icon="key"
  title="No keys yet"
  description="A key lets a program read the machines of this project."
  actions={<Button intent="primary" onPress={create}>Create a key</Button>}
/>
```

## For styles

<!-- generated: for-styles EmptyState -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="empty-state"]` |  | always | Takes the place of the content. |
| `mark` | `[data-livery="empty-state.mark"]` | `root` | always | Holds the icon. |
| `title` | `[data-livery="empty-state.title"]` | `root` | always | Holds the title. |
| `description` | `[data-livery="empty-state.description"]` | `root` | `description` | Holds the description. |
| `actions` | `[data-livery="empty-state.actions"]` | `root` | `actions`, or `onRetry` | Holds the buttons, the one that tries again first. |

| On | Choice |
| --- | --- |
| `root` | `[data-reason="nothing-yet"]` `[data-reason="no-match"]` `[data-reason="no-access"]` `[data-reason="not-found"]` `[data-reason="failed"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-alone]` | it stands in a `Page` without a `header`, under no other title | It is all that a page without a head shows. Its title is that of the page and stands where the title of a page stands. | free |
| `root` | `[data-busy]` | `busy` | It is being tried again. | The button to try again says it. |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `root` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `root` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `root` | `data-ending-style` |
| [load](../spec/motion.md#moments) | `root` | `data-busy`, or the part that says so |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `EmptyState.retry` | Try again | 重试 | The button that tries again. |

<!-- /generated -->

- It stands in a card, in a table and on a page of its own. Its size comes from the room it has, so it needs no maximum of its own but one for the lines of text.
