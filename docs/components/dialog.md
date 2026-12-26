# Dialog

Asks for something that has to be settled before going on.

## When to use

- A short form that belongs to the page behind it: add a machine, rename a check, invite a person.
- Something that has to be read or decided before anything else makes sense: a key that is shown once, the terms of a change.

## When not to use

| Instead of a dialog for | Use |
| --- | --- |
| Asking whether something may be deleted | `ConfirmDialog` |
| One entry of a list, beside the list | `Drawer` |
| Filters or a few settings of what was pressed | `Popover` |
| A long form, or one that somebody sends a link to | A page of its own |
| Saying that something was done | `toast` |
| Saying that something is wrong | `Callout` |

A dialog does not open a second one. If the task has steps, it is a page.

## Examples

A short form. The button in `actions` sends the form in the dialog, although it stands outside it, and so does Enter in a field.

```tsx
function AddMachine() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog
      title="Add a machine"
      description="It appears in the list as soon as its agent reports."
      trigger={<Button intent="primary">Add a machine</Button>}
      open={open}
      onOpenChange={setOpen}
      actions={
        <>
          <Button submit intent="primary">
            Add machine
          </Button>
          <Button onPress={() => setOpen(false)}>Cancel</Button>
        </>
      }
    >
      <Form onSubmit={() => setOpen(false)}>
        <Field label="Name" help="As it appears in lists.">
          <TextInput name="name" />
        </Field>
      </Form>
    </Dialog>
  );
}
```

Something that is shown once. A press beside it does not close it, and the description says why it matters.

```tsx
<Dialog
  title="Your new API key"
  description="Copy it now. It is not shown again."
  shownOnce
  open
  onOpenChange={forgetKey}
  actions={<Button onPress={forgetKey}>I have copied it</Button>}
>
  key-for-example-7Q2M-9XKD
</Dialog>
```

## Props

<!-- generated: props Dialog -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `title` | text | **required** | What is to be settled, in the words of the button that opens it: “Add a machine”. |
| `description` | content |  | One or two sentences under the title that a person needs before they answer. Read out when it opens. |
| `children` | content |  | The main content: a form, fields, facts. Leave it out when the title and the description say it all. |
| `actions` | content |  | The buttons that settle it, the main one first, then the way out: `Button`. One with `submit` sends the form that stands in the dialog. |
| `trigger` | content |  | The `Button` or `IconButton` that opens it. Leave it out when something else opens it, and give `open`. |
| `open` | boolean |  | Whether it is open, when the project keeps it. A project that has `actions` does. |
| `defaultOpen` | boolean | `false` | It is open at the start, when it keeps that itself. |
| `onOpenChange` | `(value: boolean) => void` |  | Called when it wants to open or close: by its trigger, Escape, the button that closes it, or a press beside it. |
| `width` | `"narrow"` \| `"regular"` \| `"wide"` \| `"full"` | `"narrow"` | How much room the content needs.<br>`narrow`: A question, a short form, text to read.<br>`regular`: A form with two columns, the facts of one object.<br>`wide`: A table, a chart, two things side by side.<br>`full`: All the room there is: a terminal, a log. |
| `changed` | boolean | `false` | Something was entered that closing would lose. It then asks before it closes. It knows that by itself of the fields with a `name` in a form in it. Set it for what the project keeps itself. |
| `shownOnce` | boolean | `false` | What it shows cannot be shown again, such as a new key. A press beside it then does not close it. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

- `title` repeats the button that opened it: “Add a machine” opens “Add a machine”. No question mark, unless it is a question.
- `description` is for what a person has to know first. Leave it out when it would only repeat the title.
- The main button names what happens: “Add machine”, not “OK” or “Submit”. The way out is “Cancel” while there is something to discard, and “Close” or “Done” when there is not.
- The main action stands first, the way out beside it. A dialog has at most three buttons.

## States

| State | What the project does |
| --- | --- |
| Sending | The main button is `busy`. The dialog stays until the answer is there, then the project closes it. |
| Failed | The dialog stays open with everything that was entered. What is wrong stands at its field, or in a `Callout` above the first one. |
| Loading | Open it at once, with a `Skeleton` in place of the content. |
| Something was entered | Nothing, when it is in a `Form` and its fields have a `name`. Otherwise set `changed`. Escape, the button that closes it and a press beside it then ask first. A project that closes it itself, after saving or with a “Cancel” button, is not asked. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab, Shift Tab | Move among what is in the dialog, and never out of it. |
| Escape | Closes it. With `changed` it asks first. An open menu in the dialog closes before the dialog does. |
| Enter | In a field: sends the form in the dialog, when there is a button with `submit`. |
| Arrow keys, Page Up, Page Down | Scroll long content, once the focus is on it. |

## Accessibility

- When it opens, its title and description are read, and the focus goes to the first field. Without a field, or when it was opened by touch, the dialog itself has the focus. The keyboard of a phone then does not cover what there is to read.
- When it closes, the focus goes back to what opened it. If that is gone, it goes to what stands in its place.
- The page behind it cannot be reached or read while it is open.

## Do and do not

- Do keep it to one question. What has sections or tabs is a page.
- Do not disable the main button until everything is filled in. Let a person press it and say what is missing.
- Do not open it without being asked, such as on loading a page.

```tsx wrong
<Dialog title="Attention" actions={<Button onPress={remove}>OK</Button>}>
  Do you really want to delete api-gateway?
</Dialog>
```

```tsx
<ConfirmDialog
  title="Delete api-gateway?"
  description="Its 3 monitors and all their records are deleted. This cannot be undone."
  action="Delete machine"
  trigger={<Button intent="danger">Delete machine</Button>}
  onConfirm={remove}
/>
```

## For styles

<!-- generated: for-styles Dialog -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="dialog"]` |  | always | The surface above the page. There while the dialog is open. Family `dialog`. |
| `scrim` | `[data-livery="dialog.scrim"]` | `document` | always | Covers the page behind it. |
| `title` | `[data-livery="dialog.title"]` | `root` | always | Holds the title. |
| `description` | `[data-livery="dialog.description"]` | `root` | `description` | Holds the description. |
| `close` | `[data-livery="dialog.close"]` | `root` | always | Holds the button that closes it. |
| `content` | `[data-livery="dialog.content"]` | `root` | `children` | Holds the content, and scrolls when there is more than fits. |
| `actions` | `[data-livery="dialog.actions"]` | `root` | `actions` | Holds the buttons. Stays in view. |

| On | Choice |
| --- | --- |
| `root` | `[data-width="narrow"]` `[data-width="regular"]` `[data-width="wide"]` `[data-width="full"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `content` | `[data-overflowing]` | the content is higher than the room there is | There is more content than fits, and it scrolls. | free |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `root`, `scrim` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `root`, `scrim` | `data-ending-style` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Dialog.close` | Close | 关闭 | The name of the button that closes it. |

<!-- /generated -->

- The root has no room of its own at the edges. Its parts have it, so that the content can scroll from edge to edge.
- `close` comes after `title` in the document, so that the title is read first. Where it is seen is up to the style.
- In a window narrower than 40rem it fills the window.
- `scrim` and the root stand on the layer `overlay`, in this order. A question that opens above the dialog brings its own.
