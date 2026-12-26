# Textarea

Takes several lines of text.

## When to use

- A description, a reason, a message to others.
- A key, a certificate, or a list with one entry in each line, which is pasted: with `type="code"`.

## When not to use

| Instead of a textarea for | Use |
| --- | --- |
| One line | `TextInput` |
| A list of short words, such as tags | `Combobox` with several values |
| A program or a long file that is written here | An editor for code. Livery has none |
| Text that is only shown | The text itself, or `CodeBlock` with a button to copy it |

## Examples

In a form it stands in a `Field`, which names it.

```tsx
<Field label="Reason" help="Everyone who gets the alert can read it.">
  <Textarea name="reason" />
</Field>
```

What a machine reads is not corrected, and stands in letters of one width.

```tsx
<Field label="Public key" help="Starts with “ssh-ed25519” or “ssh-rsa”.">
  <Textarea type="code" name="key" placeholder="ssh-ed25519 AAAAC3Nza… name@laptop" />
</Field>
```

Without a field it needs a `label`, which is read and not shown.

```tsx
<Textarea label="Comment" placeholder="What did you see?" />
```

## Props

<!-- generated: props Textarea -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `value` | string |  | The text, when the project keeps it. |
| `defaultValue` | string |  | The text at the start, when the control keeps it itself. |
| `onValueChange` | `(value: string) => void` |  | Called with the new text at every change. |
| `type` | `"text"` \| `"code"` | `"text"` | What is typed. Programs and long files are written in an editor for code, which Livery does not have.<br>`text`: Sentences for people.<br>`code`: Text for machines: a key, a certificate, JSON, a list of addresses. Nothing in it is corrected, and its columns line up. |
| `label` | text |  | Its name when it does not stand in a `Field`. It is spoken, not shown. |
| `placeholder` | text |  | An example of an answer. Never the label or a rule: it is gone when typing starts. |
| `name` | string |  | Its name in the data of a form. |
| `disabled` | boolean | `false` | It cannot be used now, and is not sent with a form. |
| `readOnly` | boolean | `false` | It can be read, focused and copied, and not changed. |

`ref` gives the part `control`, an `HTMLTextAreaElement`.

<!-- /generated -->

## Content

- `placeholder` is an example of a right value, or a short question. What the text has to look like stands in the `help` of the `Field`, where it stays.
- When the length is limited, the `help` says so: “At most 500 characters.” Text that is too long gets an `error`. It is never cut off.

## States

| State | What the project does |
| --- | --- |
| `disabled` | The value does not matter now, and it is not sent with the form. |
| `readOnly` | The value matters and cannot be changed here. It can still be focused, copied and sent. |
| Required, wrong | Said by the `Field` around it. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the control and out of it again. It never types a tab. |
| Enter | Starts a new line. It does not send the form. |

Everything else is what the browser does in a text field.

## Accessibility

- In a `Field` the name comes from there. Alone it needs `label`.
- It is three lines high when empty and grows with the text, up to a part of the window. A person can make it higher.

## Do and do not

- Do use `defaultValue` when the value is only needed as the form is sent, and `value` with `onValueChange` when something else on the page depends on it. Never both.
- Do not say with its height how much is expected. Say it in the `help`.
- Do not use `type="code"` for people's words: their spelling is no longer checked.

```tsx wrong
<TextInput label="Reason" placeholder="Please explain in a few sentences…" />
```

```tsx
<Field label="Reason" help="A few sentences. The team reads them later.">
  <Textarea name="reason" />
</Field>
```

## For styles

<!-- generated: for-styles Textarea -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="textarea"]` |  | always | The frame. It grows with the text. Family `field`. |
| `control` | `[data-livery="textarea.control"]` | `root` | always | Where one types. Acts by keyboard and pointer. |

| On | Choice |
| --- | --- |
| `root` | `[data-type="text"]` `[data-type="code"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-disabled]` | `disabled` | It cannot be used. | visible |
| `root` | `[data-readonly]` | `readOnly` | It cannot be changed. | visible |
| `root` | `[data-required]` | it stands in a `Field` with `required` | It has to be filled in. | free |
| `root` | `[data-invalid]` | it stands in a `Field` with an `error` | Its value was not accepted. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [hover](../spec/motion.md#moments) | `root` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [focus](../spec/motion.md#moments) | `control` | `:focus-visible` |

<!-- /generated -->

- The frame is the root, of the family `field`. The focus shows on the frame.
- The control carries the distance between the frame and the text, not the frame, because the bar for scrolling stands at the edge.
- A style may change the lowest and the highest height of `textarea.control`. In browsers without `field-sizing` it does not grow by itself, and `resize` is what is left.
