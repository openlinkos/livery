# Patterns

Some questions concern several components at once. The components are made to fit these answers, and the pages of [the console set](../../pages/README.md) follow them. Each pattern ends with the screens that show it. Their names are the ids in the manifest of the set; the site shows every one under “Examples”.

What a single component does is on its page. It is not repeated here.

| The question | Pattern |
| --- | --- |
| What stands where there is nothing? | [Empty](#empty) |
| What does a person see until the data is there? | [Loading](#loading) |
| What if it does not come, or cannot be done? | [Failed](#failed) |
| Can one trust what is on the page? | [Live and out of date](#live-and-out-of-date) |
| When is a mistake shown, and where? | [Mistakes in a form](#mistakes-in-a-form) |
| When does a change count? | [Saving](#saving) |
| What happens to changes when somebody leaves? | [Unsaved changes](#unsaved-changes) |
| How is something deleted? | [Destructive actions](#destructive-actions) |
| How does one find rows, and act on many? | [Filters and actions on many](#filters-and-actions-on-many) |
| Pages, more, or all at once? | [Long lists](#long-lists) |
| Where does one entry of a list open? | [From a list to one thing](#from-a-list-to-one-thing) |
| How are things shown that belong to something? | [Things in groups](#things-in-groups) |
| How is one thing shown? | [Object page](#object-page) |
| How does one tell things and people apart? | [Names](#names) |
| How does a person learn that something happened? | [Messages](#messages) |
| What if it takes minutes? | [Long work](#long-work) |
| How is a secret shown? | [Secrets](#secrets) |
| What does somebody see who may not? | [Permission](#permission) |
| How does a person get from page to page? | [Getting around](#getting-around) |
| What stands on a page before one has signed in? | [Pages without the frame](#pages-without-the-frame) |

## Empty

**When:** a list, a part of a page or a whole page has nothing to show. **With:** `EmptyState`, and `empty` of `Table`, `Timeline`, `LogViewer`, `StatusStrip`, `ListDetail`.

The reason decides the words and the way on. Find out which it is before writing any.

| Reason | Says | Offers |
| --- | --- | --- |
| Nothing yet | What one would have here and what it is good for | The first step, as the button that the page has for it anyway |
| Nothing matches | That nothing fits the search or the filters, and what was searched | To take the filters away |
| No access | Who has it, or who can give it | To ask |
| Not found | What was looked for | The list where it would be |
| Nothing to do | That all is well | Nothing |

- A page that has never been used shows no filters and no heads of a table: there is nothing to filter. With filters set, both stay, because they are the way out.
- A part of a page says it for itself. The rest of the page goes on.
- When a page has nothing else to show, it has no `PageHeader`. The title of the `EmptyState` is then that of the page.

**Not:** “No data”. An empty table without words. The first step where filters hide what is there.

Screens: `machines.first-use`, `vault.empty-folder`, `overview.first-use`, `machines.no-match`, `audit.no-match`, `alerts.all-clear`, `machine.not-found`, `monitor.new`, `areas.first-use`

## Loading

**When:** data is on its way. **With:** `busy` of the component that will show it, and `Skeleton` where no component does.

- The first time, every part keeps its place, in the shape of what comes. What is known already stands there: the title from the address, the navigation, the filters.
- Later the old content stays and is marked as busy. Nothing that a person is reading goes away because it is fetched again.
- The parts load each for itself. A page does not wait for the slowest.
- Buttons for what is not there yet are `disabled`, in their place.

**Not:** a wheel in the middle of a page. An `EmptyState` until the data comes. A bar when nobody knows how far it is.

Screens: `overview.loading`, `machines.loading`, `machine.loading`, `monitor.loading`, `channels.loading`, `settings.loading`

## Failed

**When:** something could not be loaded, sent or done. **With:** `error` and `onRetry` of the component, `Callout` with `status="danger"`, `EmptyState` with `reason="failed"` for a whole page.

- It says what went wrong and what stands now, in words for the person who reads it, and offers the next step. A number to refer to stands beside it when there is one.
- It stands where the result would be: a chart in the place of the chart, a form at the button that sent it.
- What is there stays, with the failure above it. What was entered is never lost.
- The rest of the page works.

**Not:** a toast alone. “Something went wrong”. A code without words. A whole page given up for one part.

Screens: `overview.part-failed`, `machines.failed`, `monitor.failed`, `monitor-form.not-saved`, `run.failed`, `terminal.lost`, `problem.failed`

## Live and out of date

**When:** a page changes by itself. **With:** one `LiveIndicator` at the head of the page, `stale` of the components below it, `Time`.

- One sign says it for the whole page. When the connection is lost, it says since when and offers to connect again.
- The values stay, marked as old. A figure from ten minutes ago is worth more than none.
- A chart ends where the data ends. It does not draw a line to now.
- What comes in does not move what a person is reading. A log follows its end only while the person is there.
- “Now”, “today” and “2 minutes ago” go on by themselves.

**Not:** a sign on every card. Values that go away when the connection does. A zero for a value that nobody knows.

Screens: `machines`, `machines.stale`, `machine.offline`, `machine.log`, `monitor.down`, `terminal.lost`

## Mistakes in a form

**When:** something was entered that cannot be taken. **With:** `Form`, `error` of `Field`, `Callout` for what no field can answer for.

- What is allowed stands in `help`, before anybody types. The `error` says what to do, not only what is wrong.
- A field is judged when the person leaves it or sends the form, not while they type. The mistake goes as soon as the value is right.
- On sending, the focus goes to the first field with a mistake. `Form` says at the top how many there are and names them, and each name leads to its field.
- A mistake that only the server can find stands at its field as well.
- What no field caused stands at the button that was pressed.

**Not:** a button that sends and is `disabled` until all is right: nobody learns what is missing. A mistake in a toast. For a sign-in, which of the two was wrong.

Screens: `monitor-form.mistakes`, `monitor-form.not-saved`, `run-form.mistakes`, `settings.not-saved`, `reset.too-weak`, `sign-in.refused`, `sign-in.code-refused`

## Saving

**When:** a person changes something that is kept. **With:** `Form`, `SaveBar`, `Switch`, `SegmentedControl`.

| What is changed | How it counts |
| --- | --- |
| A new thing, or a thing as a whole | A `Form` with one button that names what it does: “Create the monitor”. While it is sent, the button is `busy` and nothing can be sent twice |
| Settings that belong together | They wait. A `SaveBar` comes with the first change, says what was changed from what to what, and saves all of it |
| One thing that is on or off, or one of a few | It counts at once, and the control shows it |

- A page has settings that wait or settings that count at once, never both. Nobody could tell which is which.
- “Saved” is said when it is saved, not when it was asked for.

**Not:** a button “Save” under every section. A `SaveBar` for a `Dialog` or a `Drawer`: these have their own buttons.

Screens: `monitor-form.sending`, `settings.changed`, `channels.editing`, `account`

## Unsaved changes

**When:** a person is about to lose what they entered. **With:** `changed` of `Dialog` and `Drawer`, `ConfirmDialog` before leaving a page.

- Ask only when there is something to lose. A form that nobody touched closes.
- The question says what is lost. “Stay here” is the way out that Escape takes as well.
- `Dialog` and `Drawer` ask by themselves when they are `changed`. For a page, the project's router does.
- What can be kept is kept: a draft needs no question.

**Not:** the question after saving. “Are you sure?”.

Screens: `settings.leaving`, `channels.editing`

## Destructive actions

**When:** something goes away or stops. **With:** `Button` with `intent="danger"`, `ConfirmDialog`, `Toasts` with an `action`.

| What is lost | What to do |
| --- | --- |
| Nothing, it can be undone | Do it. The toast offers “Undo” |
| Something, for good | `ConfirmDialog`: what is lost, in names and numbers, and what stays. The button repeats the verb of the title |
| What many depend on: a workspace, a dozen machines | The same, and `phrase`: the name or the number has to be typed |

- The action is the last one of its page, its menu or its bar. On a page of settings it has a section of its own at the end.
- `intent="danger"` is for the step that does it and for the button that leads to it. Nothing else on the page is red for show.
- What only sounds dangerous is explained instead: “Nothing on the machines themselves is changed.”

**Not:** a question for what can be undone. “OK” and “Cancel”. Two questions in a row.

Screens: `machines.removing`, `team.removing`, `settings.deleting`

## Filters and actions on many

**When:** people look for some of many rows, and do something with them. **With:** `FilterBar`, `Table` with `selectable`, `BulkBar`.

- Search and filters stand above the table and say how many rows are left. They belong into the address, so that a view can be sent to somebody.
- The box in the head chooses the rows that the table has. When more match on other pages, the `BulkBar` offers all of them, by their number.
- The `BulkBar` says how many are chosen and holds only what can be done with all of them. The one that removes is last.
- What is chosen is given up when the filters change: nobody should act on rows they no longer see. It stays from page to page of the same result.
- What can be done with one row stands at the end of the row, up to two as `IconButton`s, more in a `Menu`.

**Not:** a dialog for filters. An action that is `disabled` until something is chosen. Actions on many in the head of the page.

Screens: `machines`, `machines.selected`, `machines.no-match`, `team`

## Long lists

**When:** there is more than fits. **With:** `Table`, `Pagination`, `onLoadMore` of `LogViewer`, a `Button` under a `Timeline`.

| What it is | How |
| --- | --- |
| Some thousand rows that a person filters and sorts | All of them in one `Table`. It draws only those in view |
| More than that, or a server that finds and sorts | `Pagination` under the `Table`. A row then has a place that one can come back to |
| A stream in order of time: a log, what happened | More comes at the end one reads towards. `LogViewer` asks for earlier lines by itself; a `Timeline` has a button under it |
| The first few of something, on another page | Five rows and a `Link` to all of them |

**Not:** a list that grows as one scrolls the page: its end and what stands under it cannot be reached. Pages for rows that change every second.

Screens: `machines`, `audit`, `machine.log`, `overview`

## From a list to one thing

**When:** a person opens an entry of a list. **With:** `rowHref`, `onRowPress` or `rowDetail` of `Table`, `ListDetail`, `Drawer`.

| What a person does there | How |
| --- | --- |
| Works on one thing for a while | A page of its own, with an address and the way back in its `Breadcrumb` |
| Decides one after the other | `ListDetail`: the list stays, the detail stands beside it, and after a decision the next one opens |
| Wants to know one thing more, and goes on with the list | `rowDetail`: it opens under the row, and several can be open to compare them |
| Has a quick look at all of it, or changes a few fields | A `Drawer` over the list |

- Whatever it is, it has an address, so that it can be sent and reloaded. Only what opens under a row need not have one. It is no place of its own, and has a link to the page of the thing when there is one.
- The row that is open is the `currentRow` of the table.
- In a narrow window `ListDetail` shows one of the two, with a way back. A table that does not fit is a list there, see [`Table`](../components/table.md#in-little-room).

**Not:** a form under a row: the list goes on changing around it. A `Dialog` to read something. A thing that opens in a drawer from one list and on a page from another.

Screens: `machine`, `alerts.open`, `runs.open`, `audit.record`, `audit.file`, `channels.editing`

## Things in groups

**When:** the entries of a list belong to something. **With:** `rowGroup` or `rowParent` of `Table`, `Tree`.

| What the group is | How |
| --- | --- |
| A title over entries that one reads together | `rowGroup`, with one line about the group in `groupSummary` |
| A thing itself, with a condition, figures and a menu, that stands for its entries while it is closed | A row, and `rowParent` for those that belong to it |
| A place to go to, with more places in it | A `Tree` beside the list of what is in the chosen one |
| A short way to say “all of these”, for something that is done with many | A `Tree` with `selectable`. The button that does it says how many are chosen |

- What needs a person is open at the start, and the rest is closed. A closed row says how many are in it, and shows the worst of what is in there.
- A search finds entries and keeps the groups that they stand in, open.
- The count of the filters is that of the entries, without the groups.

**Not:** groups in groups in a table. A group with one entry.

Screens: `monitors`, `monitors.nested`, `vault`, `run-form`

## Object page

**When:** a page is about one thing. **With:** `PageHeader`, `Tabs`, `Split`, `FactList`, `Stat`, `Section`.

- At the head: its name, its condition, one line that says what it is, and one main action. All else that can be done is in a `Menu` beside it.
- When something is wrong, that comes first, with what to do about it.
- Then the figures that change, then what happened. Facts that seldom change stand at the side.
- `Tabs` with addresses for views that are used on their own: a log, files, a terminal. Not for sections that are read one after the other.
- Titles go down one level at a time: the page, a `Section`, a `Section` in it. The third is the last one that a page needs.

**Not:** a page that begins with a table of facts. The action that deletes the thing as a button at the head.

Screens: `machine`, `monitor`, `monitor.down`, `vault.item`, `run`

## Names

**When:** a person, an agent, a machine or a thing is named. **With:** `Identity`, `IdentityGroup`, `Code`, `Time`, `Amount`.

- The same thing looks the same everywhere: in a table, in a picker, beside what happened. `Identity` with its `kind` does that. An agent is never shown as a person.
- The name comes first and is whole. What tells two of the same name apart stands below it: an address, a role.
- What a machine reads, an address, a version or a key, is in `Code`. It can be copied when people need it elsewhere.
- A moment is a `Time`, a figure with a unit an `Amount`. Nobody writes either by hand. What happened a moment ago is `relative`; what is compared or kept is exact.
- In a list by time, the day is said once and the entries have their time. In a column, what holds for all rows stands in the head.

**Not:** an ID that nobody knows as the name. A name cut in the middle without a way to read it.

Screens: `machines.long-names`, `machine.long-names`, `team`, `audit`, `monitors`

## Messages

**When:** something happened that a person should know. **With:** `Toasts`, `Callout`, `Timeline`, `count` of `IconButton` and of `NavList`.

| What happened | Where it stands |
| --- | --- |
| What the person just asked for is done, and the page does not show it | A toast, when it is done. It goes by itself |
| Something about this page needs to be known or done | A `Callout` at the head of what it concerns. It stays until it is no longer so |
| Something happened while the person was away | A list behind the bell: a `Timeline` in a `Popover`, with what is new marked |
| Something waits for a person | A number at the entry of the navigation that leads there |

- One thing is said once. What is on the page needs no toast.
- A number counts what waits for this person, not everything there is. With nothing waiting there is none.

**Not:** a toast for a failure that has to be acted on. A `Callout` for good news. Several callouts on top of each other.

Screens: `overview.notified`, `account.unprotected`, `monitor.down`, `alerts`

## Long work

**When:** something goes on for longer than a person wants to wait. **With:** `Progress`, `Timeline`, `LogViewer`, `StatusBadge`.

- It goes on without the page, and the page says so. The button that began it is `busy` only until it has begun.
- The page shows how far it is, about how long it takes, which step it is at, and what the machine writes.
- It can be stopped, and says what is left behind then.
- When it fails, the state of things comes before the ways to go on. The log opens at its end.

**Not:** a bar that stands at 99%. A dialog that has to stay open.

Screens: `run`, `run.failed`, `machine.files`, `terminal.connecting`

## Secrets

**When:** a password, a token or a key is entered, shown or handed over. **With:** `SecretInput`, `CodeBlock`, `Code` with `copy`, `QrCode`, `Dialog`.

- A secret that is kept stays hidden until somebody asks to see it. It can be copied without being shown.
- One that is shown only once says so, in a `Dialog` that does not close by a press beside it.
- Whatever a camera reads also stands there as text.
- What a password has to be is said before it is typed.
- Where reading is recorded, the page says so.

**Not:** a secret in a toast, in an address or in the text of a question. Dots in the place of a secret that nobody can show again.

Screens: `vault.item`, `vault.locked`, `account.new-token`, `account.second-factor`, `setup.recovery-codes`, `machines.adding`

## Permission

**When:** a person may not see or do something. **With:** `EmptyState` with `reason="no-access"`, `disabled` with words beside it.

- What a person may never do is not there.
- What they could do if something changed is there, `disabled`, and the reason stands beside it.
- Who opens an address without access learns what it is, who has it and how to ask. If even its existence is a secret, it is “not found”.

**Not:** a button that fails for want of a right that was known before. A page without words.

Screens: `team.no-access`, `problem.no-access`, `vault.locked`

## Getting around

**When:** a product has more pages than one. **With:** `AppShell`, `NavList`, `ObjectSwitcher`, `Tabs`, `CommandPalette`.

| Where a person wants to go | Where it stands |
| --- | --- |
| Another page | In the `sidebar`, in groups |
| Another kind of work, when different people have different ones | In `areas`. The sidebar then has the pages of the current one |
| Another side of the same thing | In `Tabs` with addresses, on its page |
| The same page for another workspace | In an `ObjectSwitcher`, before everything that depends on it |
| Their own account | In a `Menu` at the end of the bar |
| Anywhere, by its name | In the `CommandPalette`, which has all pages of all areas |

- One list is enough for most products. Areas are for those in which most of the list would concern somebody else.
- What a page belongs to is marked at every level, also on the pages below it. A page that belongs to nothing marks nothing.
- What waits for a person is counted at the entry that leads there, and once more at its area.

**Not:** areas because the sidebar looks long: groups do for that. The same page in two areas. A way that is only in the palette.

Screens: `areas`, `areas.single-page`, `areas.none`, `areas.crowded`, `overview`, `overview.searching`

## Pages without the frame

**When:** somebody has not signed in, or comes from a mail. **With:** `Page` with `brand` and `width="narrow"`, `Form`.

- One question to a page, one main action, and one way for those who cannot answer it.
- The name of the product stands above everything, at the same edge as the title and the fields.
- The page says what comes next. The end of a way has a page as well, with a door that leads on.
- What was found out about an account is not told: a link “was sent, if there is an account”.

**Not:** a menu that leads to pages one cannot open. A question of which the answer is known already.

Screens: `sign-in`, `sign-in.code`, `join`, `reset.sent`, `verify`, `setup`

## Adding a pattern

A pattern is added when a second page needs the same answer from more than one component. It says when, with what, the rule, what not to do, and which screens show it. If no screen does, the page set gets one first. An answer that concerns one component belongs on its page.
