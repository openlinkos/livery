# Button

Does something when pressed, or leads to a page when it has an address.

## When to use

- An action that a person decides on: save, restart, add a machine.
- A step that leads to a page and is the action of this page: “New machine” with an `href`.

## When not to use

| Instead of a button for | Use |
| --- | --- |
| Going to an object, a list or a document | `Link` |
| An action that an icon says well enough, in a toolbar or a row | `IconButton` |
| Turning a setting on or off | `Switch` |
| Switching between views | `Tabs` |
| More than three actions beside each other | `Menu` for the rest |

## Examples

The main action of a form stands first, the way out beside it.

```tsx
<Button intent="primary" onPress={createMachine}>Create machine</Button>
<Button href="/machines">Cancel</Button>
```

While the action is under way, the button is busy. The words stay the same.

```tsx
function Restart({ name, restart }: { name: string; restart: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const press = async () => {
    setBusy(true);
    await restart();
    setBusy(false);
  };
  return <Button icon="refresh" busy={busy} onPress={press}>{`Restart ${name}`}</Button>;
}
```

Something that cannot be undone opens a `ConfirmDialog`. The button only opens it.

```tsx
<Button intent="danger" onPress={openDeleteDialog}>Delete machine</Button>
```

## Props

<!-- generated: props Button -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `children` | content | **required** | What it does, as a verb with its object: “Delete machine”, not “OK”. |
| `intent` | `"neutral"` \| `"primary"` \| `"danger"` | `"neutral"` | What pressing it means.<br>`neutral`: An ordinary action.<br>`primary`: The main action of the page or dialog. At most one is in view.<br>`danger`: It deletes, stops or revokes something, and that cannot simply be undone. |
| `emphasis` | `"normal"` \| `"quiet"` | `"normal"` | How much it may call for attention.<br>`normal`: It is one of a few things on the page that a person looks for.<br>`quiet`: It is repeated, or stands beside something more important. |
| `icon` | [icon name](../spec/conventions.md#icons) |  | An icon before the words. Only where it helps to tell buttons apart. |
| `disabled` | boolean | `false` | The action is not available, and the button cannot be focused. Say why beside it. |
| `busy` | boolean | `false` | The action is under way. The button keeps the focus and ignores presses. |
| `submit` | boolean | `false` | Pressing it sends the form it stands in. Without this it never does. |
| `href` | string |  | The address it leads to. It is then a link that looks like a button, and can be opened in a new tab. |
| `onPress` | `() => void` |  | Called when it is pressed by pointer, keyboard or assistive technology. |

`ref` gives the root, an `HTMLElement`.

<!-- /generated -->

## Content

- A verb with its object: “Delete machine”, “Add key”. Two or three words. Alone on a small dialog the verb is enough: “Delete”.
- Never “OK”, “Yes”, “Submit” or “Click here”: a person has to know what happens without reading the text around it.
- Capital letter at the start only. No full stop. “…” at the end when the action asks for more before it does anything: “Rename…”.
- An icon only where it helps to tell buttons apart. In a row of buttons either all have one or none has.

## States

| State | What the project does |
| --- | --- |
| `disabled` | Say beside the button why the action is not available. If a person can put it right, keep the button enabled and say what is missing when it is pressed. |
| `busy` | Set it from the press until the answer is there. The button keeps its focus and its name and ignores presses. In a `Form` it then says for a moment how it ended. Elsewhere it does not know: say it with a toast, or on the page. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the button. A disabled one is skipped, a busy one is not. |
| Enter | Presses it. |
| Space | Presses it. Does nothing on a button with an `href`, which is a link. |

## Accessibility

- With `href` it is a link to assistive technology: it can be opened in a new tab, and it is announced as a link.
- A busy button is announced as busy. When the work is done, say so with `toast` or on the page. The button alone does not.

## Do and do not

- Do use at most one `primary` in view. If two actions seem equally important, neither is primary.
- Do put `danger` on the button that carries the action out. The one that opens the dialog may have it too. “Cancel” never has it.
- Do use `emphasis="quiet"` for actions that are repeated in every row or card.
- Do not set `disabled` while a form is incomplete. Let it be sent, and show what is missing.

```tsx wrong
<Button intent="primary" onPress={() => (window.location.href = "/machines")}>OK</Button>
```

```tsx
<Button intent="primary" href="/machines">Show machines</Button>
```

## For styles

<!-- generated: for-styles Button -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="button"]` |  | always | The button itself. Acts by keyboard and pointer. |
| `icon` | `[data-livery="button.icon"]` | `root` | `icon` and no `busy` | Holds the icon. Gives its place to the indicator. |
| `indicator` | `[data-livery="button.indicator"]` | `root` | `busy` | Shows that the action is under way. Understood when it stands still. |
| `label` | `[data-livery="button.label"]` | `root` | always | Holds the words. |

| On | Choice |
| --- | --- |
| `root` | `[data-intent="neutral"]` `[data-intent="primary"]` `[data-intent="danger"]` |
| `root` | `[data-emphasis="normal"]` `[data-emphasis="quiet"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-disabled]` | `disabled` | The action is not available. | visible |
| `root` | `[data-busy]` | `busy` | The action is under way. | visible |
| `root` | `[data-open]` | it is the `trigger` of something that is open | What it opens is there: a menu, a popover. | free |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `icon`, `indicator` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `icon`, `indicator` | `data-ending-style` |
| [hover](../spec/motion.md#moments) | `root` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `root` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `root` | `:focus-visible` |
| [load](../spec/motion.md#moments) | `indicator` | `data-busy`, or the part that says so |
| [success](../spec/motion.md#moments) | `root` | `data-outcome="success"` |
| [failure](../spec/motion.md#moments) | `root` | `data-outcome="failure"` |

Movement: It learns the outcome from the form, the question or the copy that it belongs to. A button that stands alone does not know it: the project says it with a toast.

<!-- /generated -->

- `button.indicator` stands where the icon stood, so that the button does not change its width by much.
- The words wrap when there is no room. Do not cut them.
