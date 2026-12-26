# QrCode

A text as a picture that the camera of a phone reads.

## When to use

- To hand something to a phone: the key for an authenticator app, the address of a page or an app, the access to a network.

## When not to use

| Instead of a code for | Use |
| --- | --- |
| An address that is opened on the same device | `Link` |
| A text that is entered on another computer | `Code` with `copy`, or `CodeBlock` |

## Examples

Setting up an authenticator app. Whoever reads this on the phone itself cannot scan the picture, so the key stands under it.

```tsx
<Stack>
  <QrCode
    label="Code for the authenticator app"
    value="otpauth://totp/Example:ada?secret=EXAMPLEONLY&issuer=Example"
  />
  <FactList
    items={[
      { id: "key", label: "Or enter this key by hand", value: <Code copy>EXAM PLEO NLY</Code> },
    ]}
  />
</Stack>
```

## Props

<!-- generated: props QrCode -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | What it is for, such as “Code for the authenticator app”. It is read to those who do not see the picture, and is not shown. |
| `value` | text | **required** | What the phone reads: an address, or the text that an app expects. Keep it short: the longer it is, the finer the picture. At most 2,000 characters. |

`ref` gives the root, an `SVGSVGElement`.

<!-- /generated -->

## Content

- Always give the same thing as text as well: beside it for people to read, or as a `Link`.
- Say above it which app the phone has to open.
- Leave out of an address what it does not need. A short text gives large squares, which are read from further away.

## States

It has none. While the text is not there yet, show a `Skeleton` in its place.

## Keyboard

It does not take the focus.

## Accessibility

It is an image with the `label` as its name. What it says is of no use to a person who cannot see it, so the text beside it is required, not a courtesy.

## Do and do not

- Do not put a secret into it that is worth more than the moment: whoever takes a picture of the screen has it.
- Do not put a picture into the middle of it.
- Do not let it stand alone.

```tsx wrong
<QrCode label="Link to the app" value="https://app.example.com/get" />
```

```tsx
<Stack>
  <QrCode label="Link to the app" value="https://app.example.com/get" />
  <Link href="https://app.example.com/get">app.example.com/get</Link>
</Stack>
```

## For styles

<!-- generated: for-styles QrCode -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="qr-code"]` |  | always | The picture, a square with the quiet edge that a camera needs. It is dark on light in every mode, because many cameras read nothing else. |

| On | Value | What it says |
| --- | --- | --- |
| `root` | `--livery-modules` | How many squares stand beside each other, with the quiet edge. |

Movement: A picture that a camera reads.

<!-- /generated -->

- It is black on white in light and dark. This is part of what it is: a camera fails at other colours.
- Decide on the size and the frame. Give every square at least 3 pixels: with `--livery-modules` the style sheet can work out the width.
