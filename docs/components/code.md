# Code

Something a machine wrote, in a line: an ID, a version, a command.

## When to use

- An ID, a version, an address, a path, the name of a file or a variable: in a sentence, in a table, as the value of a fact.
- A command that fits into one line.

## When not to use

| Instead of code for | Use |
| --- | --- |
| Several lines, or a command that people copy as a step of a guide | `CodeBlock` |
| What a program wrote while it ran | `LogViewer` |
| Keys to press | `Shortcut` |
| A secret | `SecretInput` |
| The name that a person gave to an object | `Identity`, `Link`, or plain text |

## Examples

```tsx
<Code>10.0.0.4</Code>
```

With a button, for what people paste somewhere else:

```tsx
<Code copy>systemctl restart nginx</Code>
```

The text is one string. Put together what belongs together.

```tsx
function Version({ version }: { version: string }) {
  return <Code>{`v${version}`}</Code>;
}
```

## Props

<!-- generated: props Code -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `children` | string | **required** | The text, exactly as the machine wrote it. One string, so put pieces together first. |
| `copy` | boolean | `false` | Has a button that copies the text. For what people paste somewhere else: an address, a key, a command. |

`ref` gives the root, an `HTMLSpanElement`.

<!-- /generated -->

## Content

- Exactly what the machine wrote: no quotation marks around it, no full stop in it, no capitals changed.
- Leave the `$` before a command out. It would be copied.
- An ID that nobody reads to the end can be shortened by the project. Then use a `CopyButton` beside it that copies the whole.

## States

It has none. The button shows itself that it copied. Where a value is missing, write words instead: “None”, not an empty `Code`.

## Keyboard

The text does not take the focus. With `copy`, Tab moves to the button, and Enter and Space copy.

## Accessibility

- It is marked as code, and as something that a browser must not translate.
- The button is named after the text. The name repeats the first 24 characters of a longer one.
- A long text wraps at any character, so that all of it can be read. It runs from left to right in every language.

## Do and do not

- Do use it for everything a machine wrote, everywhere, so that people know what can be searched and pasted.
- Do not use it to make a word stand out, or for figures and times in a sentence.
- Do not use `copy` in every row of a table when only one column is ever copied.

```tsx wrong
<Code>"v2.14.0"</Code>
```

```tsx
<Code>v2.14.0</Code>
```

## For styles

<!-- generated: for-styles Code -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="code"]` |  | always | The text and the button. |
| `text` | `[data-livery="code.text"]` | `root` | always | Holds the text. |

Movement: Only words.

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Code.copy` | Copy {text} | 复制 {text} | The name of the button. A long text is shortened. |

<!-- /generated -->

- It stands in running text. A ground or an edge around `text` must not make the line higher.
- With `copy`, the root sets the density `compact` for the `CopyButton` in it.
