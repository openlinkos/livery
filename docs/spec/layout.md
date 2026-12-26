# Layout

Six components arrange other components. They are the only place where a project says something about distance and width, and they say it in words.

| Component | Puts things |
| --- | --- |
| `Page` | On one page, with a width |
| `Stack` | Under each other |
| `Inline` | Beside each other, in as many lines as it takes |
| `Grid` | Into columns of equal width |
| `Split` | Beside each other, as a main part and a side part |
| `ListDetail` | Beside each other, as a list and the entry that is picked in it |

`AppShell` holds the page. `Section`, `Card`, `Dialog` and the like arrange what is in them; a project does not add a `Stack` to give them room.

## Props

These are fixed. The definitions follow them.

| Component | Prop | Words | Default | Meaning |
| --- | --- | --- | --- | --- |
| `Stack` | `gap` | `none` `tight` `close` `normal` `wide` `section` | `normal` | How closely the things belong together |
| | `align` | `start` `center` `end` `stretch` | `stretch` | Where things of different width meet |
| `Inline` | `gap` | the same without `section` | `close` | |
| | `align` | `start` `center` `end` `baseline` | `center` | Where things of different height meet |
| | `distribute` | `start` `end` `between` | `start` | Where the room goes that is left: after them, before them, between them |
| `Grid` | `columns` | `"2"` `"3"` `"4"` `"6"` | `"3"` | The most that stand beside each other. There are fewer when there is no room |
| | `gap` | `tight` `close` `normal` `wide` | `wide` | |
| `Split` | `side` | content, required | | The side part |
| | `sidePosition` | `start` `end` | `end` | Where the side part stands |
| | `sideWidth` | `quarter` `third` `half` | `third` | How much of the width it takes |
| | `gap` | `normal` `wide` `section` | `wide` | |
| `Page` | `width` | `narrow` `regular` `wide` `full` | `wide` | How much room the content needs |
| | `header` | content | | The `PageHeader`. Left out only where an `EmptyState` is all there is |
| | `brand` | content | | The name of the product, for a page without an `AppShell` around it |
| `ListDetail` | `listWidth` | `third` `half` | `third` | How much of the width the list takes |
| | `detail` | content | | What is picked. Left out while nothing is |

All have `children`, and `ref` gives the root. Apart from `ListDetail`, which names what is picked and leads back to the list, none has a state, a name or a look. The distances are the token roles `space.*`, the widths `size.*`.

- `Split` puts the part at the end under the part at the start when there is no room for both, so that what is seen first is also read and reached first. `Inline` wraps. `Grid` has fewer columns. A project does not write for different windows.
- `Page` keeps the distance `section` between its children and room at its sides.
- They write plain `div` elements. What something means comes from the components in them. A `Page` with a `brand` is a `main`, because no `AppShell` is there to be one.

## Rules

- **Distance is between things, never on them.** A component has no margin around its root. What contains it decides.
- **A component is as wide as the room it is given,** wherever it stands. A project makes a form narrower by making its page narrower. Those [below](#a-width-of-their-own) have a width of their own instead.
- **Choose the word by how the things belong together,** not by how much room looks right. If the result looks wrong in one style, the style is wrong, or the word is.
- **No empty elements for distance,** no line breaks for it, no `Grid` with one entry.
- **Titles begin alike.** The title of a `Section` has a line as high as a control, so that it stands at one height with a search field, a button or another title beside it.
- **Within a component** the same holds for its CSS: `gap` on the container, from the roles `space.*`.

### A width of their own

These are as wide as what is in them, in a column too, because they stand in a line or because their answer has a known length:

<!-- generated: own-width -->

`Amount`, `Button`, `Checkbox`, `Code`, `CopyButton`, `DateTimeInput`, `DurationInput`, `Icon`, `IconButton`, `Identity`, `IdentityGroup`, `Link`, `NumberInput`, `ObjectSwitcher`, `OneTimeCodeInput`, `QrCode`, `SegmentedControl`, `Select`, `Shortcut`, `StatusBadge`, `Switch`, `Tag`, `Time`, `TimeRangeInput`.

<!-- /generated -->

A `Select` is as wide as its longest option, so that nothing moves when another is picked.

## Little room

A project does not write for different windows. What a component does with little room is part of the component:

| Component | With little room |
| --- | --- |
| `AppShell` | Below `medium` the navigation opens over the page, the areas first and then the pages |
| `NavList` in the `areas` of an `AppShell` | The first entries and the current one, and a button for the others |
| `Split` | The two parts stand under each other, in the order in which they are read |
| `ListDetail` | One of the two, with a way back |
| `Grid`, `Inline` | Fewer beside each other |
| `Table` | With less than 40rem, when its columns do not fit, a list: each row with its values below its name, each beside the label of its column. What a row opens stands under its entry, and rows under a row begin further in. With more room it scrolls sideways under the first column |
| `Dialog`, `Drawer` | Below `narrow` they fill the window |
| `Field` | Below `narrow` the label stands above the control |
| Charts | Fewer ticks and names. The plot keeps its height |
| `LogViewer`, `Diff` | Long lines go on in the next one |
| `CodeBlock`, a recording in a `Terminal` | They move sideways in themselves: where a line ends has a meaning |

- Nothing that is there in a wide window is missing in a narrow one. It may take a press more.
- A component looks at the room it has, not at the window, where it can stand in a narrow part of a wide page: `Table`, `ListDetail`, `Split`, `Grid`.
- The page itself never moves sideways.

[Conformance](conformance.md#whole-pages) says how a whole page is checked for this.

## A project's own components

A project has things that Livery does not know. It builds them from Livery's components, and only where that is not enough with elements and CSS of its own. Such CSS

- is in the layer `livery.project`,
- takes colours, distances, sizes and type from the token roles,
- selects only the project's own classes, never `data-livery`,
- places nothing around a component of Livery that one of the six could place.

A project's CSS that changes a component of Livery works until the next version of the style, and then nobody knows why it was there. If a component has to look different everywhere, that is a decision for `livery.brand`, by a token, or for the style. If it has to look different in one place, the word for what is different there is missing.
