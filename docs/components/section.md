# Section

A named part of a page or a form.

## When to use

- Parts of a page that a person looks for by name: “Notifications”, “Offline machines”.
- Groups of fields in a long form.

## When not to use

| Instead of a section for | Use |
| --- | --- |
| The title of the page | `PageHeader` |
| One of many objects beside each other | `Card` |
| Names and values that are read together | `FactList` in a section |
| Something above the page | `Dialog`, `Drawer` |
| Views of which one is shown at a time | `Tabs` |

## Examples

The section keeps the distance between the things in it.

```tsx
<Section title="Notifications" description="Who is told when a check fails.">
  <Field label="Channel">
    <TextInput name="channel" />
  </Field>
  <Field label="Repeat after" help="Until somebody has taken the alert on.">
    <TextInput name="repeat" suffix="min" />
  </Field>
</Section>
```

What can be done with all of it stands beside the title.

```tsx
<Section
  title="API keys"
  description="3 keys, one of them unused for 90 days"
  actions={<Button icon="add">New key</Button>}
>
  The table of keys
</Section>
```

A section can be one line with its actions, where the description says all there is to say. Rows of settings and the dangerous part of a page are built from these.

```tsx
<Section
  title="Delete this workspace"
  description="It is gone for all 41 people in it, with its machines, monitors and records."
  actions={<Button intent="danger">Delete</Button>}
/>
```

A section in another one gets a heading of the next level. Nobody has to say which.

```tsx
<Section title="Network">
  <Section title="Public address">203.0.113.7</Section>
  <Section title="Private address">10.0.4.12</Section>
</Section>
```

## Props

<!-- generated: props Section -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `children` | content |  | What belongs under the title: `Field`s, a table, text, further `Section`s. The section keeps the distance between them. Leave it out where `description` and `actions` say all, as for deleting something in the settings. |
| `title` | text | **required** | What the part is about, as a noun: “Notifications”. It is a heading, one level below the section or page around it. |
| `description` | content |  | One line under the title: what the settings in it are for, or the figure that sums the content up. |
| `actions` | content |  | What can be done with the whole section, as `Button`s or `IconButton`s, such as adding an entry, or what the section shows: a period, a `SegmentedControl`. What sends a form stands at the end of the form instead. |

`ref` gives the root, an `HTMLElement`.

<!-- /generated -->

## Content

- The title is a noun in one to three words, without a full stop.
- The description is one line. It says what the fields are for or sums the content up; it does not repeat the title in a sentence.
- Longer explanations belong to the field that they are about, as its `help`.

## States

While the content is loading or when there is none, the content says so and the head stays.

In another `Section`, in a `Card` or in a dialog it is `nested`, and its title is smaller. It does so by itself.

## Keyboard

It does not take the focus. Tab goes through the actions first and then through the content.

## Accessibility

- It is a landmark with the name of its title, so that a screen reader can list the sections and jump to them.
- The heading is of level 2 on a page and one level lower in every `Section` or `Card` around it.
- Keep the number of sections on a page small. A list of twenty landmarks helps nobody.

## Do and do not

- Do give every section a title. Things without a name stand in a `Stack`.
- Do not put a section around a single field.
- Do not write a heading into the content.

```tsx wrong
<Stack>
  <strong>Network</strong>
  <Field label="Host">
    <TextInput name="host" />
  </Field>
</Stack>
```

```tsx
<Section title="Network">
  <Field label="Host">
    <TextInput name="host" />
  </Field>
</Section>
```

## For styles

<!-- generated: for-styles Section -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="section"]` |  | always | The whole section. |
| `head` | `[data-livery="section.head"]` | `root` | always | Holds the words and, at the end, the actions. The title has a line as high as a control, so that sections beside each other begin alike, with and without actions. |
| `words` | `[data-livery="section.words"]` | `head` | always | Holds the title and the line under it. |
| `title` | `[data-livery="section.title"]` | `words` | always | The heading. |
| `description` | `[data-livery="section.description"]` | `words` | `description` | Holds the line under the title. |
| `actions` | `[data-livery="section.actions"]` | `head` | `actions` | Holds the actions. |
| `content` | `[data-livery="section.content"]` | `root` | `children` | Holds what belongs under the title. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-nested]` | a title that is not that of the page stands above it | It stands in another `Section`, in a `Card` or in a dialog, so its title is smaller than the one above it. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `root` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `root` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `root` | `data-ending-style` |
| [reorder](../spec/motion.md#moments) | what is in it | `data-moving`, with `--livery-move-x` and `--livery-move-y` |

<!-- /generated -->

- It draws no surface in the base. A style may give it one, or a line above it; every section then has it, also one in another.
- The title has a line as high as a control. Keep that: it is what makes two sections beside each other begin alike when only one has a button. The room in this line counts as distance, so the gaps around it are smaller than they look.
- The title of a nested section must be told apart from the one above it by more than its place. The base makes it smaller.
- For the title beside the content, as on pages with settings, the root becomes a grid with two columns. `section.head` and `section.content` are its only children.
