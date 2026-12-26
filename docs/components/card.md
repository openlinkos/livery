# Card

One object among others of its kind, as a tile.

## When to use

- Objects that a person tells apart by a picture of their state more than by columns of facts: services, integrations, dashboards.
- Up to about thirty of them, in a `Grid`.

## When not to use

| Instead of a card for | Use |
| --- | --- |
| Many objects that are compared, sorted or picked | `Table` |
| A named part of a page, even when it shall have a frame | `Section` |
| One figure | `Stat` |
| A choice between a few things | `RadioGroup` |

## Examples

With an address, a press anywhere on the card leads to the object.

```tsx
<Grid>
  <Card
    title="api-gateway"
    href="/services/api-gateway"
    description="Every 1 min, from Frankfurt"
    status="success"
    statusLabel="Up"
  >
    99.98% in 30 days
  </Card>
  <Card
    title="billing"
    href="/services/billing"
    description="Every 5 min, from Singapore"
    status="danger"
    statusLabel="Down"
  >
    97.20% in 30 days
  </Card>
</Grid>
```

Actions work on the object without leaving the page. Their labels name it.

```tsx
<Card
  title="GitHub"
  icon="branch"
  description="12 repositories, last read at 14:02"
  actions={<IconButton icon="refresh" label="Read GitHub again" emphasis="quiet" />}
/>
```

## Props

<!-- generated: props Card -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `title` | text | **required** | The name of the object. It is a heading, one level below what is around it. |
| `href` | string |  | The address of the object's page. A press anywhere on the card then leads there, except on what can be pressed by itself. |
| `description` | content |  | One line that identifies the object: what it is, where it is. |
| `icon` | [icon name](../spec/conventions.md#icons) |  | What kind of object it is. Only where the cards beside each other differ in kind. |
| `statusLabel` | text |  | The condition of the object in a word: “Up”. Left out, it has no condition. |
| `status` | `"neutral"` \| `"info"` \| `"success"` \| `"warning"` \| `"danger"` | `"neutral"` | In what condition the object is. Shown together with `statusLabel` only.<br>`neutral`: Nothing to judge: off, paused, unknown, not started.<br>`info`: Under way, or worth knowing. Nothing has to be done.<br>`success`: As it should be: up, passed, finished.<br>`warning`: It works, and somebody should look at it before it stops working.<br>`danger`: It is broken, failed or refused. |
| `children` | content |  | What one compares the objects by: a figure, a small chart, two or three facts. The same on every card. |
| `actions` | content |  | What can be done with the object without going to its page: one or two `IconButton`s or a `Menu`. Their labels name the object. |

`ref` gives the root, an `HTMLElement`.

<!-- /generated -->

## Content

- The same things in the same order on every card beside it. What an object does not have is a dash, not a gap.
- As little as it takes to choose the object. The rest is on its page.

## States

- Not every card needs a condition. Without `statusLabel` there is none, and the card does not say “unknown”.
- While the objects are loading, the page shows that in place of the cards.

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Goes to the link of the card, then to its actions, then to what is in it. |
| Enter | Leads to the page of the object. |

## Accessibility

- It is an article with the name of the object, and its title is a heading, so that a screen reader can go from card to card.
- There is one link, and its name is the title. The rest of the card is not read as part of the link.
- The condition is a mark with a shape of its own and a word. The colour comes on top.

## Do and do not

- Do let the whole card lead to the object, with `href`. A button “Open” in it says the same twice.
- Do not put cards into a card.
- Do not use a card to draw a frame around part of a page.

```tsx wrong
<Card title="api-gateway">
  <Link href="/services/api-gateway">Open</Link>
</Card>
```

```tsx
<Card title="api-gateway" href="/services/api-gateway" description="Every 1 min" />
```

## For styles

<!-- generated: for-styles Card -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="card"]` |  | always | The whole card. Family `panel`. |
| `head` | `[data-livery="card.head"]` | `root` | always | Holds the icon, the words and, at the end, the actions. |
| `icon` | `[data-livery="card.icon"]` | `head` | `icon` | Holds the icon. |
| `words` | `[data-livery="card.words"]` | `head` | always | Holds the name and what stands beside and under it. |
| `title` | `[data-livery="card.title"]` | `words` | always | The heading. |
| `link` | `[data-livery="card.link"]` | `title` | `href` | The name as a link. Its `::after` lies over the whole card, so that the card can be pressed anywhere. Acts by keyboard and pointer. |
| `badge` | `[data-livery="card.badge"]` | `words` | `statusLabel` | Says in what condition the object is, in a mark and a word. |
| `description` | `[data-livery="card.description"]` | `words` | `description` | Holds the line under the name. |
| `actions` | `[data-livery="card.actions"]` | `head` | `actions` | Holds the actions. |
| `content` | `[data-livery="card.content"]` | `root` | `children` | Holds what the objects are compared by. |

| Drawn by the base | What it is |
| --- | --- |
| `[data-livery="card.link"]::after` | Takes the presses on the whole card for the link. |

| On | Choice |
| --- | --- |
| `root` | `[data-status="neutral"]` `[data-status="info"]` `[data-status="success"]` `[data-status="warning"]` `[data-status="danger"]` |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `root` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `root` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `root` | `data-ending-style` |
| [hover](../spec/motion.md#moments) | `root` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `root` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `link` | `:focus-visible` |

<!-- /generated -->

- `card.link::after` covers the card and makes it one place to press. Keep it, and keep `card.actions` above it.
- To draw the ring of the focus around the card, give the card the outline with `:has([data-livery="card.link"]:focus-visible)` and take it from the link.
- `data-status` stands on the root, so that a style can also give the edge or the ground of the card a sign of it.
