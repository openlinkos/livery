# Split

Puts a main part and a side part beside each other.

## When to use

- The page of an object, with its facts beside what happens to it.
- A list or a menu beside what is picked in it: the groups of a list, the pages of the settings.

## When not to use

| Instead of a split for | Use |
| --- | --- |
| The navigation of the product | `AppShell` |
| Looking at one entry without leaving the list | `Drawer` |
| Things of one kind beside each other | `Grid` |
| A label beside its control | `Field` with `labelPosition="beside"` |

## Examples

The side part stands at the end and takes a third.

```tsx
<Split side={<Section title="Machine">db-primary, eu-central-1</Section>}>
  <Section title="Log">No entries since yesterday.</Section>
</Split>
```

A menu stands at the start, because a person picks there what the main part shows.

```tsx
<Split
  sidePosition="start"
  sideWidth="quarter"
  side={
    <NavList
      label="Settings"
      current="security"
      items={[
        { id: "general", label: "General", href: "/settings/general" },
        { id: "security", label: "Security", href: "/settings/security" },
      ]}
    />
  }
>
  <Section title="Security">Two-factor sign-in is required for everyone.</Section>
</Split>
```

## Props

<!-- generated: props Split -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `children` | content | **required** | The main part: what a person came for. |
| `side` | content | **required** | The side part: what helps with the main part, such as facts, a menu or filters. Without room for both it stands above the main part when it is at the start, and under it otherwise. |
| `sidePosition` | `"start"` \| `"end"` | `"end"` | Where the side part stands.<br>`start`: Before the main part: a person picks there what the main part shows.<br>`end`: After the main part: it says more about what the main part shows. |
| `sideWidth` | `"quarter"` \| `"third"` \| `"half"` | `"third"` | How much of the width the side part takes. It takes more when it would become too narrow to read.<br>`quarter`: A menu, a few short facts.<br>`third`: Facts, a list, a form with one column.<br>`half`: Both parts matter the same: two texts to compare. |
| `gap` | `"normal"` \| `"wide"` \| `"section"` | `"wide"` | How closely the two parts belong together.<br>`normal`: Entries of one group: the fields of a form, the paragraphs of a text.<br>`wide`: Groups beside each other: cards, panels, columns.<br>`section`: Sections of a page. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

- Several things in one part stand under each other, as far apart as the two parts are. A `Stack` around them is only needed for another distance.
- In a narrow window a side part at the start stands above the main part. Keep it short there: a menu, a few filters.

## States

It has none.

## Keyboard

It does not take the focus. Tab goes through the part at the start first, and through all of it before it goes to the other one.

## Accessibility

- It is two plain `div` elements. What a part is, is said by what stands in it: a `Section` by its title, a `NavList` by its label.
- The parts are read and reached with Tab in the order in which they are seen, beside each other and under each other.

## Do and do not

- Do use `sidePosition="start"` only for something that decides what the main part shows.
- Do not put one split into another. If a page needs three parts, one of them is a `Drawer` or a page of its own.
- Do not repeat in the side part what the head of the page already says.

```tsx wrong
<Grid columns="2">
  <Section title="Log">No entries since yesterday.</Section>
  <Section title="Machine">db-primary</Section>
</Grid>
```

```tsx
<Split side={<Section title="Machine">db-primary</Section>}>
  <Section title="Log">No entries since yesterday.</Section>
</Split>
```

## For styles

<!-- generated: for-styles Split -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="split"]` |  | always | Holds both parts. It has no look of its own. |
| `main` | `[data-livery="split.main"]` | `root` | always | Holds the main part, one thing under the other. |
| `side` | `[data-livery="split.side"]` | `root` | always | Holds the side part, one thing under the other. |

| On | Choice |
| --- | --- |
| `root` | `[data-side-position="start"]` `[data-side-position="end"]` |
| `root` | `[data-side-width="quarter"]` `[data-side-width="third"]` `[data-side-width="half"]` |
| `root` | `[data-gap="normal"]` `[data-gap="wide"]` `[data-gap="section"]` |

Movement: Its two sides are there all the time. What stands in them moves.

<!-- /generated -->

- Both parts are as high as the higher one, so a line between them can be drawn on either.
- When there is no room for both is part of the behaviour. A style does not change `flex`, `flex-wrap` or the order.
