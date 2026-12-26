# ConfirmDialog

Says what will be lost and asks whether to go on.

## When to use

- Before something is deleted, stopped or revoked that cannot be brought back.
- Before something that other people notice at once: rotating a key that programs use, removing a member.

## When not to use

| Instead of a question for | Use |
| --- | --- |
| Something that can be undone | Do it, and offer the way back with `toast` |
| Something that loses nothing | Do it |
| Something that has to be entered | `Dialog` |
| Leaving a form with changes | `changed` of `Dialog` and `Drawer`, or a `SaveBar`. They ask by themselves |

A question that comes often is answered without reading. Ask only where the answer matters.

## Examples

With what will be lost, counted. `onConfirm` returns a promise, so the dialog stays until the work is done.

```tsx
<ConfirmDialog
  title="Delete api-gateway?"
  description="Everything it recorded is deleted as well. This cannot be undone."
  items={[
    { id: "monitors", label: "Monitors", count: 3 },
    { id: "records", label: "Records of the last 90 days", count: 129600 },
  ]}
  action="Delete machine"
  trigger={<Button intent="danger">Delete machine</Button>}
  onConfirm={async () => {
    await fetch("/api/machines/api-gateway", { method: "DELETE" });
  }}
/>
```

For what many depend on, the name has to be typed. When it does not work, the project says why.

```tsx
function DeleteProject() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  return (
    <ConfirmDialog
      title="Delete the project production?"
      description="12 people lose their access, and the public status page goes away."
      phrase="production"
      action="Delete project"
      error={error}
      trigger={<Button intent="danger">Delete project</Button>}
      open={open}
      onOpenChange={setOpen}
      onConfirm={async () => {
        const answer = await fetch("/api/projects/production", { method: "DELETE" });
        if (answer.ok) return;
        setError("A deployment is running. Wait until it has finished.");
        throw new Error("The project was not deleted.");
      }}
    />
  );
}
```

## Props

<!-- generated: props ConfirmDialog -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `title` | text | **required** | The question, with the name of the thing: “Delete api-gateway?” |
| `description` | content | **required** | What happens to whom, and that it cannot be undone. Read out when it opens. May contain a `Link` to a way that loses less. |
| `items` | list of entries, see below |  | What will be lost, one line for each kind of thing, with how many there are. |
| `action` | text | **required** | What the button says that does it, with the verb of the title: “Delete machine”. Never “OK” or “Yes”. |
| `cancel` | text |  | What the button says that leaves everything as it is. Only where “Cancel” could be misread: “Keep the subscription”. |
| `phrase` | string |  | What a person has to type before it is done: the name of the thing. Only for what many depend on. |
| `error` | text |  | Why it did not work and what to do: “Three monitors still use it. Move them first.” Shown until it is tried again. |
| `onConfirm` | `() => void \| Promise` | **required** | Called when a person confirms. If it returns a promise, the button is busy until that is settled. Then the dialog closes, or stays and says that it did not work when the promise was rejected. |
| `trigger` | content |  | The `Button` or `IconButton` that opens it. Leave it out when something else opens it, such as an entry of a `Menu`, and give `open`. |
| `open` | boolean |  | Whether it is open, when the project keeps it. |
| `defaultOpen` | boolean | `false` | It is open at the start, when it keeps that itself. |
| `onOpenChange` | `(value: boolean) => void` |  | Called when it wants to open or close, also after it was confirmed. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Unique in the list. |
| `label` | text | **required** | What is lost: “Monitors”. |
| `count` | number |  | How many of it. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

- `title` is a question with the verb and the name of the thing: “Delete api-gateway?”, not “Are you sure?”.
- `description` says what happens and to whom. Say that it cannot be undone, if that is so.
- `items` counts what goes with it. Leave out what is zero.
- `action` repeats the verb: “Delete machine”. Give `cancel` only when “Cancel” is itself the thing in question: “Cancel subscription” beside “Keep subscription”.

## States

| State | What the project does |
| --- | --- |
| Under way | Return the promise from `onConfirm`. The button is busy until it is settled. A person can close the dialog in the meantime, and the work goes on. |
| Done | Nothing. The dialog closes. Say so with `toast` when the page does not show it. |
| Failed | Let the promise fail. The dialog stays and says that it did not work, or shows `error`. If a person has closed it by then, the project says so on the page. |
| The phrase is wrong | Nothing. The dialog says so at the field. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab, Shift Tab | Move among what is in the dialog, and never out of it. |
| Escape | Closes it and changes nothing. |
| Enter | Presses the button that has the focus. In the field for the phrase: confirms. |

## Accessibility

- It is an alert dialog: title, description and the list are read when it opens.
- The focus starts on the button that changes nothing, or in the field for the phrase. Enter pressed too often then loses nothing.
- A press beside it does not close it. The question wants an answer.
- When the thing is gone and with it the button that opened the dialog, the focus goes to what stands in its place: the next row of the list.

## Do and do not

- Do say what will be lost, with names and numbers. That is what the question is for.
- Do not ask twice, and do not ask again “Are you sure?” after the phrase was typed.
- Do not use `phrase` for a single row. It is for a project, an organization, a database.

```tsx wrong
<ConfirmDialog
  title="Are you sure?"
  description="Please confirm."
  action="Yes"
  trigger={<Button intent="danger">Delete machine</Button>}
  onConfirm={remove}
/>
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

<!-- generated: for-styles ConfirmDialog -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="confirm-dialog"]` |  | always | The surface above the page. There while the dialog is open. Family `dialog`. |
| `scrim` | `[data-livery="confirm-dialog.scrim"]` | `document` | always | Covers what is behind it, a dialog included. |
| `title` | `[data-livery="confirm-dialog.title"]` | `root` | always | Holds the question. |
| `description` | `[data-livery="confirm-dialog.description"]` | `root` | always | Holds the description. |
| `list` | `[data-livery="confirm-dialog.list"]` | `root` | `items` | Holds the list of what will be lost, and scrolls when there is more than fits. |
| `entry` | `[data-livery="confirm-dialog.entry"]` | `list` | always, one for each entry | One kind of thing that will be lost. |
| `count` | `[data-livery="confirm-dialog.count"]` | `entry` | the entry has a `count`, one for each entry | Holds how many there are. |
| `error` | `[data-livery="confirm-dialog.error"]` | `root` | `error` is given, or the promise of `onConfirm` was rejected | Says why it did not work. |
| `actions` | `[data-livery="confirm-dialog.actions"]` | `root` | always | Holds the two buttons, and nothing else. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `list` | `[data-overflowing]` | the list is higher than the room there is | There is more in the list than fits, and it scrolls. | free |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `root`, `scrim`, `error` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `entry` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `root`, `scrim`, `error` | `data-ending-style` |
| [failure](../spec/motion.md#moments) | `root` | `data-outcome="failure"` |

Movement: When it has worked, it goes.

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `ConfirmDialog.cancel` | Cancel | 取消 | The button that leaves everything as it is. |
| `ConfirmDialog.close` | Close | 关闭 | The same button while the work is under way, which closing does not stop. |
| `ConfirmDialog.typePhrase` | Type “{phrase}” to confirm | 输入“{phrase}”以确认 | The label of the field for the phrase. |
| `ConfirmDialog.wrongPhrase` | Type exactly “{phrase}”. | 请准确输入“{phrase}”。 | Shown at the field when something else was typed. |
| `ConfirmDialog.failed` | It did not work. Try again. | 操作没有成功，请重试。 | Shown when it did not work and the project does not say why. |
| `ConfirmDialog.discardTitle` | Discard what you entered? | 放弃已输入的内容？ | Asked by a `Dialog` or a `Drawer` that is `changed` and about to close. |
| `ConfirmDialog.discardDescription` | It has not been saved. | 这些内容还没有保存。 | Under that question. |
| `ConfirmDialog.discard` | Discard | 放弃 | The button that discards it. |
| `ConfirmDialog.keep` | Keep editing | 继续编辑 | The button that goes back to it. |

<!-- /generated -->

- In a window narrower than 40rem it is as wide as the window and keeps its height, unlike `Dialog`. The page behind it shows what the question is about.
- A long list scrolls by itself, so that the question and the buttons stay in view.
- `actions` holds the button that does it and then the way out. A style can turn them around, with the structure of the part `actions`.
