# Page

Holds everything on one page and gives it a width.

## When to use

- Once on every page, inside the `AppShell`.
- Alone in the window, with the `brand`, before a person has signed in: sign-in, setup, an invitation.

## When not to use

| Instead of a page for | Use |
| --- | --- |
| A named part of a page | `Section` |
| Something above the page | `Dialog`, `Drawer` |
| The frame with the navigation | `AppShell` around the page |

## Examples

The page keeps the distance between its children. Nothing has to be added for it.

```tsx
<Page header={<PageHeader title="Machines" description="12 machines, 3 of them offline" />}>
  <Section title="Offline">edge-fra, edge-sg and build-runner.</Section>
  <Section title="Online">9 machines.</Section>
</Page>
```

A form gets a narrower page, so that its fields are as wide as the answers.

```tsx
<Page width="narrow" header={<PageHeader title="New machine" />}>
  <Form
    onSubmit={(data) => fetch("/api/machines", { method: "POST", body: data })}
    actions={<Button submit intent="primary">Create machine</Button>}
  >
    <Field label="Name">
      <TextInput name="name" />
    </Field>
  </Form>
</Page>
```

Before a person has signed in there is no frame around the page. It says itself whose it is.

```tsx
<Page
  width="narrow"
  brand="Beacon"
  header={<PageHeader title="Sign in" description="With the address of your workspace account." />}
>
  <Form
    onSubmit={(data) => fetch("/api/sign-in", { method: "POST", body: data })}
    actions={<Button submit intent="primary">Sign in</Button>}
  >
    <Field label="E-mail">
      <TextInput type="email" name="email" autoComplete="username" />
    </Field>
  </Form>
</Page>
```

## Props

<!-- generated: props Page -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `children` | content | **required** | What is on the page, from top to bottom: `Section`s, a table, a `Grid`. The page keeps the distance of sections between them. |
| `header` | content |  | The `PageHeader`. Every page has one, except one that shows only an `EmptyState`: its title is then that of the page. |
| `brand` | content |  | The name of the product, for a page without an `AppShell` around it: sign-in, setup, an invitation. The page then fills the window and is the main part of the document. |
| `width` | `"narrow"` \| `"regular"` \| `"wide"` \| `"full"` | `"wide"` | How much room the content needs. With `full`, the last thing on the page also takes the height that is left.<br>`narrow`: A question, a short form, text to read.<br>`regular`: A form with two columns, the facts of one object.<br>`wide`: A table, a chart, two things side by side.<br>`full`: All the room there is: a terminal, a log. |

`ref` gives the root, an `HTMLElement`.

<!-- /generated -->

## Content

- Take the width by the content: `narrow` for a sign-in or a short form, `regular` for settings, `wide` for tables and charts, `full` for a terminal or a log.
- With `full`, the last child takes the height that is left in the window. Give the terminal or the log as the last one.

## States

The page has none. While its data is loading, the parts of the page say so: a table, a chart, a section each for itself. The head stays.

## Keyboard

It does not take the focus.

## Accessibility

In an `AppShell` it is a plain `div`: the landmark for the content comes from there, the heading from the `PageHeader`. With a `brand` it is the main part of the document itself.

## Do and do not

- Do use one page at a time, with one `PageHeader`.
- Do keep the same width on pages that a person changes between, such as the tabs of one object.
- Do not make one part of a page narrower by a second page in it.

```tsx wrong
<Page width="full">
  <PageHeader title="General" />
  <Section title="Address">https://status.example.com</Section>
</Page>
```

```tsx
<Page width="regular" header={<PageHeader title="General" />}>
  <Section title="Address">https://status.example.com</Section>
</Page>
```

## For styles

<!-- generated: for-styles Page -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="page"]` |  | always | The page, with the room at its sides. |
| `brand` | `[data-livery="page.brand"]` | `root` | `brand` | Holds the name of the product, above everything else. |
| `header` | `[data-livery="page.header"]` | `root` | `header` | Holds the head of the page. |

| On | Choice |
| --- | --- |
| `root` | `[data-width="narrow"]` `[data-width="regular"]` `[data-width="wide"]` `[data-width="full"]` |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [follow](../spec/motion.md#moments) | `header` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [reorder](../spec/motion.md#moments) | what is in it | `data-moving`, with `--livery-move-x` and `--livery-move-y` |

Movement: From page to page it has a movement of its own: see “From page to page”.

<!-- /generated -->

- The root is as wide as its room, and `padding-inline` keeps the content to its width in the middle. A style that wants the content at the start changes only `padding-inline`.
- A page with a `brand` is alone in the window: `[data-livery="page"]:has(> [data-livery="page.brand"])`. It is the place for a picture, a panel around the form, a ground of its own.
- A line from edge to edge under the head is a border or a shadow of the root, or of `page.header` with a negative margin as large as the padding.
