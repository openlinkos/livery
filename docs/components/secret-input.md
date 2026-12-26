# SecretInput

Takes or shows a secret: reveal, copy, generate, strength.

## When to use

- A password: to sign in, or to set a new one.
- A key or a token of another system, which is pasted.
- A key that was just made and is shown once, to be copied.

## When not to use

| Instead of a secret input for | Use |
| --- | --- |
| The digits of a second factor | `OneTimeCodeInput` |
| A user name, an address, an ID | `TextInput` |
| A value that is no secret and is only to be copied | The value with a `CopyButton` beside it |
| Several lines, such as a private key | `Textarea` with `type="code"` |

## Examples

To sign in, the browser fills it in.

```tsx
<Field label="Password">
  <SecretInput name="password" autoComplete="current-password" />
</Field>
```

For a new password the project judges how strong it is, and says so in the same words everywhere.

```tsx
function NewPassword() {
  const [password, setPassword] = useState("");
  const strength = password.length < 8 ? "weak" : password.length < 14 ? "fair" : "strong";
  return (
    <Field label="New password" help="At least 8 characters. Longer is better than complicated.">
      <SecretInput
        autoComplete="new-password"
        value={password}
        onValueChange={setPassword}
        strength={password ? strength : undefined}
        generate
      />
    </Field>
  );
}
```

The key of another system is a `token`. When one is stored already, the `placeholder` says so.

```tsx
<Field label="API key" help="Leave it empty to keep the one that is stored.">
  <SecretInput type="token" name="key" placeholder="Unchanged" />
</Field>
```

A key that was just made can be revealed and copied, and not changed.

```tsx
<Field label="Your new key" help="It is shown only once. Copy it now.">
  <SecretInput type="token" value="lk_live_9f2c61a04e7b" readOnly />
</Field>
```

## Props

<!-- generated: props SecretInput -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `value` | string |  | The secret, when the project keeps it. |
| `defaultValue` | string |  | The secret at the start, when the input keeps it itself. |
| `onValueChange` | `(value: string) => void` |  | Called with the new secret at every change, also when it was generated. |
| `type` | `"password"` \| `"token"` | `"password"` | What kind of secret it is.<br>`password`: What a person knows by heart or keeps in a password manager. The browser may fill it in and offer to save it.<br>`token`: What a machine uses: a key, a token. The browser leaves it alone, and it stands in letters of one width. |
| `generate` | boolean | `false` | Offers a button that fills in a strong new one, shows it, and lets it be copied. For a secret that is made here, not for one that is typed again. |
| `strength` | `"weak"` \| `"fair"` \| `"strong"` |  | How hard it is to guess what is in it, for a new secret. The project judges it, because it knows the rules. Leave it out while the input is empty, and wherever nothing is chosen.<br>`weak`: It will be guessed. Do not accept it.<br>`fair`: It holds, and a longer one would be better.<br>`strong`: Nobody will guess it. |
| `label` | text |  | Its name when it does not stand in a `Field`. It is spoken, not shown. |
| `placeholder` | text |  | What applies when nothing is entered: “Unchanged” for a secret that is stored and not shown. Never the label. |
| `name` | string |  | Its name in the data of a form. |
| `autoComplete` | string |  | What a browser may fill in: `current-password` to sign in, which it is when left out, `new-password` where one is set. |
| `disabled` | boolean | `false` | It cannot be used now, and is not sent with a form. |
| `readOnly` | boolean | `false` | It is only shown: it can be revealed and copied, and not changed. For a key that was just made. |

`ref` gives the part `control`, an `HTMLInputElement`.

<!-- /generated -->

## Content

- The label names the secret, not the action: “Password”, “API key”.
- `help` says the rule before anyone breaks it: “At least 8 characters.”
- `placeholder` is for “Unchanged”. An example of a secret does not help, and dots look like a secret that is there.

## States

| State | What the project does |
| --- | --- |
| Empty, although one is stored | Never sends the stored secret to the page. Says “Unchanged” with `placeholder`, and keeps the stored one when the value is empty. |
| `strength` | Judges the value at every change. A `weak` one is also an `error` when the form is sent. |
| `readOnly` | Shows a secret that was just made. Says beside it whether it can be seen again. |
| `disabled` | The value does not matter now, and it is not sent with the form. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the input, then to the buttons that generate, copy and show it. |
| Enter, Space on a button | Presses it. |
| Enter in the input | Sends the form it stands in. |

## Accessibility

- In a `Field` the name comes from there. Alone it needs `label`.
- The button that shows the secret keeps its name and says whether it is pressed. The secret is hidden again when the form is sent.
- That something was copied, and the `strength`, are read out.
- When the browser does not allow copying, words beside the button say so. The secret stays hidden: only the person decides to show it.

## Do and do not

- Do let people paste. Never ask to type a secret twice: they can look at it.
- Do say how long it has to be. Do not ask for a capital, a digit and a sign.
- Do not show a stored secret again, not even with dots of the right number.
- Do not generate a secret that people have to know by heart.

```tsx wrong
<TextInput label="API key" defaultValue="lk_live_9f2c61a04e7b" />
```

```tsx
<SecretInput label="API key" type="token" placeholder="Unchanged" />
```

## For styles

<!-- generated: for-styles SecretInput -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="secret-input"]` |  | always | The frame. Pressing it leads to the control. Family `field`. |
| `control` | `[data-livery="secret-input.control"]` | `root` | always | Where one types. Acts by keyboard and pointer. |
| `strength` | `[data-livery="secret-input.strength"]` | `root` | `strength="weak"`, or `strength="fair"`, or `strength="strong"` | Says how hard it is to guess. |
| `buttons` | `[data-livery="secret-input.buttons"]` | `root` | always | Holds the buttons that generate, copy and reveal it. |
| `copy` | `[data-livery="secret-input.copy"]` | `buttons` | there is something in it, and it is `readOnly` or can be generated | Holds the button that copies it. |

| On | Choice |
| --- | --- |
| `root` | `[data-type="password"]` `[data-type="token"]`. They may look alike: It decides what the browser does with it. Hidden letters look alike. |
| `root` | `[data-strength="weak"]` `[data-strength="fair"]` `[data-strength="strong"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-revealed]` | the person has asked to see it | The secret can be read. | free |
| `root` | `[data-disabled]` | `disabled` | It cannot be used. | visible |
| `root` | `[data-readonly]` | `readOnly` | It cannot be changed. | visible |
| `root` | `[data-required]` | it stands in a `Field` with `required` | It has to be filled in. | free |
| `root` | `[data-invalid]` | it stands in a `Field` with an `error` | Its value was not accepted. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `strength` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `strength` | `data-ending-style` |
| [change](../spec/motion.md#moments) | `strength` | `data-changing` |
| [focus](../spec/motion.md#moments) | `control` | `:focus-visible` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `SecretInput.reveal` | Show | 显示 | The name of the button that shows the secret. It is pressed while it is shown. |
| `SecretInput.generate` | Generate | 生成 | The name of the button that makes a new secret. |
| `SecretInput.copy` | Copy | 复制 | The name of the button that copies it. |
| `SecretInput.strength` | Strength: {strength} | 强度：{strength} | Read out when the strength changes. |
| `SecretInput.weak` | weak | 弱 | The strength `weak`. |
| `SecretInput.fair` | fair | 中 | The strength `fair`. |
| `SecretInput.strong` | strong | 强 | The strength `strong`. |

<!-- /generated -->

- The frame is the root, of the family `field`. The focus shows on the frame.
- The family `field` makes the buttons in the frame small enough to fit into it.
- `secret-input.strength` says a word. Its colour may support it, and must not be the only sign.
