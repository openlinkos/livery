# Conventions

How every component is made. Where a rule can be checked by a machine, it is.

## Names

- A component is named by what it is for, not by how it looks: `Code`, not `Mono`; `Section`, not `Box`. `PascalCase` in code, words with hyphens in files and in the DOM: `IconButton`, `icon-button`.
- A control that takes a value ends in `Input` when it is typed into. Otherwise it has its usual name: `Select`, `Checkbox`, `Switch`.
- There are no sub-components. A project writes `<Tabs items={…} />`, not `<Tabs.List>`.

## Props

A prop says what is meant. There is no `className`, no `style`, no colour, no size, no `variant`.

### One name for one thing

Use these names, and no others, for these things. A component takes only those it needs.

| Name | Is |
| --- | --- |
| `children` | The main content. |
| `label` | The name of a control or an entry, as text. |
| `title`, `description` | The heading of a page, a section, a dialog, a notice, and the line under it. |
| `help`, `error` | What a `Field` says under its label, and what is wrong. Elsewhere `error` says in one sentence why the content is missing or old, or why the work failed. |
| `items` | Entries of one kind, as data. |
| `group` | The heading that an entry stands under. |
| `keywords` | What people type for an entry and is not in its label. |
| `empty` | What stands there when there are no entries: a sentence, or an `EmptyState`. Left out, the component has words of its own. |
| `actions` | What can be done with the whole, as buttons. The component decides where they stand. |
| `trigger` | The `Button` or `IconButton` that opens the component. |
| `icon` | The name of an icon. |
| `value`, `defaultValue`, `onValueChange` | What a person enters or picks. In a component that only shows something, `value` is the figure. |
| `search`, `defaultSearch`, `onSearchChange`, `onSearchCommit` | What a person looks for, in a component whose value is something else. |
| `open`, `defaultOpen`, `onOpenChange` | Whether something that opens is open. |
| `status` | In what condition something is. |
| `count` | How many there are, as a number. The component writes it the way the language does. |
| `measure`, `unit` | How a [figure](#figures) is written: a number, percent, money, bytes, seconds; and what it counts, as text: `ms`, `requests`. For money the code of the currency: `EUR`. |
| `at` | One moment: when something happened, or the place of a value on an axis of time. |
| `start`, `end` | Two moments. The second does not belong to it any more. |
| `shortcut` | The keys that do the same, as `mod+k`, `/` or `g i`. `mod` is ⌘ on a Mac and Ctrl elsewhere. |
| `href` | Where it leads. |
| `disabled`, `readOnly`, `required`, `busy` | As in the list of [states](#states). |
| `stale` | That the data may be out of date. |
| `name`, `autoComplete`, `placeholder` | As in HTML. |
| `onPress`, `onRemove`, `onRetry`, `onLoadMore` | What a person asks for. |

`busy` is the only word for "under way", also for content that is being loaded. What the component then shows is in [Loading, empty, failed, old](#loading-empty-failed-old).

### Kinds

- **A choice** is a closed list of words, each with a meaning in the definition. There is no `string` beside the list. If one of the words is right almost always, it is the default. If the prop has no default, leaving it out is a choice of its own, and the description says which.
- **Yes or no** is always no when left out. Name the prop for the exception: `disabled`, not `enabled`. Two booleans that exclude each other are one choice.
- **Words for people** are of the kind `text`, or `node` when they may contain a `Link` or `Code`. Prefer `text`.
- **Strings for machines** are of the kind `string`: addresses, IDs, what a person typed.
- **Moments** are ISO 8601 strings with a zone, **days** are `2026-03-01`, **lengths of time** are seconds, **amounts of data** are bytes. The component formats them for the language and the zone of the reader.

### Figures

A project gives a figure as it is, with its `measure`. The component writes it for the language and rounds it, by the same rules everywhere:

| `measure` | Digits |
| --- | --- |
| `number` | A whole number has all of them. Otherwise two decimals: 129.99, 1,234.56. Below 1, three digits that matter: 0.0123. |
| `money` | Those of the currency: 129.50 €, ¥1,200. A price below a tenth of the coin has as many as it takes: $0.0042. |
| `percent`, `bytes`, `seconds` | Three that matter, and all of the whole number: 42.4 %, 1.54 GB, 414 ms. |

- **Rounding never changes what a figure says.** What is not all of it is not written as all of it: 99.996 % is 99.99 %, never 100 %, and 249.7 of 250 GB is not 250 GB. The same holds from above, for 100.04 %, and before the next power of ten: 999.96 kB is not 1 MB. What is not nothing is not written as 0.
- Between 99 % and 100 % there are always two decimals, so that such figures can be compared.
- The unit is the largest of which there is at least one. The figures of one scale share the unit of the highest.
- A change is in percent of the old figure, with two digits, and in points when the figure is a percentage. “100 %” less is said only when nothing is left.
- `unit` is text and changes nothing about the digits. `unit="%"` or `unit="€"` is reported on the console: the component would not know what it writes.

### Content

- The main content is `children`. Other content has a prop with a name: `actions`, `side`. A prop for content says in its description which components may stand in it.
- Several things of one kind are data in `items`. The component can then count them, search them, move through them with the arrow keys and draw only those in view. Where a component takes more than one list, each has the name of what is in it: `rows` and `columns`, `series` with `points`, `limits`, `events`.
- An entry has an `id`, unique in the list. The `value` of a control that picks from the list is the `id` of the entry, or a list of them.
- Other fields of an entry have the names above: `label`, `description`, `icon`, `status`, `count`, `disabled`, `href`, `onPress`. Entries with the same `group` stand together under that heading, where the first of them is. The others keep their order.

### Who keeps the value

| The project gives | Then |
| --- | --- |
| `value` and `onValueChange` | The project keeps it. What is shown changes only when `value` does. |
| `defaultValue`, or neither | The component keeps it. `onValueChange` still says what it is. |

- The same for `open` and any other value that can be kept in either place. The three always come together.
- `undefined` means that the component keeps the value. Empty is `""` for text, `[]` for a list, and `null` for a number, a day or one choice of many (`nullable` in the definition). `null` is a value: with `value={null}` nothing is picked, whatever the default is.
- Do not change from one to the other while the component is on the page.
- **A value that is there stays there.** Where a person could take the value away, by emptying the text or with a button, `onValueChange` gives `null` only with `clearable`. So a project that always has a number keeps it with `useState(443)` and nothing else. Without `clearable` there is no button to clear it, and when a person empties the text and leaves, the value of the project is shown again.
- A list that is given to `onValueChange` is a new one. The project may keep it and change it.

### Events

- `on` and what happened: `onPress`, `onValueChange`, `onRemove`. `on<Value>Change` for each step, `on<Value>Commit` for the end, where that differs.
- What is typed to search ends when a person stops for a moment, presses Enter or empties it. `onValueCommit` and `onSearchCommit` then give the words, never the same ones twice, and never the letters that an input method shows on the way to a word. That is where a server is asked. A project does not write a timer.
- A handler gets the new value and nothing else. It never gets the event of the browser: it would tie projects to the element underneath.
- `onPress` is for pointer, keyboard and assistive technology alike. There is no `onClick`. Beside `href` it is called for a plain click only, not when the address is opened in a new tab.

### References

`ref` gives the element that takes the focus, or the root when none does. When that element belongs to a component inside, such as the button of a `CopyButton`, it is that one. It is for moving the focus and for measuring, not for changing the element. React 19 passes `ref` as a prop; there is no `forwardRef`.

Now and then a thing can do more than an element: text can be pasted into a terminal. Then the element has a function for it, as a `<video>` has `play()`, and the page of the component lists it. Only what a person could do by hand becomes such a function. What the project decides is a prop, because a prop can be read from the code and a call cannot.

### Types that the definition cannot say

**What people write out of habit has to compile, or say what to write instead.** Projects keep their state as `useState` makes it, and most of the code is written by agents that have never seen this library:

- State is `useState<string[]>([])`, `useState<Kind>("http")`, `useState(443)`. No component asks for `readonly` lists, for `as const`, or for a check on `null` that cannot happen.
- A component that picks from `items` knows their IDs. A `value` that none of them has is an error, and its message says so: `NoEntryHasTheId<"htpp">`. `onValueChange` gives one of the IDs, so a setter of the union fits. When the IDs come from a server they are `string`, and so is the value.
- A prop that other libraries have and this one has not is refused with what to write here: `onClick` with ``Write<"`onPress`">``. The list is in [`habits.ts`](../../packages/spec/src/habits.ts), and grows with every mistake that is seen.
- A number may be written as one where the words of a choice are numbers: `columns={3}`.
- `packages/livery/test/fixtures/habits.tsx` has pages that are written this way, and `habits.test.ts` the mistakes with their messages.

A prop whose type depends on the project's data, such as the rows of a table, is of the kind `typed`. The definition gives its type as text for readers, and the file writes the real one: `export type TableProps<Row = unknown> = Omit<PropsOf<typeof table>, "rows"> & { … }`. The type parameter has a default, because the index names the type without one.

### Nothing else

Whatever the definition does not name is a type error and does nothing. That includes `id`, `data-testid` and `aria-*`:

- Tests find things the way people do, by role and name: `getByRole("button", { name: "Delete machine" })`.
- The component sets the attributes for assistive technology, from its props. If one is missing, a prop is missing.

### No `asChild`, no `as`, no `render`

An element that is not the component's own brings its own behaviour and its own attributes, and nothing can be promised any more. The two reasons people have for it have an answer:

- **It leads somewhere.** Use `Link`, or give a `Button` or `IconButton` an `href`. The project's router is given once, to `LiveryProvider navigate={…}`. It gets plain clicks on addresses within the product. New tabs and other sites are left to the browser.
- **It opens something.** Give the button to what it opens: `<Menu trigger={<IconButton icon="more" label="More actions" />} items={…} />`.

## Shared words

A prop with one of these names takes these words, with these meanings, everywhere. A component may take fewer of them. It never takes others, and never gives one another meaning.

<!-- generated: vocabulary -->

#### `intent`

What does pressing it mean? The one thing about an action that a style cannot guess.

| Word | Meaning |
| --- | --- |
| `neutral` | An ordinary action. |
| `primary` | The main action of the page or dialog. At most one is in view. |
| `danger` | It deletes, stops or revokes something, and that cannot simply be undone. |

#### `emphasis`

How much may it call for attention next to its neighbours? Rows and toolbars repeat actions. Repeated actions have to stand back, whatever they mean.

| Word | Meaning |
| --- | --- |
| `normal` | It is one of a few things on the page that a person looks for. |
| `quiet` | It is repeated, or stands beside something more important. |

#### `status`

In what condition is the thing? One list for badges, notices, charts and rows, so that a colour means one thing in a product.

| Word | Meaning |
| --- | --- |
| `neutral` | Nothing to judge: off, paused, unknown, not started. |
| `info` | Under way, or worth knowing. Nothing has to be done. |
| `success` | As it should be: up, passed, finished. |
| `warning` | It works, and somebody should look at it before it stops working. |
| `danger` | It is broken, failed or refused. |

#### `gap`

How closely do the things belong together? Distance says what belongs together. The words name the relation, the style and the density decide the distance.

| Word | Meaning |
| --- | --- |
| `none` | They touch, because they draw their own edges. |
| `tight` | Parts of one thing: a name and the line under it. |
| `close` | Things used together: the buttons of a row, a set of tags. |
| `normal` | Entries of one group: the fields of a form, the paragraphs of a text. |
| `wide` | Groups beside each other: cards, panels, columns. |
| `section` | Sections of a page. |

#### `align`

Where do things of different height or width meet? Layout components only. `start` and `end` follow the direction of the text.

| Word | Meaning |
| --- | --- |
| `start` | At the start: the top of a row, the left of a stack in English. |
| `center` | In the middle. |
| `end` | At the end. |
| `stretch` | All are as large as the largest. |
| `baseline` | On the line that their text stands on. |

#### `width`

How much room does the content need? Pages, dialogs and drawers need a width that fits what is in them. Nothing else has one.

| Word | Meaning |
| --- | --- |
| `narrow` | A question, a short form, text to read. |
| `regular` | A form with two columns, the facts of one object. |
| `wide` | A table, a chart, two things side by side. |
| `full` | All the room there is: a terminal, a log. |

#### `mode`

Light or dark? Set once for the document by `LiveryProvider`. No component takes it.

| Word | Meaning |
| --- | --- |
| `light` | Dark text on a light ground. |
| `dark` | Light text on a dark ground. |
| `system` | What the operating system says. |

#### `density`

How much room do things take? It replaces a size on every control. Set for the document by `LiveryProvider`; components that hold small controls, such as a table, set `compact` for what is inside them.

| Word | Meaning |
| --- | --- |
| `comfortable` | The normal size. |
| `compact` | For people who work with many rows all day. |

<!-- /generated -->

#### What a person decides

`mode` and `density` belong to the person who uses the product, and so does the way in which terminals are drawn: `terminal` of `LiveryProvider`, with the size of the text, the font and the colours. All of these are given once, and no component takes them. The words for them are closed lists that every style has to fill, such as `legible` for a font, and never the name of a font or a colour.

There is no `size`. Things are smaller where there is less room, and that is known to the component that holds them, not to the project: a table sets the density `compact` for what is in it. There is no `variant` either. What is usually called so is `intent`, `emphasis` or another component.

## Parts and states in the DOM

[`packages/spec/src/dom.ts`](../../packages/spec/src/dom.ts) decides how an interface shows. Implementations use its functions `rootAttributes` and `partAttributes`, and never write these attributes themselves.

| In the interface | In the DOM |
| --- | --- |
| The root of `IconButton` | `data-livery="icon-button"` |
| Its part `indicator` | `data-livery="icon-button.indicator"` |
| The choice `labelPosition="beside"` | `data-label-position="beside"` on the root, always, also when it is the default |
| The state `busy` | `data-busy` without a value, while it holds |
| A choice or a state of an entry | The same, on the part that stands for the entry |
| A choice that comes from no prop, such as the status of a message in `Toasts` | The same, on the part that the definition gives these `choices` |
| A value that only the component knows, such as how much of a `Meter` is filled | `--livery-share` on the part, named under `variables` in the definition. A style reads it and never sets it |
| A part of the family `field` | `data-family="field"` beside `data-livery` |
| A part that comes, goes or changes, while something moves in it | `data-entering`, `data-ending-style`, `data-moving` and others, on every component alike. [Movement](motion.md#moments) lists them |

### Parts

- A part is something that a style may want to reach: a frame, a line of text, a mark. Name it by what it is: `label`, `indicator`, `control`. Do not name what only holds the layout together; make the layout with what is there.
- `root` is the outermost element. The root of something above the page is its surface, and it is there while that is open. What darkens the page behind it is the part `scrim`.
- A part that holds an icon is a `span` with an `Icon` in it. A button in a component is an `IconButton` or a `Button`, not a part of its own, so that it looks and behaves like all others.
- Whoever uses the product sees every part that is there. `mayHide` says when that is not so, as “the window is narrow”, and `unseen` marks what nobody sees, such as an input that only a form needs. `edge` marks what a person fills in or ticks, so that its edge can be seen; the family `field` always has one.
- `when` says which props bring a part about. If something else does, it is words that go on after “when”: “it is open”. The component's suite then shows how to get there. A part whose container is not there is not there either, and `when` does not repeat that.
- What several components have is called the same in all of them:

| Part | Is |
| --- | --- |
| `popup` | The surface that a control opens. |
| `list` | What holds the entries. |
| `option` | An entry that is a value to pick. |
| `entry` | An entry that is none: a link, an action, something that happened. |
| `value` | What is picked, or the figure, in words. |
| `mark` | The sign of a kind or a status, or the arrow of what opens. |
| `check` | The sign of what is picked. |
| `indicator` | The sign of something under way. |
| `loading` | What keeps the place of entries that are being loaded. |
| `empty` | What stands there without entries. |
| `rest` | How many more there are than are shown. |
| `problem` | Holds the `Callout` or the `EmptyState` that says what went wrong. |
| `error` | The words for it, where they stand in a line of their own. |
| `notice` | A line above the content that is no error: old, connecting. |

### States

A state is a fact that the component shows and that a style may react to. It stands on the part that it is about, and can stand on several: a tree is `busy`, and so is one entry of it. These are the words. Hover, focus and press are not states: the browser knows them, and styles use `:hover`, `:focus-visible` and `:active`.

<!-- generated: states -->

| State | Meaning | Seen |
| --- | --- | --- |
| `alone` | Is all that the page shows. | free |
| `ascending` | Sorted from low to high. | visible |
| `busy` | Something it started is under way. | visible |
| `changed` | Differs from what is saved. | visible |
| `checked` | Ticked or switched on. | clear |
| `collapsed` | Reduced to its smallest form. | free |
| `copied` | Its content was copied a moment ago. | visible |
| `current` | Stands for the place where the person is. | clear |
| `descending` | Sorted from high to low. | visible |
| `directional` | Points along the text, so it is mirrored where text runs from right to left. | free |
| `disabled` | Not available now. | visible |
| `dropping` | A file is held over it. | visible |
| `empty` | Has no value or no content. | free |
| `end` | The last of a range. | visible |
| `even` | Every second one of a list that is read line by line. | free |
| `external` | Leads out of the product. | free |
| `highlighted` | Would be picked with Enter. | clear |
| `indeterminate` | Under way, and nobody knows how far. | visible |
| `invalid` | Holds a value that was not accepted. | visible |
| `live` | Changes by itself as things happen. | visible |
| `mixed` | Stands for several things, of which only some are ticked. | clear |
| `nested` | Stands under another one of its kind: a title under a title, a row under a row. | visible |
| `numeric` | Holds a figure, and not words. | free |
| `open` | Shows what it can hide. | free |
| `outside` | Belongs to a neighbouring month or range. | visible |
| `overflowing` | Has more content than it shows. | free |
| `readonly` | Has a value that can be read and copied and not changed. | visible |
| `required` | Has to be filled in. | free |
| `revealed` | Shows a secret. | free |
| `selected` | Chosen by the person. | clear |
| `stale` | Shows data that may be out of date. | visible |
| `start` | The first of a range. | visible |
| `stuck` | Held at the edge while the rest scrolls under it. | free |
| `today` | Stands for the current day. | visible |
| `unread` | Not seen yet. | visible |
| `within` | Inside a range. | visible |

<!-- /generated -->

How much a style has to do for a state:

<!-- generated: sights -->

| Seen | What it asks of a style |
| --- | --- |
| clear | What is chosen, and where a person is. The difference has a contrast of 3:1, in light, in dark and in forced colours. |
| visible | Every person who sees colours or shapes notices it, also in forced colours. |
| free | Something else says it already: a word, a sign, what has opened. A style may show it. |

<!-- /generated -->

`shownBy` in the definition names what says a state instead: another part, such as the `check` of an option, or a sentence where the content does. The column “Seen” in the section “For styles” of a component has the answer for each state.

### Families

Some looks are the same in many components. A part of a family has the attribute, so a style describes the look once, and a component that is added later has it from the start. A component's own CSS adds only what is its own.

<!-- generated: families -->

| Family | What it is | States it can show |
| --- | --- | --- |
| `field` | The frame around a value that a person enters or picks. | `disabled`, `readonly`, `invalid`, `open` |
| `overlay` | A surface above the page that closes when a person looks elsewhere: a menu, a list of options, a popover. | `open` |
| `dialog` | A surface above the page that has to be answered or closed: a dialog, a drawer, the command palette. | `open` |
| `option` | One row of a list to pick from: a menu item, an option, a result. | `highlighted`, `selected`, `disabled` |
| `day` | One day of a calendar. | `today`, `selected`, `within`, `start`, `end`, `outside`, `disabled` |
| `segment` | One piece of a day or a moment that is typed: the year, the hour. | `empty` |
| `tip` | A few words beside what is pointed at or focused. Nothing in it can be pressed. |  |
| `reading` | The card with the values at the cursor of a chart. Nothing in it can be pressed. |  |
| `axis` | The scale of a chart: its ticks and their words. |  |
| `legend` | Says what each colour or mark of a chart stands for. |  |
| `panel` | A part of the page that stands for itself: a card, the frame of a table, a chart, a block of code. |  |

<!-- /generated -->

## Loading, empty, failed, old

| Condition | Without content | With content |
| --- | --- | --- |
| `busy` | A `Skeleton` in the shape of what comes | It stays, and `aria-busy` says that it is about to change |
| `empty`, or nothing | An `EmptyState` with the words | |
| `error` | An `EmptyState` with the words, and with `onRetry` a button “Try again” | A `Callout` with the same above it, and the content stays |
| `stale` | | It stays, and a line says that it may be out of date |

- Never empty the content to load it again. The component cannot keep what it is not given.
- One `Skeleton` says that something is loading. Others beside it are silent.
- `error` and `onRetry` belong to what fills a section by itself: `Table`, `LogViewer`, `Timeline`, `Terminal`, `LineChart`, `BarChart`. A `CommandPalette` has `error` alone, because the next letter tries again. What stands in a row or beside others, such as `Stat`, `Meter`, `StatusStrip` or `FactList`, has neither, and nor do `Tree` and the lists to pick from: the page, or the `Field`, says what went wrong.
- Work that was started by a button is tried again with the same button. So `Form`, `SaveBar` and `ConfirmDialog` have an `error` and no `onRetry`.

## Lists to pick from

`Select`, `Combobox`, `Menu`, `CommandPalette`, `ObjectSwitcher` and `FilterBar` do these things alike.

- What Enter would take is `highlighted`. What is picked is `selected`, and has a check mark. An option can be both, and shows both.
- `Combobox`, `CommandPalette` and `ObjectSwitcher` have one search: every word that is typed has to be found in the label, the description, the group or the keywords, whatever the case and the accents. What begins with it comes first.
- These three draw at most 100 entries. Only when there are more, a line says so: “The first 100 of 5,000. Type more to find the others.” So the likely ones go first in `items`.
- The words are the same: “Nothing found for “db”.” after a search, words of the component's own without one, “Loading” while it loads.
- An entry that is not available can be reached with the keyboard, so that its `description` can say why.

## Things that open

- What opens on a press takes a `trigger`: one `Button` or `IconButton`. The component connects the two for assistive technology, and gives the focus back when it closes. `Menu` and `Popover` need a `trigger`. `Dialog`, `ConfirmDialog` and `Drawer` can do without one, with `open` and `onOpenChange`, for when something else opens them.
- They place themselves. There is no prop for a side: the best one depends on the room there is.
- Escape closes them, always. What would lose something that a person entered asks first.
- They are children of the body, on the layer `overlay`. The later one is on top. A dialog can open a menu, and a dialog can open a confirmation. Nothing else opens a dialog above a dialog.
- Everything else on the page can be read and used beside a popover, a menu or a list of options. Only while a `Combobox` is open does a screen reader stay in it, because the focus is in its input and not in the list. A dialog blocks the page behind it.
- What stands around the trigger ends at the surface: the `Field`, the `Form`, the level of the headings. A control in a popover does not take the label of the field that the popover was opened from, and headings start again at level 2.
- The focus goes back to the trigger. If that is gone, because the row was deleted, it goes to what stands in its place, see [When what has the focus goes away](#when-what-has-the-focus-goes-away).

## Icons

A project names an icon by what it means. The style brings the drawings, in its manifest, one for each name. `LiveryProvider` gives them to `Icon`. If no name fits, there is no icon: a new name is a change of the specification, because every style has to draw it.

Other sets name what is drawn, a trash can, and not what is meant. The words after “Elsewhere” are the ones people look for first. They are no names here: a wrong one is a type error, and `livery check` and the console say which icon is meant.

<!-- generated: icons -->

**Action**

- `add`: Make a new one, or add one to a list. Elsewhere: plus, new, create.
- `archive`: Put away without deleting. Elsewhere: box-archive.
- `attach`: Add a file to something. Elsewhere: attachment, paperclip.
- `close`: Close or dismiss. Elsewhere: cross, x.
- `connect`: Open a connection. Elsewhere: plug.
- `copy`: Copy to the clipboard. Elsewhere: clipboard.
- `delete`: Delete for good. Elsewhere: bin, trash, trash-2, trash-can.
- `disconnect`: End a connection.
- `download`: Save a file from the product, exports included.
- `duplicate`: Make a second one with the same content. Elsewhere: clone.
- `edit`: Change it. Elsewhere: pen, pencil.
- `expand`: Show it on the whole screen. Elsewhere: fullscreen, maximize.
- `favorite`: Mark as a favourite, or: is one. Elsewhere: favourite, heart, star.
- `filter`: Show only some. Elsewhere: funnel.
- `generate`: Let the product make a value.
- `hide`: Cover a secret again. Elsewhere: eye-off, eye-slash.
- `lock`: Lock, or: is locked.
- `menu`: Open the navigation. Elsewhere: hamburger.
- `more`: Open the menu with further actions. Elsewhere: dots, ellipsis, kebab, more-horizontal, more-vertical.
- `move`: Drag to another place. Elsewhere: drag, grip.
- `mute`: Stop notifications.
- `pause`: Stop for a while.
- `pin`: Keep in reach. Elsewhere: bookmark.
- `play`: Start or go on. Elsewhere: run, start.
- `power`: Switch on or off. Elsewhere: shutdown.
- `redo`: Do again what was undone.
- `refresh`: Load again, try again. Elsewhere: reload, restart, retry, rotate, sync.
- `remove`: Take off a list. The thing itself stays. Elsewhere: minus.
- `reveal`: Show a secret. Elsewhere: eye, view.
- `save`: Save.
- `scan`: Read a code with the camera. Elsewhere: barcode, qr-code, viewfinder.
- `search`: Search. Elsewhere: find, magnifier, magnifying-glass.
- `send`: Send.
- `settings`: Change how something works. Elsewhere: cog, config, gear, preferences, sliders.
- `share`: Give others access.
- `sign-in`: Sign in. Elsewhere: login.
- `sign-out`: Sign out. Elsewhere: logout.
- `sort`: Can be sorted.
- `stop`: End something that runs.
- `undo`: Take back.
- `unlock`: Unlock, or: is not locked.
- `upload`: Give the product a file, imports included.

**Direction**

- `back`: To where one came from. Elsewhere: arrow-left.
- `chevron-down`: Opens below, or: is open.
- `chevron-end`: The next page or level. Elsewhere: chevron-right.
- `chevron-start`: The previous page or level. Elsewhere: chevron-left.
- `chevron-up`: Closes upwards.
- `down`: Falling, sorted from high to low, or: to the end. Elsewhere: arrow-down.
- `external`: Leads out of the product. Elsewhere: external-link, open.
- `forward`: Leads on, or from one thing to another. Elsewhere: arrow-right.
- `up`: Rising, sorted from low to high, or: to the start. Elsewhere: arrow-up.

**State**

- `blocked`: Not allowed. Elsewhere: ban, forbidden.
- `check`: Chosen, or done. Elsewhere: checkmark, done, ok, tick.
- `danger`: The status danger. Elsewhere: error, x-circle.
- `dark`: Dark mode. Elsewhere: moon.
- `help`: An explanation. Elsewhere: question, question-mark.
- `info`: The status info. Elsewhere: information.
- `light`: Light mode. Elsewhere: sun.
- `mixed`: Some of them are chosen. Elsewhere: dash, minus.
- `neutral`: The status neutral.
- `offline`: No connection.
- `success`: The status success. Elsewhere: check-circle.
- `system`: The mode follows the system.
- `warning`: The status warning. Elsewhere: alert-triangle, triangle.

**Object**

- `agent`: A program that acts by itself. Elsewhere: ai, assistant, bot, robot, sparkles.
- `alert`: Something that calls for a person. Elsewhere: alarm, bell, incident, siren.
- `api`: An interface for programs. Elsewhere: endpoint, webhook.
- `branch`: A branch of a repository. Elsewhere: git, git-branch.
- `calendar`: A date. Elsewhere: date.
- `certificate`: A certificate. Elsewhere: ssl, tls.
- `chart`: Figures over time. Elsewhere: analytics, bar-chart, graph, line-chart, metrics, stats.
- `clock`: A time or a duration. Elsewhere: time, timer.
- `cloud`: A provider or a region.
- `cluster`: Machines that work as one.
- `code`: Source code.
- `command`: A command that is run at once. Elsewhere: bolt, lightning, zap.
- `container`: A container. Elsewhere: cube, docker.
- `cpu`: Processing power. Elsewhere: chip, processor.
- `dashboard`: An overview. Elsewhere: grid, layout, overview.
- `database`: A database. Elsewhere: db.
- `disk`: Storage. Elsewhere: drive, hard-drive, storage, volume.
- `document`: A text to read. Elsewhere: book, docs, file-text, page.
- `emergency`: The way in when no other is open. Elsewhere: break-glass, life-buoy, lifebuoy, sos.
- `file`: A file.
- `folder`: A folder or a collection. Elsewhere: directory, project.
- `history`: What happened before. Elsewhere: activity, audit.
- `home`: The first page. Elsewhere: house.
- `image`: A picture. Elsewhere: photo, picture.
- `integration`: A connection to another product. Elsewhere: plug, puzzle.
- `job`: Work that runs by itself. Elsewhere: cron, task, worker.
- `key`: A key or a token. Elsewhere: password, secret, token.
- `language`: The language. Elsewhere: globe, translate.
- `link`: An address. Elsewhere: chain, url.
- `list`: A list.
- `location`: A place. Elsewhere: map, map-pin, marker, region.
- `log`: A log. Elsewhere: file-text, logs.
- `machine`: A computer or a server. Elsewhere: computer, desktop, host, laptop, server.
- `mail`: E-mail. Elsewhere: email, envelope.
- `maintenance`: Planned work on something. Elsewhere: tool, wrench.
- `memory`: Working memory. Elsewhere: ram.
- `message`: A message or a comment. Elsewhere: chat, comment.
- `monitor`: A check that repeats. Elsewhere: heartbeat, pulse, uptime.
- `network`: A network. Elsewhere: globe.
- `notification`: Notifications. Elsewhere: bell.
- `organization`: A company or a workspace. Elsewhere: building, company, workspace.
- `package`: A package or a release. Elsewhere: box, release.
- `payment`: Money. Elsewhere: billing, credit-card, dollar.
- `people`: A group of people. Elsewhere: group, team, users.
- `person`: One person. Elsewhere: account, profile, user.
- `phone`: A phone.
- `schedule`: When something runs. Elsewhere: cron.
- `security`: Protection, rules. Elsewhere: firewall, shield.
- `table`: A table. Elsewhere: columns, rows.
- `tag`: A tag. Elsewhere: label.
- `terminal`: A terminal. Elsewhere: console, shell.
- `vault`: Where secrets are kept. Elsewhere: safe.
- `website`: A site on the web. Elsewhere: globe, site, web.

<!-- /generated -->

## Languages

- The project passes words that are translated. The few that a component says by itself, such as "opens in a new tab", are `messages` in its definition, in English and Chinese. `LiveryProvider` has `locale` to choose, and `messages` for other languages and other words.
- A message is a whole sentence or phrase, never pieces put together. Values stand in braces: `{count}`. Write it so that it needs no plural: "Selected: {count}".
- What is said in several components has the same key and the same words: `loading`, `nothing` without entries, `noMatch` after a search, `rest` for how many more, `none` for a value that is not there, `clear`, `close`.
- A status is read with one of two sets of words. A message says what kind it is: Note, Done, Warning, Problem. A condition says how it is: Not judged, Note, Good, Needs attention, Problem. Where a status has a label of its own, that is read instead. `LogViewer` uses the words of logs: Info, Success, Warning, Error.
- Numbers, moments and lengths of time are written by the browser's `Intl`, for the `locale` and the `timeZone` of `LiveryProvider`. Without a `timeZone` it is that of the browser. A server does not know that one: a project that renders there gives it.
- Text can be three times as long as in English, or a third. Names have no spaces. So text wraps, and is cut only where one line is the point, as in a table, and then the whole can be read in another way.
- Chinese, Japanese and Korean have their own families in the font tokens, no tracking, no italics, and lines at least 1.3 high. An input does nothing on Enter while a word is being composed.
- Text can run from right to left. Style sheets use logical properties only: `margin-inline-start`, not `margin-left`. Icons that point along the text are mirrored. What shows time or a machine's output keeps its direction.

## Accessibility

The least that holds for every component is WCAG 2.2, level AA.

| Rule | Checked by the suite |
| --- | --- |
| Text has a contrast of 4.5:1, or 3:1 from 24 pixels on. So has text under the pointer. | Yes |
| The edge of what a person enters into, and every mark that carries a meaning, has 3:1. | `edge` and `contrast` |
| The focus can be seen: a change of 3:1, as large as a line of one pixel around the part. | Yes |
| What the system says about colours holds: with forced colours every state can still be told. | `look`, `focus` and `edge` |
| What a pointer has to hit is 24 by 24 pixels. Links in a line of text are left out. | Yes |
| The page works in a window of 320 pixels without scrolling sideways. A chart, code and what a machine wrote may scroll in themselves. A table becomes a list. | Yes |
| Everything works from the keyboard, in the way the ARIA Authoring Practices describe for that kind of component. Something with many entries to choose from is one stop for Tab, with arrow keys inside. Links to other pages are each a stop, as everywhere on the web. | By the component's own checks |
| The Enter, Escape or arrow key that belongs to the input of a Chinese, Japanese or Korean word does nothing else: it confirms no question, picks no option and sends no search. Safari reports the end of the word before the key, so `isComposing` alone does not tell. Every component asks the same function, `isOfInputMethod`. | By `composingCheck`, in both orders |
| [What goes away while it has the focus](#when-what-has-the-focus-goes-away) hands it on. | By the component's own checks |
| Colour is never the only sign. A status has a word or a mark of its own shape. | `look`, in forced colours |
| Things only fade when a person has asked for less movement. The base holds every style to it, and no step of a task waits for the end of an animation. [Movement](motion.md#rules) | `less` |
| What changes by itself is announced once and politely, or not at all. | By the component's own checks |

A component that has no name reports it on the console while developing. In a production build it says nothing.

### When what has the focus goes away

A row is deleted from its own menu, a notice is closed with the button in it, a button is switched off by its own press. The keyboard and a screen reader would begin again at the top of the page. `LiveryProvider` looks after this for everything on the page, the project's own elements included:

- The focus goes to what has taken the place: the next row, in the same column. Otherwise to what stands before it, then to what is around it, and when nothing of that is left, to the main content.
- Never to something that can be pressed, because Enter pressed twice would press it by mistake. Tab and the arrow keys go on from there.
- When a question was asked in between, the place is kept until the dialog is closed. In a dialog the focus stays in the dialog.
- Whoever pressed beside everything had let go of the focus, and is not called back.

A component does something of its own only when it knows a better place: `Table` finds the row also when it is not drawn, a `Tag` passes the focus on in its list, `BulkBar` and `SaveBar` give it back to where it came from.

## What a component is made of

- It works with Base UI underneath where Base UI has the component. [The catalogue](catalogue.md) names the library for each.
- It uses what is in [`packages/livery/src/foundation`](../../packages/livery/src/foundation): `Press` for buttons, `useArrange` to put its parts together, `useMessages` for its words, `useField` in a control, `Trigger` around a trigger, `Apart` around what opens, `useControllable` where Base UI does not keep the value. [The checklist](../contributing/component-checklist.md#what-components-share) says where the rest is.
- It is made of other components wherever one fits, so that a style that changes `IconButton` has changed it everywhere.
- It writes no element that a library would add a style sheet for. The page may forbid that: `style-src 'self'`.
- A position or a size that is computed while it runs is a custom property on the element, set through React's `style`. It never leads to a class or a rule.
- Its CSS is one file, in the layer `livery.components`. It holds what the component needs to work, and a plain look made of token roles only.
