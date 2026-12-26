# SaveBar

Says what was changed and not saved, and saves or discards it.

## When to use

- On a page of settings or a long form where a person changes a few of many fields, in any order.
- On an editor that keeps what was typed until it is saved.

## When not to use

| Instead of a save bar for | Use |
| --- | --- |
| Something new that is filled in once | `Form` with its buttons under it |
| One switch or one choice that counts at once | `Switch` or `Select`, and `toast` to say so |
| Fields in a dialog | `Dialog` with `changed` |
| Something done to the picked rows of a table | `BulkBar` |

One page has one of the two: a bar for everything, or changes that count at once. Never both.

## Examples

The project knows what was saved last and what is there now. The bar shows the difference and is gone when there is none.

```tsx
function NameSetting({ saved, save }: { saved: string; save: (name: string) => Promise<void> }) {
  const [name, setName] = useState(saved);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <Field label="Name">
        <TextInput value={name} onValueChange={setName} />
      </Field>
      <SaveBar
        items={name === saved ? [] : [{ id: "name", label: "Name", before: saved, after: name }]}
        busy={busy}
        onSave={() => {
          setBusy(true);
          save(name).finally(() => setBusy(false));
        }}
        onDiscard={() => setName(saved)}
      />
    </>
  );
}
```

Saving does more than that, and the button says so.

```tsx
<SaveBar
  items={[{ id: "memory", label: "Memory", before: "4 GB", after: "8 GB" }]}
  action="Save and restart"
  onSave={saveAndRestart}
  onDiscard={discard}
/>
```

Without `onSave`, the button sends the form that the bar stands in. The checks of the form then work as with any other button.

```tsx
<SaveBar items={[{ id: "owner", label: "Owner" }]} onDiscard={discard} />
```

## Props

<!-- generated: props SaveBar -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `items` | list of entries, see below | **required** | What was changed and is not saved, in the order of the page. The bar is there as long as this is not empty. |
| `action` | text |  | The words of the button that saves. Only when saving does more than that: “Save and restart”. |
| `onSave` | `() => void` |  | Called when a person saves. Without this the button sends the form that the bar stands in. |
| `onDiscard` | `() => void` |  | Called when a person discards. The project puts back what was saved last. |
| `busy` | boolean | `false` | The changes are being saved. They cannot be discarded meanwhile. |
| `error` | text |  | Why saving failed, and what to do about it. What concerns one field is the `error` of its `Field`. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Tells the changes apart. |
| `label` | text | **required** | What was changed: the label of the field. |
| `before` | text |  | What it was, for short values. Leave it out for long ones, and for secrets always. |
| `after` | text |  | What it will be. |

`ref` gives the root, an `HTMLElement`.

<!-- /generated -->

## Content

- `label` is the label of the field, word for word, so that a person finds it.
- `before` and `after` are for short values: a name, a number, an option. For a long text the label is enough.
- Never give a secret as a value. The label is enough.
- `error` says what went wrong and what to do. What was typed stays.

## States

| State | What it looks like | What the project does |
| --- | --- | --- |
| Nothing changed | It is not there. | Gives an empty list. |
| Changed | The number of changes and the first three of them. | Gives the list again with each change. |
| Saving | The button turns. Discard is not available. | Sets `busy`. |
| Failed | The reason stands in the bar, and everything is as it was typed. | Sets `error`. |
| Saved | It is gone. | Gives an empty list, and says it with `toast` if the page does not show it. |

Someone may leave the page with changes that are not saved. Only the project knows its pages, so it asks: with its router inside the product, and with `beforeunload` when the tab is closed.

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Leads from the last field to the bar: first Save, then Discard. |
| Enter | In a field: saves, when the bar stands in a form and has no `onSave`. |

There is no key for saving. The browser has one of its own, and a product that wants another gives it to its commands.

## Accessibility

- It says once that there are changes when it appears, and again when it is saving. It does not speak with every letter.
- It is a region with the number of changes as its name.
- What has the focus is moved out from behind the bar.
- When it goes, the focus goes back to the field that had it.

## Do and do not

- Do put it after everything that it saves, in the same container. It stays at the lower edge while that is in view.
- Do take a change off the list when the old value is typed again.
- Do not ask before discarding. The bar shows what is lost.
- Do not leave it there with nothing to save.

```tsx wrong
<SaveBar items={[{ id: "all", label: "Something was changed" }]} onSave={save} />
```

```tsx
<SaveBar
  items={[
    { id: "region", label: "Region", before: "eu-central-1", after: "eu-west-1" },
    { id: "key", label: "Key for the backups" },
  ]}
  onSave={save}
  onDiscard={discard}
/>
```

## For styles

<!-- generated: for-styles SaveBar -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="save-bar"]` |  | `items` | The bar, at the lower edge of what scrolls, or under the content. |
| `title` | `[data-livery="save-bar.title"]` | `root` | always | Says how many changes are not saved, or that they are being saved. |
| `list` | `[data-livery="save-bar.list"]` | `root` | always | The list of the first three changes. |
| `entry` | `[data-livery="save-bar.entry"]` | `list` | always, one for each entry | One change, on one line. What does not fit is cut off. |
| `label` | `[data-livery="save-bar.label"]` | `entry` | always, one for each entry | What was changed. |
| `before` | `[data-livery="save-bar.before"]` | `entry` | the entry has a `before`, one for each entry | What it was. |
| `arrow` | `[data-livery="save-bar.arrow"]` | `entry` | the entry has a `before` and an `after`, one for each entry | Leads from what it was to what it will be. |
| `after` | `[data-livery="save-bar.after"]` | `entry` | the entry has an `after`, one for each entry | What it will be. |
| `rest` | `[data-livery="save-bar.rest"]` | `list` | there are more than three changes | Says how many others there are. |
| `error` | `[data-livery="save-bar.error"]` | `root` | `error` | Why saving failed. |
| `actions` | `[data-livery="save-bar.actions"]` | `root` | always | Holds the two buttons. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-busy]` | `busy` | The changes are being saved. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `root`, `error`, `entry` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `root`, `error`, `entry` | `data-ending-style` |
| [reorder](../spec/motion.md#moments) | `entry` | `data-moving`, with `--livery-move-x` and `--livery-move-y` |
| [change](../spec/motion.md#moments) | `after` | `data-changing` |
| [load](../spec/motion.md#moments) | `root` | `data-busy`, or the part that says so |
| [success](../spec/motion.md#moments) | `root` | `data-outcome="success"` |
| [failure](../spec/motion.md#moments) | `root` | `data-outcome="failure"` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `SaveBar.changed` | Changes not saved: {count} | 未保存的更改：{count} 项 | The title of the bar. |
| `SaveBar.saving` | Saving the changes | 正在保存更改 | The title while the changes are being saved. |
| `SaveBar.there` | There are changes that are not saved. | 有尚未保存的更改。 | Read out when the bar appears. |
| `SaveBar.becomes` | becomes | 改为 | Read in place of the arrow between what it was and what it will be. |
| `SaveBar.none` | empty | 空 | In place of a value that is empty. |
| `SaveBar.rest` | {count} more | 另有 {count} 项 | Stands after the first three changes. |
| `SaveBar.save` | Save changes | 保存更改 | The button that saves. |
| `SaveBar.discard` | Discard | 放弃更改 | The button that discards. |

<!-- /generated -->

- It has to stay at the lower edge of what scrolls, or people do not find it. The layer is `sticky`.
- When everything was saved it leaves with `data-outcome="success"`, so there is a moment to say so. When it was not, it stays and has `data-outcome="failure"`.
- `entry` stays on one line. A long value must not push the buttons away.
