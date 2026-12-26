# The catalogue

Every component of version 1, what it is built on and what it contains. The list started from what design systems for consoles cover, and from [what the Beacon console needs](../inventory/beacon-console.md).

## Changed against the first list

| There | Here | Reason |
| --- | --- | --- |
| Head of an object | `PageHeader` | The page of an object is a page. The head has a state and facts whenever there are any. |
| Menu of the settings | `NavList` | It is a list of links in groups, like the sidebar. |
| Group of settings, one setting | `Section`, `Field` with the label beside | A setting is a question with a control. Two components for it would drift apart. |
| Error page | `EmptyState` | "Failed" is one of the reasons why there is nothing to show. The page is built the same way. |
| Monospaced text | `Code` | Named by what it is. The style decides about the font. |
| Key cap | `Shortcut` | It shows the keys as they are called on the reader's computer, which a drawn key does not. |
| Count | The field `count` of an entry | It never stands alone. |
| Area chart | `LineChart` | The same data, axes and rules. Whether the area is filled is a choice. |
| Toolbar of a table, single filter, clearing filters | `FilterBar` | None of them is used without the others. |
| Connection notice | `LiveIndicator` | One sign says whether the page is live, and since when not. |
| Toast library, one-time code library | Base UI | The usual ones add a style element, which the policy `style-src 'self'` forbids. |
| Command menu library | Base UI | The usual one brings a second implementation of dialogs. |

What the first list put off stays put off: slider, query builder, split button, permission matrix, calendar, board, gauge, funnel, heat map, waterfall. Nothing of version 1 waits for them, and each can be added without changing what exists.

## Foundation

What the others are measured by.

<!-- generated: catalogue foundation -->

| Component | What it is for | Built on | Contains | Decided |
| --- | --- | --- | --- | --- |
| Button | Does something when pressed, or leads to a page when it has an address. | Base UI Button | Icon |  |
| Field | Puts a question to a person: label, control, help and error. | Base UI Field |  | Settings use it too, with the label beside the control. There is no SettingRow. |
| Icon | A picture that stands for a thing or an action, by name. | own |  |  |
| IconButton | A button that shows only an icon and is named by its label. | Base UI Button | Icon, Tooltip |  |
| Link | Leads to another page or another place. | own | Icon |  |
| TextInput | Takes one line of text. | Base UI Input | Icon |  |

<!-- /generated -->

## Frame and layout

Six of them arrange other components. [Layout](layout.md) has their props, and what each does with little room.

<!-- generated: catalogue frame -->

| Component | What it is for | Built on | Contains | Decided |
| --- | --- | --- | --- | --- |
| Stack | Puts things under each other. | own |  | Layout. Its props are fixed in layout.md. |
| Inline | Puts things beside each other and wraps when there is no room. | own |  | Layout. Its props are fixed in layout.md. |
| Grid | Puts things of one kind into columns of equal width. | own |  | Layout. Its props are fixed in layout.md. |
| Split | Puts a main part and a side part beside each other. | own |  | Layout. Its props are fixed in layout.md. |
| ListDetail | Keeps a list in view beside the entry that is picked in it. | own | Button | For work that goes from one entry to the next. A `Split` would put the detail under a long list where there is no room, and a `Drawer` covers the list. |
| Page | Holds everything on one page and gives it a width. | own |  | Layout. Its props are fixed in layout.md. |
| AppShell | The frame of a product: sidebar, top bar, page. | Base UI Drawer | IconButton, Link | Below `medium` the sidebar opens over the page. A product in which different people use different parts has `areas` in the top bar. Has the link that skips to the content. The document scrolls, not a box in it, so that the browser keeps the place and hides its bars on a phone. |
| NavList | A list of links to the parts of a product or of its settings, in groups. | Base UI Collapsible | Icon, IconButton, Popover | Sidebar, areas and settings menu are the same thing. Entries are data, with a count. In the bar of an `AppShell` it is a row, which it knows from its place. |
| Breadcrumb | Shows the pages above this one. | own | Icon, Link |  |
| PageHeader | Head of a page: title, one line of facts, state, actions. | own | Icon, StatusBadge | Also the head of an object's page. There is no ObjectHeader. |
| Tabs | Switches between views of one thing. | Base UI Tabs |  | Entries are data, with a count. With panels it is one stop for Tab; with addresses it is a navigation, and every entry is a stop. |
| Section | A named part of a page or a form. | own |  | Whether it has a frame is up to the style. There is no SettingsGroup. |
| Card | One object among others of its kind, as a tile. | own | Icon, StatusBadge | Not a frame around part of a page. That is a Section. |

<!-- /generated -->

## Fields

All of them work inside a `Field` and, with a `label`, outside of one. All belong to a form through `name`.

<!-- generated: catalogue fields -->

| Component | What it is for | Built on | Contains | Decided |
| --- | --- | --- | --- | --- |
| Form | Holds fields, sends them, and sums up what is wrong. | own | Button, Callout | Not Base UI Form: that one does not call `onSubmit` while a field has an error, so a form could not be sent again after the server refused it. |
| Textarea | Takes several lines of text. | Base UI Field |  |  |
| NumberInput | Takes a number, with its unit. | Base UI NumberField | IconButton |  |
| DurationInput | Takes a length of time, such as 90 s or 5 min. | Base UI NumberField | Select | The value is a number of seconds. |
| SearchInput | Takes words to search for, and can be emptied. | Base UI Input | Icon, IconButton, Shortcut |  |
| SecretInput | Takes or shows a secret: reveal, copy, generate, strength. | Base UI PasswordField | CopyButton, IconButton | Base UI marks PasswordField as a preview. If it falls short, build on Input. The strength is a word: how strong a secret is cannot be measured in parts of a whole. |
| OneTimeCodeInput | Takes the digits of a second factor. | Base UI OTPField |  | Not input-otp: it adds a style element. |
| FileInput | Takes files, by dropping or by choosing, and lists them. | react-dropzone | Icon, IconButton, Progress |  |
| Select | Picks one of up to about fifteen options that need no search. | Base UI Select | Icon | Options are data. |
| Combobox | Picks one or several of many options, with search. | Base UI Combobox | Icon, IconButton, Tag | Options are data. A server can find them while a person types. |
| Checkbox | Says yes or no to one thing, or to each of a few. | Base UI Checkbox | Icon | Carries its own label. With options as data it is a group. |
| RadioGroup | Picks one of a few options that need an explanation. | Base UI RadioGroup | Icon | Options are data, with a line of help each. Also as cards. |
| Switch | Turns something on or off at once, without saving. | Base UI Switch |  | Carries its own label unless it stands in a Field. |
| SegmentedControl | Picks one of two to five short options that are all in view. | Base UI RadioGroup | Icon |  |

<!-- /generated -->

## Showing and finding things

They appear on every page, so their words and marks agree. What is searched is searched in the same way everywhere, see [lists](conventions.md#lists-to-pick-from).

<!-- generated: catalogue data -->

| Component | What it is for | Built on | Contains | Decided |
| --- | --- | --- | --- | --- |
| StatusBadge | Says in what condition something is, in a word and a mark. | own | Icon |  |
| Tag | A label that is not a condition. Can be taken off. | own | IconButton |  |
| Identity | Says who or what: a person, an agent or a machine, with a mark and a second line. | Base UI Avatar | Icon, Link | Includes the mark alone, and nobody, for something without an owner. |
| IdentityGroup | Several people or things in little room. | own | Identity, Tooltip |  |
| FactList | Names and values of one object. | own | Skeleton |  |
| Code | Something a machine wrote, in a line: an ID, a version, a command. | own | CopyButton | Not named Mono: that says how it looks. |
| QrCode | A text as a picture that the camera of a phone reads. | lean-qr |  | Always black on white. The suite reads it back from a picture of the page, in light and dark. |
| Shortcut | Shows the keys that do something, as they are called on this computer. | own |  |  |
| CopyButton | Copies a text and says that it did. | own | Button, IconButton |  |
| Timeline | Shows what happened, one entry after the other. | own | Button, Callout, EmptyState, Icon, Identity, Link, Skeleton, Time | For steps and for history alike. |
| Tree | Shows things that contain things, to pick one or to choose several. | own | EmptyState, Icon, Skeleton, StatusBadge | Follows the ARIA tree pattern, with one tab stop. |
| Collapsible | Hides details behind a line that says what they are. | Base UI Collapsible | Icon |  |
| CommandPalette | Finds pages, objects and actions from the keyboard. | Base UI Dialog and Autocomplete | Callout, Icon, IconButton, Shortcut, Skeleton | Not cmdk: it brings a second dialog library. It searches by itself, and what a server found is marked `always`. |
| ObjectSwitcher | Shows which workspace, machine or cluster the page is about, and changes it. | Base UI Combobox | Icon, Identity, Skeleton | The way to another object of the same kind. For a choice in a form there is Combobox. |

<!-- /generated -->

## Tables and machine output

They draw only what is in view, so they take thousands of rows and lines.

<!-- generated: catalogue tables -->

| Component | What it is for | Built on | Contains | Decided |
| --- | --- | --- | --- | --- |
| Table | Compares many things of one kind: one row for each thing, one column for each fact. | TanStack Table and Virtual | Button, Callout, Checkbox, EmptyState, Icon, IconButton, Menu, Skeleton | Generic over its row: `TableProps<Row = unknown>`. Columns take the width of what is in them and cannot be dragged. |
| FilterBar | Narrows down a table or a list: search, filters, and the way to clear them. | Base UI Select | Button, Icon, SearchInput | A filter is a control of its own: it stands in one line with its name and what is chosen, and is empty most of the time. |
| BulkBar | Says how many rows are chosen and what can be done with them. | Base UI Toolbar | Button |  |
| Pagination | Says where in a long list one is and leads on: pages, or more of the same. | own | Button, IconButton |  |
| CodeBlock | Shows a command or a file to read and copy. | own | CopyButton | Without colours for syntax. They would need roles of their own. |
| LogViewer | Shows thousands of lines that keep coming, and follows the end. | TanStack Virtual | Button, Callout, CopyButton, EmptyState, Icon, IconButton, SearchInput, Skeleton |  |
| Diff | Shows what changed between two texts. | diff | Button, Callout |  |
| Terminal | A terminal, live or replayed. | xterm.js | Button, Callout, Combobox, EmptyState, IconButton, SearchInput, Select | xterm.js is loaded when the first terminal is shown. It would add three style elements, which the policy forbids: `dress.ts` keeps them out, partly through fields that xterm.js does not promise. Therefore its version is pinned exactly, and a test fails when it changes. |

<!-- /generated -->

## Figures, charts and time

The charts share scales, axes, a tooltip and a legend, in `packages/livery/src/charts`. Their parts have the families `axis`, `legend` and `reading`. CSS colours what is drawn. `LineChart` and `BarChart` have a text that says what they show, and a table with all values.

<!-- generated: catalogue charts -->

| Component | What it is for | Built on | Contains | Decided |
| --- | --- | --- | --- | --- |
| Stat | One figure with its unit and what to compare it with. | own | Icon, Link, Skeleton, Sparkline | Does not take a figure without a reference. |
| Amount | A figure with its unit in a line, a cell or a sentence: 47.3 GB, 214 ms, 99.94%. | Intl |  | In a line, where `Stat` is a tile. Before it, projects had to write units and digits themselves. |
| Sparkline | The course of a figure, small, in a tile or a row. | d3-shape |  | An image with a text that names the first, last, lowest and highest value. It has no table: it is the sign beside a figure, not a chart to read. |
| LineChart | Figures over time, with limits, events and marked stretches. | d3-scale, d3-shape | Button, Callout, EmptyState, IconButton, Link, Skeleton | There is no AreaChart: whether areas are filled follows from `figures`. |
| BarChart | Amounts beside each other or on top of each other. | d3-scale | Button, Callout, EmptyState, IconButton, Link, Skeleton | The bars are boxes and not an `svg`, so that a style can round, fill and frame them, and so that long names wrap. |
| StatusStrip | The condition of something over time, one tick for each interval. | own | Skeleton | Every interval can be read with the arrow keys, so there is no table beside it. |
| Meter | How much of a limit is used. | Base UI Meter | Icon |  |
| Progress | How far some work is. | Base UI Progress | Icon |  |
| Time | A moment, exact or as seen from now, in the reader's time zone. | Intl | Tooltip |  |
| DateTimeInput | Takes a day, or a day and a time. | React Aria (react-aria-components), Base UI Popover | Button, IconButton | The value is an ISO 8601 string. `LiveryProvider` keeps React Aria from adding a style element. |
| TimeRangeInput | Takes a stretch of time, with ready choices such as the last 24 hours. | React Aria (react-aria-components), Base UI Popover | Button, Icon, IconButton |  |

<!-- /generated -->

## Overlays and feedback

They share how things open, close, cover each other and give the focus back. The rules are in [the conventions](conventions.md#things-that-open).

<!-- generated: catalogue overlays -->

| Component | What it is for | Built on | Contains | Decided |
| --- | --- | --- | --- | --- |
| Dialog | Asks for something that has to be settled before going on. | Base UI Dialog | ConfirmDialog, IconButton |  |
| ConfirmDialog | Says what will be lost and asks whether to go on. | Base UI AlertDialog | Button, Field, TextInput |  |
| Drawer | Shows one thing beside the list it was picked from. | Base UI Drawer | ConfirmDialog, IconButton |  |
| Popover | Shows something about what was pressed, with controls in it. | Base UI Popover |  |  |
| Tooltip | Names or explains something in a few words when it is pointed at or focused. | Base UI Tooltip |  |  |
| Menu | A list of actions behind a button. | Base UI Menu | Icon, Shortcut | Entries are data. |
| Toasts | Says that something was done, and offers to undo it. | Base UI Toast | Button, Icon, IconButton | Rendered once. The function `toast` beside it shows a message. Not sonner: it adds a style element. |
| Callout | Says something important in its place on the page. | own | Icon, IconButton |  |
| SaveBar | Says what was changed and not saved, and saves or discards it. | own | Button, Icon |  |
| EmptyState | Says why there is nothing to show and what to do about it. | own | Button, Icon | Nothing yet, nothing matches, no access, not found, failed. There is no ErrorState. |
| Skeleton | Keeps the place of what is still loading. | own |  |  |
| LiveIndicator | Says whether a page that changes by itself still does. | own | Button, Icon, Time |  |

<!-- /generated -->
