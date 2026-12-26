# Tag

A label that is not a condition. Can be taken off.

## When to use

- Words that people gave to an object to find or sort it: “production”, “eu-central”.
- What kind of thing it is, or whose: a role, a type, a region.
- What was chosen, each with a button to take it off.

## When not to use

| Instead of a tag for | Use |
| --- | --- |
| Up, down, passed, expired: anything that is better or worse | `StatusBadge` |
| A person, an agent or a machine | `Identity` |
| An ID, a version, an address | `Code` |
| Something that is switched on and off by pressing it | `SegmentedControl` or `Checkbox` |
| Choosing tags from a list | `Combobox`, which shows what was chosen as tags |

## Examples

```tsx
<Tag label="production" />
```

With `onRemove` it has a button. The project takes the tag out. The tag moves the focus to the next one.

```tsx
function Tags() {
  const [tags, setTags] = useState(["production", "eu-central", "customer-facing"]);
  return (
    <>
      {tags.map((label) => (
        <Tag
          key={label}
          label={label}
          onRemove={() => setTags(tags.filter((other) => other !== label))}
        />
      ))}
    </>
  );
}
```

## Props

<!-- generated: props Tag -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | What it says, in as few words as possible: “production”, “eu-central”. It also names the button that takes the tag off. |
| `onRemove` | `() => void` |  | Called when a person takes the tag off. Without it the tag has no button. The project then leaves the tag out. |

`ref` gives the root, an `HTMLSpanElement`.

<!-- /generated -->

## Content

- One or two words, written as the person who made the tag wrote them. Do not change capitals.
- A name and a value stand in one tag, with a colon: “region: eu-central”.
- Up to about five beside an object in a list. All of them stand on its page.

## States

| State | What the project does |
| --- | --- |
| None yet | Say so in words, or show nothing. An empty tag says nothing |
| Must not be taken off | Leave `onRemove` out |
| Being taken off | Take it out at once. Put it back and say why when that failed |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the button, when there is one. A tag without a button does not take the focus. |
| Enter, Space | Take the tag off. The focus goes to the button of the next tag, or of the one before. |

## Accessibility

- The button is named after the tag: “Remove production”.
- Several tags of one object stand in an `Inline`, or in the `value` of a `FactList` with the label “Tags”. That label tells what they are.
- The focus finds the next tag when the tags stand beside each other, each in at most one element of its own.

## Do and do not

- Do use a tag for what people group and search by. Do not use it to decorate words.
- Do not give a tag the meaning of a condition. “deprecated” that a person has to act on is a `StatusBadge`.
- Do not put a tag where a press on it does nothing and looks as if it did. To lead somewhere, put it into a `Link`.

```tsx wrong
<Tag label="Tag: Production (environment)" color="green" />
```

```tsx
<Tag label="production" />
```

## For styles

<!-- generated: for-styles Tag -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="tag"]` |  | always | The label, and the button that takes it off. |
| `label` | `[data-livery="tag.label"]` | `root` | always | Holds the words. |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `root` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `root` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `root` | `data-ending-style` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Tag.remove` | Remove {label} | 移除 {label} | The name of the button that takes the tag off. |

<!-- /generated -->

- The button is an `IconButton`, quiet. The tag sets the density `compact` on its root for it.
- Tags with and without a button can stand beside each other. Give them the same height.
