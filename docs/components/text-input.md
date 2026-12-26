# TextInput

Takes one line of text.

## When to use

- A name, an address, a path, a short note.

## When not to use

| Instead of a text input for | Use |
| --- | --- |
| Several lines | `Textarea` |
| A number | `NumberInput`; for a length of time `DurationInput` |
| A password or a key | `SecretInput` |
| Words to search for | `SearchInput` |
| One of a known list | `Select`, or `Combobox` for long lists |
| A day or a time | `DateTimeInput` |

## Examples

In a form it stands in a `Field`, which names it.

```tsx
<Field label="E-mail">
  <TextInput type="email" name="email" autoComplete="email" />
</Field>
```

What is always the same stands before or after the text, and is not part of the value.

```tsx
<Field label="Address" help="Where people open the service.">
  <TextInput prefix="https://" suffix=".example.com" defaultValue="grafana" />
</Field>
```

Without a field it needs a `label`, which is read and not shown.

```tsx
<TextInput label="Name of the new tag" placeholder="production" icon="tag" />
```

## Props

<!-- generated: props TextInput -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `value` | string |  | The text, when the project keeps it. |
| `defaultValue` | string |  | The text at the start, when the input keeps it itself. |
| `onValueChange` | `(value: string) => void` |  | Called with the new text at every change. |
| `type` | `"text"` \| `"email"` \| `"url"` \| `"tel"` | `"text"` | What is typed, which decides the keyboard on a phone. For numbers, secrets, searches and dates there are other components.<br>`text`: Any text.<br>`email`: An e-mail address.<br>`url`: A web address.<br>`tel`: A phone number. |
| `label` | text |  | Its name when it does not stand in a `Field`. It is spoken, not shown. |
| `placeholder` | text |  | An example of an answer. Never the label or a rule: it is gone when typing starts. |
| `icon` | [icon name](../spec/conventions.md#icons) |  | An icon at the start, for what kind of thing is typed. |
| `prefix` | text |  | Fixed text before what is typed: “https://”. Not part of the value. |
| `suffix` | text |  | Fixed text after what is typed: “.example.com”, a unit. Not part of the value. |
| `name` | string |  | Its name in the data of a form. |
| `autoComplete` | string |  | What a browser may fill in, in the words of HTML: `email`, `username`, `organization`, `off`. |
| `disabled` | boolean | `false` | It cannot be used now, and is not sent with a form. |
| `readOnly` | boolean | `false` | It can be read, focused and copied, and not changed. |

`ref` gives the part `control`, an `HTMLInputElement`.

<!-- /generated -->

## Content

- `placeholder` is an example of a right value: “api-gateway”. It is not an instruction and not the label. Leave it out when the label says enough.
- `prefix` and `suffix` are short and never change: a unit, a protocol, a domain.

## States

| State | What the project does |
| --- | --- |
| `disabled` | The value does not matter now, and it is not sent with the form. |
| `readOnly` | The value matters and cannot be changed here. It can still be focused, copied and sent. |
| Required, wrong | Said by the `Field` around it. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the input. A disabled one is skipped, a read-only one is not. |
| Enter | Sends the form it stands in. |

Everything else is what the browser does in a text field.

## Accessibility

- In a `Field` the name comes from there. Alone it needs `label`.
- `autoComplete` helps people who cannot type well. Set it wherever [the browser knows the kind of value](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#autofill).
- A press anywhere on the frame, the prefix included, moves the focus to the text.

## Do and do not

- Do use `defaultValue` when the value is only needed as the form is sent, and `value` with `onValueChange` when something else on the page depends on it. Never both.
- Do not cut or correct the value while a person types. Do it when the form is sent.
- Do accept a value with spaces around it. People paste. Take the spaces off when the form is sent.

```tsx wrong
<TextInput label="Host" onChange={(event) => setHost(event.target.value)} />
```

```tsx
function Host() {
  const [host, setHost] = useState("");
  return <TextInput label="Host" value={host} onValueChange={setHost} />;
}
```

## For styles

<!-- generated: for-styles TextInput -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="text-input"]` |  | always | The frame. Pressing it leads to the control. Family `field`. |
| `icon` | `[data-livery="text-input.icon"]` | `root` | `icon` | Holds the icon. |
| `prefix` | `[data-livery="text-input.prefix"]` | `root` | `prefix` | Holds the text before. |
| `control` | `[data-livery="text-input.control"]` | `root` | always | Where one types. Acts by keyboard and pointer. |
| `suffix` | `[data-livery="text-input.suffix"]` | `root` | `suffix` | Holds the text after. |

| On | Choice |
| --- | --- |
| `root` | `[data-type="text"]` `[data-type="email"]` `[data-type="url"]` `[data-type="tel"]`. They may look alike: It decides how the browser helps with typing. |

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
- `text-input.control` has no frame of its own and fills the height.
