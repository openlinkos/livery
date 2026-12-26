# OneTimeCodeInput

Takes the digits of a second factor.

## When to use

- A code of a few digits that an app shows or that was sent to a person, and that is typed in once.

## When not to use

| Instead of a code input for | Use |
| --- | --- |
| A password | `SecretInput` |
| A recovery code with letters in it | `TextInput` |
| A number that is counted or compared | `NumberInput` |
| A phone number, a customer number | `TextInput` |

## Examples

The code is checked as soon as the last digit is there.

```tsx
<Field label="Code" help="From your authenticator app.">
  <OneTimeCodeInput
    onValueCommit={(code) => fetch("/api/second-factor", { method: "POST", body: code })}
  />
</Field>
```

After a wrong code the project empties the input and says what was wrong.

```tsx
function SecondFactor() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const check = async (code: string) => {
    setBusy(true);
    const answer = await fetch("/api/second-factor", { method: "POST", body: code });
    setBusy(false);
    if (answer.ok) return;
    setCode("");
    setError("This code is not right, or it is too old. Enter the one that is shown now.");
  };
  return (
    <Field label="Code" error={error}>
      <OneTimeCodeInput
        value={code}
        onValueChange={setCode}
        onValueCommit={check}
        disabled={busy}
      />
    </Field>
  );
}
```

## Props

<!-- generated: props OneTimeCodeInput -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `value` | string |  | The digits so far, when the project keeps them. Set it to an empty text after a wrong code. |
| `defaultValue` | string |  | The digits at the start, when the input keeps them itself. |
| `onValueChange` | `(value: string) => void` |  | Called with the digits so far at every change. |
| `onValueCommit` | `(value: string) => void` |  | Called once with the whole code as soon as the last digit is there. Check it then, without waiting for a button. |
| `length` | number |  | How many digits the code has. 6 when it is left out, as almost all codes have. |
| `label` | text |  | Its name when it does not stand in a `Field`. It is spoken, not shown. |
| `name` | string |  | Its name in the data of a form. |
| `disabled` | boolean | `false` | It cannot be used now, while the code is being checked for instance. |

`ref` gives the part `digit`, an `HTMLInputElement`.

<!-- /generated -->

## Content

- The label is “Code”. The `help` says where the code comes from: “From your authenticator app.”, “We sent it to a•••@example.com.”
- The `error` says what to do: “This code is not right, or it is too old. Enter the one that is shown now.”

## States

| State | What the project does |
| --- | --- |
| Complete | Checks the code in `onValueCommit`. |
| Being checked | Sets `disabled`, so that nothing is typed into a code that is on its way. |
| Wrong | Empties the `value`, gives the `Field` an `error`, and moves the focus to the first box with the `ref`. |
| Too many attempts | Sets `disabled` and says when to try again. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the first empty box. The boxes are one stop. |
| A digit | Fills the box and goes on to the next one. |
| Backspace | Empties the box, or the one before it. With Ctrl or ⌘ all of them. |
| Left, arrow right, Home, End | Move between the boxes that are filled. |

## Accessibility

- In a `Field` the name comes from there. Alone it needs `label`. The first box has this name, the others say which digit they stand for.
- A phone offers the code from a message, and a password manager fills in its own.
- A code can be pasted into any box, with spaces and hyphens in it.
- There has to be another way for people who do not have their phone: a recovery code, with a `Link` to it beside the input.

## Do and do not

- Do check the code when it is complete. A button is not needed.
- Do take the last code and the next one too. Clocks differ, and people are slow.
- Do not hide the digits. The code is worthless a moment later.
- Do not put six `TextInput`s beside each other. Pasting, Backspace and filling in would not work.

```tsx wrong
<TextInput label="Code" placeholder="000000" />
```

```tsx
<OneTimeCodeInput label="Code" name="code" />
```

## For styles

<!-- generated: for-styles OneTimeCodeInput -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="one-time-code-input"]` |  | always | Holds the digits. |
| `digit` | `[data-livery="one-time-code-input.digit"]` | `root` | always, one for each entry | The box for one digit. Family `field`. Acts by keyboard and pointer. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `digit` | `[data-disabled]` | `disabled` | It cannot be used. | visible |
| `digit` | `[data-required]` | it stands in a `Field` with `required` | It has to be filled in. | free |
| `digit` | `[data-invalid]` | it stands in a `Field` with an `error` | The code was not accepted. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [hover](../spec/motion.md#moments) | `digit` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [focus](../spec/motion.md#moments) | `digit` | `:focus-visible` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `OneTimeCodeInput.digit` | Digit {number} of {count} | 第 {number} 位，共 {count} 位 | The name of every box but the first, which has the name of the whole. |

<!-- /generated -->

- Each box is an input of the family `field`, so the focus shows on the box itself.
- With six or nine digits the base leaves a wider gap after every third box.
