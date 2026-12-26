# FactList

Names and values of one object.

## When to use

- What is known about one object: on its page, in a drawer beside a list, in a dialog that asks about it.

## When not to use

| Instead of a fact list for | Use |
| --- | --- |
| Values that can be changed here | `Field` with a control |
| The same values of many objects | `Table` |
| A figure that is the point of the page | `Stat` |
| What happened, with the time | `Timeline` |
| The one or two facts under the title of a page | `PageHeader` |

## Examples

```tsx
<FactList
  items={[
    { id: "status", label: "Status", value: <StatusBadge status="success" label="Up" /> },
    { id: "address", label: "Address", value: <Code copy>10.0.0.4</Code> },
    { id: "owner", label: "Owner", value: <Identity label="Ada Lin" /> },
    { id: "maintenance", label: "Next maintenance" },
  ]}
/>
```

The last fact has no value here. It is there all the same, and says “None”.

While the values are loaded, the names already stand there:

```tsx
<FactList
  busy
  items={[
    { id: "address", label: "Address" },
    { id: "owner", label: "Owner" },
  ]}
/>
```

## Props

<!-- generated: props FactList -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `items` | list of entries, see below | **required** | The facts, those that identify the object first. All that this kind of object has, also those without a value here. |
| `busy` | boolean | `false` | The values are being loaded. Facts without one keep their place instead of saying “None”. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Its ID, unique in the list. |
| `label` | text | **required** | What the fact is, as a noun: “Address”, “Last sign-in”. No colon. |
| `value` | content |  | Text, or a component that shows one thing: `Code`, `StatusBadge`, `Identity`, `Tag`, `Link`. Without a value it says “None”. Give words of your own where they say more: “Never”. |

`ref` gives the root, an `HTMLDListElement`.

<!-- /generated -->

## Content

- `label` is a noun without a colon, with a capital: “Last sign-in”.
- `value` is one thing. A figure has its unit: “16 GB”. What a machine wrote stands in `Code`.
- What identifies the object comes first, then what it consists of, then what changes. The same order for every object of a kind.
- At most about twelve facts in one list. For more, make a list for each `Section`.

## States

| State | What the project does |
| --- | --- |
| No value | Leave `value` out, and the list says “None”. Write “Never” or “Not set” yourself where that is clearer |
| The values are loading | Give the names, and `busy`. When it loads again, keep the old values and give `busy` too |
| Loading failed | Do not show the list. Say what went wrong in its place |
| No facts at all | Do not show the list |

## Keyboard

The list does not take the focus. What stands in a value does.

## Accessibility

- It is a list of terms and descriptions, so a screen reader reads each name with its value.
- While `busy` holds, it says so, and a missing value is not read as “None”.

## Do and do not

- Do show a fact that has no value here when others of the kind have one. People look for it where it always is.
- Do not hide in it that something is wrong. An expired certificate is a `StatusBadge`, or a `Callout` above the list.
- Do not put more than one action into a value.

```tsx wrong
<FactList items={[{ id: "address", label: "Address:", value: "N/A" }]} />
```

```tsx
<FactList items={[{ id: "address", label: "Address" }]} />
```

## For styles

<!-- generated: for-styles FactList -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="fact-list"]` |  | always | The list. Has as many columns as there is room for. |
| `fact` | `[data-livery="fact-list.fact"]` | `root` | `items`, one for each entry | A name with its value. |
| `label` | `[data-livery="fact-list.label"]` | `fact` | always, one for each entry | Holds the name. |
| `value` | `[data-livery="fact-list.value"]` | `fact` | always, one for each entry | Holds the value. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-busy]` | `busy` | Values are being loaded. | A skeleton takes the place of what is not there yet. |
| `value` | `[data-empty]` | a fact has no `value`, and the list is not `busy` | This fact has no value, and says so. | free |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `fact` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `fact` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `fact` | `data-ending-style` |
| [reorder](../spec/motion.md#moments) | `fact` | `data-moving`, with `--livery-move-x` and `--livery-move-y` |
| [change](../spec/motion.md#moments) | `value` | `data-changing` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `FactList.none` | None | 无 | Stands in the place of a missing value. |

<!-- /generated -->

- The list has as many columns as there is room for, and reads along the lines. Every fact stands in a `fact` of its own, so a style can put the value beside the name or under it.
- Values are of different height: text, a badge, a mark. The names stand on the line of the text of their value.
