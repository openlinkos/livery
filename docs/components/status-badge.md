# StatusBadge

Says in what condition something is, in a word and a mark.

## When to use

- The condition of an object: in a row of a table, beside the title of its page, on its card.
- The result of something that ran: “Passed”, “Failed”, “Cancelled”.

## When not to use

| Instead of a status badge for | Use |
| --- | --- |
| A label that is not better or worse than another: an environment, a region, a role | `Tag` |
| Something that a person has to read and act on | `Callout` |
| The condition over time | `StatusStrip` |
| How far some work is | `Progress` |
| Whether the page itself is live | `LiveIndicator` |
| How many there are | The field `count` of the entry |

## Examples

The project decides which condition is how bad, once, in one place. Every page then shows it the same.

```tsx
function MachineStatus({ state }: { state: "up" | "down" | "paused" }) {
  if (state === "up") return <StatusBadge status="success" label="Up" />;
  if (state === "down") return <StatusBadge status="danger" label="Down" />;
  return <StatusBadge status="neutral" label="Paused" />;
}
```

The words can say more than the name of the condition. The mark says how serious it is.

```tsx
<StatusBadge status="warning" label="Expires in 3 days" />
```

## Props

<!-- generated: props StatusBadge -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `status` | `"neutral"` \| `"info"` \| `"success"` \| `"warning"` \| `"danger"` | **required** | How good or bad it is. Decides the mark and the colour.<br>`neutral`: Nothing to judge: off, paused, unknown, not started.<br>`info`: Under way, or worth knowing. Nothing has to be done.<br>`success`: As it should be: up, passed, finished.<br>`warning`: It works, and somebody should look at it before it stops working.<br>`danger`: It is broken, failed or refused. |
| `label` | text | **required** | The condition, in one to three words that people use for this kind of thing: “Up”, “Paused”, “Expires in 3 days”. |

`ref` gives the root, an `HTMLSpanElement`.

<!-- /generated -->

## Content

- One to three words, with a capital and without a full stop: “Up”, “Not reachable”, “Expires in 3 days”.
- The word a person would use for this kind of thing, not the name of the status: a machine is “Down”, a backup “Failed”, a certificate “Expired”. Not “Danger”, not “Error”.
- The same condition has the same word everywhere in the product.

## States

It has none of its own. What brings a word about is the project's data:

| The project knows | It writes |
| --- | --- |
| Nothing yet, because the data is still loading | No badge. The table or list around it shows that it is loading |
| Nothing, because the object does not report | `status="neutral" label="Unknown"`. Not the last known condition: it would be a guess |
| That something is under way | `status="info"` with the verb: “Restarting” |

## Keyboard

It does not take the focus.

## Accessibility

- The words are read, the mark is not. So the words have to be clear without the colour and the mark: “Down”, not “Problem”.
- It says nothing when it changes. When a change matters to a person who is on the page, say it with `Toasts` or `Callout`.
- Every status has a mark of its own shape, for people who cannot tell the colours apart.

## Do and do not

- Do keep the five words of `status` for how serious something is. Do not choose one for its colour.
- Do not use `success` for everything that is not wrong. A paused monitor and a draft are `neutral`.
- Do not use `danger` for something that a person did on purpose. A machine that was switched off is `neutral`.
- Do not put a badge on what is always in the same condition. Then it says nothing.

```tsx wrong
<StatusBadge status="info" label="production" />
```

```tsx
<StatusBadge status="info" label="Restarting" />
```

## For styles

<!-- generated: for-styles StatusBadge -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="status-badge"]` |  | always | The mark and the words. |
| `mark` | `[data-livery="status-badge.mark"]` | `root` | always | Holds the icon of the status. Every status has one of its own shape. |
| `label` | `[data-livery="status-badge.label"]` | `root` | always | Holds the words. |

| On | Choice |
| --- | --- |
| `root` | `[data-status="neutral"]` `[data-status="info"]` `[data-status="success"]` `[data-status="warning"]` `[data-status="danger"]` |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [change](../spec/motion.md#moments) | `root` | `data-changing` |
| [attention](../spec/motion.md#moments) | `root` | `data-status="danger"` or `data-status="warning"` |

<!-- /generated -->

- The mark holds the icon named like the status. A style that wants a dot hides the icon and draws one on the part `mark`. Then the word is the only other sign, which is enough.
- It stands in a line of text and in a row of a table. Its height should not make either higher.
