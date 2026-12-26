# Icon

A picture that stands for a thing or an action, by name.

## When to use

- Beside words, so that a person finds a line faster: the kind of an object, the state of a job.
- Alone with a `label`, where the picture says something that no word nearby says.

## When not to use

| Instead of an icon for | Use |
| --- | --- |
| Something to press | `IconButton`, or the `icon` of a `Button` |
| The condition of something | `StatusBadge` |
| A person, an agent or a machine | `Identity` |
| Decoration, a logo, an illustration | Nothing from Livery. A project shows its own picture. |

## Examples

Beside words it has no label: the words are enough.

```tsx
<Icon name="database" />
<Link href="/databases/orders">orders</Link>
```

Alone it has one.

```tsx
<Icon name="lock" label="Only administrators see this" />
```

## Props

<!-- generated: props Icon -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `name` | [icon name](../spec/conventions.md#icons) | **required** | What it stands for. The style decides how it looks. |
| `label` | text |  | What it says when no words beside it say the same. Without a label it is hidden from assistive technology. |

`ref` gives the root, an `SVGSVGElement`.

<!-- /generated -->

## Content

- Take the name by what it means here, from [the list](../spec/conventions.md#icons), not by what the picture may look like. Each style draws it in its own way.
- If no name fits, leave the icon out. A name for a new meaning is a change of the specification.

## States

None that a project sets. An icon that points along the text, such as `forward`, is mirrored where text runs from right to left.

## Keyboard

It does not take the focus.

## Accessibility

- Without a `label` it is hidden from assistive technology. With one it is a picture with that name.
- It has the colour of the text around it, and so its contrast.

## Do and do not

- Do use one icon for one meaning in the whole product.
- Do not repeat in the label what stands beside the icon. It would be read twice.

```tsx wrong
<Icon name="Trash2" />
```

```tsx
<Icon name="delete" />
```

## For styles

<!-- generated: for-styles Icon -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="icon"]` |  | always | The drawing. It has the size and the colour of what is around it. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-directional]` | see the definition | Points along the text, and is mirrored where text runs from right to left. | free |

Movement: An icon that becomes another one enters and exits in the part that holds it.

<!-- /generated -->

- The drawings come from the manifest of the style. CSS sets the size, the width of the lines and how they end.
