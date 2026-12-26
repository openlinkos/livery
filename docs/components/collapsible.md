# Collapsible

Hides details behind a line that says what they are.

## When to use

- Details that most people do not need: advanced settings of a form, the full text of an error, the raw data behind a summary.

## When not to use

| Instead of a collapsible for | Use |
| --- | --- |
| Something that everybody needs | Show it |
| Views of the same thing, of which one is shown | `Tabs` |
| Things that contain things | `Tree` |
| A few words about a control | `Popover`, or `help` of the `Field` |
| Work with an object without leaving the list | `Drawer` |

## Examples

```tsx
<Collapsible label="Advanced settings">
  <Field label="Port">
    <TextInput />
  </Field>
</Collapsible>
```

Open it when a person has to see what is in it, such as a field with an error:

```tsx
function Settings() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const check = () => {
    setError("Enter a port between 1 and 65535.");
    setOpen(true);
  };
  return (
    <>
      <Collapsible label="Advanced settings" open={open} onOpenChange={setOpen}>
        <Field label="Port" error={error}>
          <TextInput />
        </Field>
      </Collapsible>
      <Button onPress={check}>Save</Button>
    </>
  );
}
```

## Props

<!-- generated: props Collapsible -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | What is behind it, so that a person can decide without opening it: “Advanced settings”, “Full error message”. The same whether it is open or not. |
| `children` | content | **required** | The details. |
| `open` | boolean |  | Whether the details are shown, when the project keeps it. |
| `defaultOpen` | boolean | `false` | Whether they are shown at first, when the component keeps it. |
| `onOpenChange` | `(value: boolean) => void` |  | A person opened or closed it, or the browser opened it because it found what the person searched for. |

`ref` gives the part `trigger`, an `HTMLButtonElement`.

<!-- /generated -->

## Content

- `label` names what is behind it: “Advanced settings”. Not “More”, “Show details” or “Click to open”: the mark says that it opens.
- It stays the same when it is open.

## States

| State | What the project does |
| --- | --- |
| Closed | Nothing. Say in the label or beside it if something in it is not as usual |
| A field in it has an error | Open it, see the example |
| The details are loading | Show in it that they are: a component with `busy`. Start to load on `onOpenChange` |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the line, and from there into the details when they are shown. |
| Enter, Space | Open or close it. |

## Accessibility

- The line is a button. A screen reader says its name and whether it is open.
- What is closed is still on the page: fields in it keep their values and are sent with the form. Nobody gets to it with Tab.
- In browsers that can, searching the page also finds words in what is closed, and opens it.

## Do and do not

- Do keep it closed at first, unless the person opened it last time.
- Do not hide an error, a warning or a required field in it.
- Do not put one into the other more than once. If details have details, they need a page.
- What is in it is drawn also while it is closed. Give a long log or a large table only once it is open.

```tsx wrong
<Collapsible label="Show more">The port 8080 is in use.</Collapsible>
```

```tsx
<Collapsible label="Full error message">The port 8080 is in use.</Collapsible>
```

## For styles

<!-- generated: for-styles Collapsible -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="collapsible"]` |  | always | The line, and the details under it. |
| `trigger` | `[data-livery="collapsible.trigger"]` | `root` | always | The line. A button. Acts by keyboard and pointer. |
| `mark` | `[data-livery="collapsible.mark"]` | `trigger` | always | Holds the icon that says whether it is open. |
| `label` | `[data-livery="collapsible.label"]` | `trigger` | always | Holds the words. |
| `content` | `[data-livery="collapsible.content"]` | `root` | always | Holds the details. Closed it is not shown but still there, so that what was typed is kept and sent, and the browser finds words in it. Not seen when it is closed. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-open]` | `open`, or `defaultOpen` | The details are shown. | free |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [open](../spec/motion.md#moments) | `content` | `data-starting-style` and `data-ending-style`, with `--livery-height` |
| [hover](../spec/motion.md#moments) | `trigger` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `trigger` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `trigger` | `:focus-visible` |

Movement: The mark turns with `data-open`.

<!-- /generated -->

- `content` opens to `--livery-height`, with `data-starting-style` and `data-ending-style`. Hide what sticks out only while it moves. Otherwise it cuts off focus rings.
- The mark is one icon, which points to the details. The base turns it with `data-open`.
