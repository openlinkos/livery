# ListDetail

Keeps a list in view beside the entry that is picked in it.

## When to use

- A queue: alerts, requests, reports. A person decides about one and goes on to the next.
- Things that one looks through one after the other: messages, findings, files with a preview.

## When not to use

| Instead of a list with a detail for | Use |
| --- | --- |
| Looking at a row of a large table now and then | `Table` with a `Drawer` |
| Things with a page of their own that people send each other links to | `Table` with `rowHref` |
| Facts or a menu beside the content | `Split` |

## Examples

The project keeps which entry is picked, best in the address of the page.

```tsx
function Alerts() {
  const [open, setOpen] = useState<string>();
  const alerts = [
    { id: "depot-sync", what: "Does not answer" },
    { id: "db-primary", what: "Disk almost full" },
  ];
  const alert = alerts.find(({ id }) => id === open);
  return (
    <ListDetail
      label={`Alert of ${open}`}
      onClose={() => setOpen(undefined)}
      empty={<EmptyState reason="nothing-yet" title="No alert is picked" />}
      detail={
        alert && (
          <Section
            title={alert.id}
            description={alert.what}
            actions={<Button intent="primary">Take it on</Button>}
          >
            No answer for 11 minutes.
          </Section>
        )
      }
    >
      <Table
        label="Alerts"
        rows={alerts}
        currentRow={open}
        onRowPress={({ id }) => setOpen(id)}
        columns={[
          { id: "name", label: "Name", cell: ({ id }) => id },
          { id: "what", label: "What", cell: ({ what }) => what },
        ]}
      />
    </ListDetail>
  );
}
```

## Props

<!-- generated: props ListDetail -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | What is picked: “Alert of depot-sync”. It is spoken, not shown: the detail begins with a title of its own. |
| `children` | content | **required** | The list: a `Table` with few columns that shows its `currentRow`, a `Tree`, with the filters above it. |
| `detail` | content |  | What there is to know and to decide about the entry that is picked. Left out while none is. |
| `empty` | content |  | What stands there while nothing is picked: an `EmptyState`, or a sentence. Left out, the list has all the room. |
| `listWidth` | `"third"` \| `"half"` | `"third"` | How much of the width the list takes beside the detail.<br>`third`: One column: a name and a line about it.<br>`half`: Two or three columns that one compares before one picks. |
| `onClose` | `() => void` | **required** | Called when a person goes back to the list, in a window that has room for only one of the two. Take the `detail` away then. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

- Begin the detail with a `Section`: its title is the name of the entry, its actions are the decision.
- Give the list few columns: what tells the entries apart and what one picks by. Everything else is in the detail.
- After a decision, pick the next entry yourself. A person who has to go back to the list for each one does it a hundred times a day.
- Give it a `Page` with `width="full"` or `width="wide"`.

## States

`open` while something is picked. Loading, failing and being empty belong to the list and to what is in the detail, each for itself.

## Keyboard

The list and the detail have the keys of what is in them. A long detail takes the focus and scrolls with the arrow keys.

## Accessibility

- The detail is a region with the `label` as its name.
- With room for both, the focus stays in the list and the new `label` is read. Without, the focus goes to the detail, and after “Back to the list” to where it was.

## Do and do not

- Do keep the entry in the list while it is open, also when the decision has taken it out of the filter.
- Do not put a list with a detail into a detail.
- Do not leave the place empty without words: give `empty`, or let the list have all the room.

```tsx wrong
<Split sideWidth="half" side="The picked alert">
  Two hundred alerts
</Split>
```

```tsx
<ListDetail label="Alert of depot-sync" onClose={() => {}} detail="The picked alert">
  Two hundred alerts
</ListDetail>
```

## For styles

<!-- generated: for-styles ListDetail -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="list-detail"]` |  | always | Holds both beside each other. With less than 40rem of room it shows the detail instead of the list while something is picked. |
| `list` | `[data-livery="list-detail.list"]` | `root` | always | Holds the list. It stays in view while the detail scrolls. Not seen when the window is narrow and something is picked. |
| `detail` | `[data-livery="list-detail.detail"]` | `root` | `detail` | Holds the entry that is picked. |
| `back` | `[data-livery="list-detail.back"]` | `detail` | `detail` | Holds the button that leads back to the list. Not seen when the list is in view. |
| `nothing` | `[data-livery="list-detail.nothing"]` | `root` | nothing is picked, and `empty` says something | Holds what stands there while nothing is picked. Not seen when the window is narrow, and the list takes all of it. |

| On | Choice |
| --- | --- |
| `root` | `[data-list-width="third"]` `[data-list-width="half"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-open]` | `detail` | Something is picked. | free |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `detail`, `nothing` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `detail`, `nothing` | `data-ending-style` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `ListDetail.back` | Back to the list | 返回列表 | The button that leads back to the list. |

<!-- /generated -->

- A line between the two, a ground of its own for the detail, or a card around it: put them on `list-detail.detail` and keep the distance to the list.
