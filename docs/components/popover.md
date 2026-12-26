# Popover

Shows something about what was pressed, with controls in it.

## When to use

- A few settings or facts that belong to one button: which columns are shown, who has access, what a number is made of.
- A single field that is changed in place, such as a label.

## When not to use

| Instead of a popover for | Use |
| --- | --- |
| A list of actions | `Menu` |
| Picking one of several values | `Select` or `Combobox` |
| A few words without controls | `Tooltip` |
| Something that has to be settled, or a form with several fields | `Dialog` |
| One entry of a list | `Drawer` |

## Examples

Settings that take effect at once. There is nothing to save, so a press beside it is all it needs to go away.

```tsx
<Popover trigger={<Button icon="settings">Alerts</Button>}>
  <Field label="Tell me after" help="Minutes without an answer.">
    <TextInput defaultValue="5" suffix="min" />
  </Field>
</Popover>
```

Closed by the project once something was done in it.

```tsx
function Rename() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("api-gateway");
  return (
    <Popover
      title="Rename"
      trigger={<IconButton icon="edit" label={`Rename ${name}`} />}
      open={open}
      onOpenChange={setOpen}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
      >
        <Field label="Name">
          <TextInput value={name} onValueChange={setName} />
        </Field>
      </form>
    </Popover>
  );
}
```

## Props

<!-- generated: props Popover -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `trigger` | content | **required** | The `Button` or `IconButton` that opens it, and beside which it stands. |
| `title` | text |  | What it is about. Leave it out when the words of the trigger say it, which then name it. |
| `children` | content | **required** | The main content: a few fields, facts or links. |
| `open` | boolean |  | Whether it is open, when the project keeps it, for example to close it after something was picked. |
| `defaultOpen` | boolean | `false` | It is open at the start, when it keeps that itself. |
| `onOpenChange` | `(value: boolean) => void` |  | Called when it wants to open or close: by its trigger, Escape, a press beside it, or the focus leaving it. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

- Leave the title out when it would repeat the words of the button. The popover is then named by the button.
- Keep it to what fits beside the button. What needs a scroll bar needs a `Drawer` or a page.

## States

| State | What the project does |
| --- | --- |
| Loading | Open it at once, with a `Skeleton` in place of the content. |
| Something was entered | It closes without asking, like a menu. If that would lose something, it is a `Dialog`. |
| Done | Give `open` and close it. |

## Keyboard

| Key | What it does |
| --- | --- |
| Enter, Space | On the trigger: opens and closes it. |
| Escape | Closes it and gives the focus back to the trigger. |
| Tab, Shift Tab | Move through what is in it. Past the last control it closes, and the focus goes on to what follows the trigger. |

## Accessibility

- It is a dialog that leaves the page beside it in use. The trigger says that it opens one, and whether it is open.
- When it opens, the focus goes to the first field in it, or to the popover itself when there is none.
- When it closes with Escape, the focus goes back to the trigger. When a person presses something else, the focus stays there.

## Do and do not

- Do let what is changed in it take effect at once.
- Do not open it by pointing. What appears by pointing cannot hold controls.
- Do not open a dialog, a drawer or another popover from it.

```tsx wrong
<Popover title="Actions" trigger={<IconButton icon="more" label="More" />}>
  <Button>Restart</Button>
  <Button>Delete</Button>
</Popover>
```

```tsx
<Popover title="Who has access" trigger={<Button icon="people">3 people</Button>}>
  Ada, Grace and Lin can change this machine. Everybody in the project can see it.
</Popover>
```

## For styles

<!-- generated: for-styles Popover -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="popover"]` |  | always | The surface beside the trigger. There while the popover is open. Family `overlay`. |
| `title` | `[data-livery="popover.title"]` | `root` | `title` | Holds the title. |
| `content` | `[data-livery="popover.content"]` | `root` | always | Holds the content. |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `root` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `root` | `data-ending-style` |

<!-- /generated -->

- `--available-height` on the root is the room between the trigger and the edge of the window. The family `overlay` keeps the popover within it.
- It opens under its trigger, from the same start, and goes above it when there is no room. No prop says where.
