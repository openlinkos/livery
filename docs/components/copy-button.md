# CopyButton

Copies a text and says that it did.

## When to use

- Beside a text that people paste somewhere else: an address, a token, a command.
- In a dialog that shows a key once, with its words: `emphasis="normal"`.
- For a secret that the page does not hold. `text` is then a function that fetches it.

## When not to use

| Instead of a copy button for | Use |
| --- | --- |
| An ID, an address or a command in a line | `Code` with `copy`, which has the button |
| A block of code | `CodeBlock`, which has the button |
| A secret that can also be revealed | `SecretInput`, which has the button |
| Making a second object like this one | `Button` with the icon `duplicate` |
| Saving a file | `Button` with the icon `download` |

## Examples

```tsx
<CopyButton text="api-gateway.example.com" label="Copy the address" />
```

With words, where copying is the point:

```tsx
<CopyButton text="lvy_4f7c2a" label="Copy the token" emphasis="normal" />
```

A secret is fetched when the button is pressed, and is never on the page.

```tsx
function CopyPassword({ item }: { item: string }) {
  const fetchPassword = async () => {
    const answer = await fetch(`/api/vault/${item}/password`);
    if (!answer.ok) throw new Error(answer.statusText);
    return answer.text();
  };
  return <CopyButton text={fetchPassword} label={`Copy the password of ${item}`} />;
}
```

## Props

<!-- generated: props CopyButton -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `text` | `string \| (() => string \| Promise<string>)` | **required** | What is copied. A function when the page does not have the text: a secret that is fetched when it is asked for. Empty when there is nothing to copy; the button is then disabled. |
| `label` | text | **required** | What it copies, as a verb with its object: “Copy the token”. |
| `emphasis` | `"normal"` \| `"quiet"` | `"quiet"` | `quiet` beside the text that it copies: only an icon, with the label in a tip. `normal` when copying is what a person came for: with its words.<br>`normal`: It is one of a few things on the page that a person looks for.<br>`quiet`: It is repeated, or stands beside something more important. |

`ref` gives the root of the `Button` or `IconButton` in it, an `HTMLButtonElement`.

<!-- /generated -->

## Content

- `label` is a verb with its object: “Copy the token”, “Copy the address of db-primary”. In a list it names the row, or a screen reader reads “Copy, Copy, Copy”.
- `text` is copied as it is, spaces and lines included. Leave out what is only there for people: the `$` before a command, thin spaces in a number.

## States

| State | What brings it about |
| --- | --- |
| `busy` | `text` is a function and has not answered. The component shows it and ignores presses |
| `copied` | It was pressed and the text is on the clipboard. Two seconds later it is as before |
| Not copied | The function threw, or the browser refused. Stands beside the button until it is pressed again. Throw an error in the function when the answer is not the text |
| Disabled | `text` is empty |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the button. |
| Enter, Space | Copy. The focus stays. |

## Accessibility

- “Copied” is spoken politely, every time. The name of the button does not change.
- That the text was not copied is shown in words and spoken.
- It also copies on a page that is not served with HTTPS, where browsers do not offer the clipboard.

## Do and do not

- Do put it directly after what it copies.
- Do not show a toast as well. The button says that it copied.
- Do not copy anything else than what the label says. A shortened ID copies the whole one, and the label says so.

```tsx wrong
<IconButton icon="copy" label="Copy" onPress={() => navigator.clipboard.writeText(token)} />
```

```tsx
<CopyButton text="lvy_4f7c2a" label="Copy the token" />
```

## For styles

<!-- generated: for-styles CopyButton -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="copy-button"]` |  | always | Holds the button: an `IconButton` when quiet, a `Button` otherwise. |
| `problem` | `[data-livery="copy-button.problem"]` | `root` | the browser did not allow it, or the text could not be fetched | Says beside the button that the text could not be copied. |

| On | Choice |
| --- | --- |
| `root` | `[data-emphasis="normal"]` `[data-emphasis="quiet"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-busy]` | `text` is a function that has not answered yet | The text is being fetched. | visible |
| `root` | `[data-copied]` | the button was pressed | The text was copied. Goes away after two seconds. | The icon becomes a tick, and the words say so. |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `problem` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `problem` | `data-ending-style` |
| [success](../spec/motion.md#moments) | `root` | `data-outcome="success"` |
| [failure](../spec/motion.md#moments) | `root` | `data-outcome="failure"` |

Movement: The icon in the button becomes the check, as in every button.

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `CopyButton.copied` | Copied | 已复制 | Spoken when the text was copied. |
| `CopyButton.failed` | Not copied. Try again. | 未能复制，请重试。 | Shown and spoken when it was not. |

<!-- /generated -->

- The button inside is an `IconButton` or a `Button` and looks like all others. While `copied` holds, its icon is `check`.
- `problem` stands after the button and may wrap under it.
