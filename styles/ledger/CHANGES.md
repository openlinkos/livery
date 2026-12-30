# Changes of Ledger

## 2.0.3, 30 December 2026

A project that uses 2.0.2 changes nothing in its pages. A finished page looks as before, unless its text is shorter than the window.

Corrected:

- In a window of up to 860 pixels the text of a `DocumentPage` with a menu stands right under the menu from the start. While a page was still arriving, the text began up to 270 pixels lower and moved up as more of it came. When the whole text was shorter than the window, a gap stayed under the menu.

## 2.0.2, 29 December 2026

A project that uses 2.0.1 changes nothing in its pages for them to work. Then give `required` to every `Field` that has to be filled in, and take away what the page did for it itself:

```tsx
// before
<Field label="Name" error={sent && !name.trim() ? "Enter a name." : undefined}>
// now
<Field label="Name" required="Enter a name.">
```

New:

- `Field` takes `required`, the sentence that it says when the form is sent without it. Its control is marked for a screen reader. `FormDialog`, `Dialog`, `SettingsPage` and `SignInPage` call `onSubmit` or `onSave` only when every such field is filled in. The first empty one gets the focus. Rule 9 says so.

Until now a page had to do all of this itself, and nothing here said that a field can be marked. When a real product changed its style, a hundred fields lost the mark that a screen reader reads. Some could be sent empty: `required` stood on the `PasswordField`, and the browser does not check a form in a dialog here.

A `DateField` and a `FileField` are buttons, which cannot carry that mark. The form is held for them as well.

## 2.0.1, 28 December 2026

A project that uses 2.0.0 changes nothing in its pages. A phone still shows every column of a `Table` that does not have `phone: "hide"`. Rule 16 now says when a column may have it. Look at each one that has it: the value must be on the page that the row opens or in what unfolds under it. Take `phone` away where it is not.

Corrected:

- A long name of a `Person` goes on in the next line. On a phone it went past the window, and the end of it could not be read. In a `Table` in a wider window it pushed the columns after it out of the sheet. A name has up to 200 pixels in a line there.
- Two controls in one `Field` are read aloud with their own names, when they have some: `aria-label` of `TextField` and `PasswordField`, `label` of `Select`, `RadioGroup` and `SegmentedControl`. Both had the name of the field. Rule 9 says when to give one.

## 2.0.0, 28 December 2026

A project that uses 1.3.2 changes its pages at the places below. Its look stays as it is. The console of a real product was redone in Ledger, with an interface in Chinese and English and a router of its own. What it lacked is here.

To change in the pages, where the type checker names each place:

- Ledger has no words of its own any more. Where a component said something in English when the project gave it nothing, it now asks for the words: `closeLabel` of `Dialog`, `closeLabel` and `label` of `Toasts`, `steps` of `NumberField`, `locale` of `DateField`, for which `react-day-picker/locale` has `enGB`, `enUS` and others.
- `words` of `BulkBar` is a function that writes the whole phrase: `words={(count) => `${count} selected`}` in place of `words="selected"`.
- Set `lang` on `<html>` to the language of the interface. The order of names, the form of numbers and the marks between words follow it. The order of names followed the browser before.

New parts:

- `go` of `connect` can return a promise, as `router.navigate` of React Router and of TanStack Router does. Pages then move and the focus goes along as with a router that draws at once. `movesItself: true` leaves the movement to the router. When the router stays where it is, nothing moves.
- `Link` leaves an address with its protocol, a `target` and a `download` to the browser.
- `Table` and `Name` take `onOpen` for an object without an address, such as a rule that is changed in a dialog. The whole row can be pressed, the name is a button, and the arrow keys go over it. `open` can give no address for a single row.
- A column takes `phone: "line"`, for a drawing of the project that is as wide as the row on a phone.
- A page in the menu of the `Frame` takes `part`, the name of the part that it begins. A function takes `unlisted` when something else leads to it, such as the account.
- `ShortList` and `Ranking` take `rest`, the way to the entries that they do not show.
- `CommandPalette` takes `onType`, for entries that a server finds.
- Rules 10, 14 and 16, and "Set up", have changed with these parts.

Corrected:

- On a phone the head of a table with ticks and without a column that sorts was a tick without a name. It has the name of the first column now.
- On a phone the parts of an overview with little in it stand right under each other. They were spread over the height of the window.
- A dialog without a form closes with one press of `Escape`. When it had been opened with the keyboard, the first press closed only the hint of the close button.
- Titles and the names of columns in Chinese, Japanese and Korean are divided evenly when they take two lines. The last one could have a single sign.
- The name in a row can be pressed over 31 pixels of its height. It was 19.
- A screen reader hears the values of a chart with the marks of the language, and the field for files by the name of its action.

## 1.3.2, 27 December 2026

A project that uses 1.3.1 changes nothing in its pages. On a phone the names of the columns look a little different.

Corrected, after `livery check` had begun to measure what is under the pointer on every ground, and to look at a page before and after its font comes:

- The chosen day of a calendar keeps its colour under the pointer. It had 1.1:1.
- A function that gets the focus from the keyboard on a phone comes out of the end of the row that fades. Its name and its ring were half gone there.
- On a phone the ring of the focus is seen whole on the names in the menu of a public page and on the head of the contents of a document. It was cut off at the top and at the side.
- On a phone the names of the columns that sort a table stand in columns of one width, and a long name goes on in a second line. They were as wide as their words, so that one could go into another line when Geist came. The names begin over those of the rows, and the tick stands before them.
- A unit of more than eight letters in `Courses`, such as "kilowatt hours", stands under its number on a phone in any case.
- The figures at the foot of the overview have a line for the name, the amount and the note each, as soon as the window is narrower than 1100 pixels.
- "At customs" and other names of ten letters have room for one line in eight counts at 360 pixels.
- No width depends on the digit zero of the font any more. A line of text was up to a sixth longer in Geist than in the font that stands in until it has come.

## 1.3.1, 27 December 2026

A project that uses 1.3.0 changes nothing in its pages.

Corrected, after an application with longer units and more columns to sort by had been checked:

- On a phone each name in the head of a table is as wide as its words. The declared `width` of a column held there too, so that the names lay over each other and some could not be pressed. The head goes on in a second line when one is too short, and nothing in it has to be pushed sideways any more.
- In `Courses` and `Figures` a unit that has no room beside its number stands under it. It was cut off: "thousand €" lost 2 pixels with four numbers between 680 and 1080 pixels.
- `before` of `Courses` has a line of its own under the number, at every width. It was cut short in a narrow column.
- A long number in `Courses` or `Figures` gets more room than the others, or a row of its own. It could be cut off.
- On a phone the name of a state in `Counts` breaks into lines.

## 1.3.0, 27 December 2026

A project that uses 1.2.0 changes nothing in its pages.

Corrected, after `livery check` had opened every page and every state of the example:

- A `Heartbeat` left out its oldest bars as soon as they had no room at their full distance, also beside a head that says "Last 48 hours". Its bars come closer first. Bars are left out only when each of them would be thinner than 2 pixels.
- Whatever gets the focus from the keyboard stops over the bar with the button in the settings, over the bar of a selection and under the heads of a table. Before, only fields and buttons did, so that a segment or a tick could lie behind the bar.
- A long title of a list breaks into lines. It pushed the search and the filters onto the actions beside it.
- The figures at the foot of the overview stand in one row or in equal rows. Four of them were a row of three and one between 680 and 768 pixels.
- The head of a `Disclosure` is 40 pixels high on a touch screen. It had 32.
- Until Geist has come, a font of the system stands in for it, scaled to the same width, so that a line breaks at the same place before and after.

Corrected, found by hand on a touch screen:

- A tap on a chart, a `Heartbeat` or a `Band` shows the value there, until something else is pressed, and a finger that is drawn along them reads one value after the other. A tap showed nothing, and the bars answered to the mouse alone.


## 1.2.0, 27 December 2026

New parts. A project that uses 1.1.0 changes nothing in its pages, but on a phone its lists look different:

- On a phone a row has its tick, and the head of the table stays as one line that is pushed sideways: the tick for all rows, and the names of the columns, which sort it.
- `Counts` takes a `sum` for each state, such as the weight of its objects. Eight counts fit, where six did before.
- `ObjectPage` takes `beside`, the way to the object above and below in the list, by its buttons or with the keys K and J. `inOrder` gives the objects in the order in which `Table` shows them.
- `Steps` shows the way of an object from its first step to its last.
- An entry of a `ShortList` on the overview takes an `action`. Rule 10 says when.
- `Table` leaves it to the page which row is unfolded when `unfold` gets `open` and `onOpen`, so that the address can keep it.
- `Missing` is the page for an address that leads to no object. `Empty` takes `whole`, when its title is that of the page.
- Rules 35 and 36. Rules 5, 7, 10 and 14 have changed with these parts.

Corrected:

- A long name goes on in the next line of a list. It was cut off.
- On a phone the parts of a public page could not be reached from its bar. They stand in a row under it now.
- On a phone the button of the filters was read as "1 Filters 1" when one was on.
- The word of a radio button and what stands in it can be pressed.
- In a row of fields the two steps of a `NumberField` stand at its end, also when it has no unit.
- A press on the chosen day in the calendar of a `DateField` closes it. It took the day away and left the calendar open.
- Where the browser does not let the page write to the clipboard, `Copy` and `CopyCode` select what is to be copied.
- `@tanstack/react-table` is no longer needed. Take it out of the packages when the project does not use it itself.

## 1.1.0, 26 December 2026

New parts, for which a project that uses 1.0.0 changes nothing:

- The recipe `DocumentPage` for a page that is read and looked up, with `Prose` for its text, `ProsePicture` for a picture in it, `CodeBlock`, `Stage`, `Gallery` and `Swatch`. Rules 31 to 34 are about them.
- The bar of `PublicPage` leads to other pages as well as to parts of the page: give a place `to` in place of `id`. On a phone such pages stand in a row of their own.
- `PublicPage` takes `kind`, a line above the title, and `first`, the first thing to do, beside the title. With `words.skip` its bar begins with a link to the content for the keyboard.

Corrected, after an application for the loans of a museum had been built with 1.0.0:

- The focus is no longer lost when what was pressed is gone, such as a removed row or the last action of an object. A form opens with the focus in its first field. A field that is wrong shows its focus.
- Ticks, switches and the words of a `SegmentedControl` keep their own names inside a `Field`.
- `BarChart` draws nothing for zero. It drew a line.
- The page of an object moves when it gives way to another function.
- `DateField` opens in the month of the first day that can be chosen, says its days as the application writes them, and takes a `locale`.
- `Table` leaves its order to the page when it gets `onSort`, so that the address can keep it. In the overview, what needs somebody comes first in the document. `NumberField` has `steps` for the names of its buttons.
- The rules have a small router, and say what is left to the project: the key of the palette and the last address of a list.
- The search and the account of the `Frame` can be left out.
- The choice of light or dark is kept under one name in all styles, `livery-mode`. An application that takes 1.1.0 begins once with the mode of the system.

Corrected, after the same application had been given another style and then Ledger again:

- A screen reader reads the values of `LineChart`, `BarChart` and a large `Heartbeat`, one with each press of an arrow key. `Home` and `End` go to the first and the last. These charts have the role `slider`. A test that looked for an `img` has to look for that.
- An object that takes the place of another begins at its top, and the focus returns to the row of the one that was open last: give `Frame` the address of the object as `objectAt`. A form that has its address under that of the object no longer moves the page.
- `Rolling` writes a number in the language of the page. `Courses` takes a `format` for it.
- A form in a dialog and the lists of the overview have names. `Escape` empties a search and leaves the dialog around it open.
- On a phone the second line of a row is read in full, the button of the filters says how many are on, two actions and the menu of an object fit into 320 pixels, and the days of a calendar are 36 pixels large. A dash with the class `ledger-none` takes no line.
- Six figures stand in one row or in two of three.
- In grey the parts of a bar looked alike. Every second part of a `BarChart` is hollow now.
- `Heartbeat` takes `whole` for a column that says how many bars it has. `NumberField` takes `sign`, which stands before the number. `Select` shows the `note` of an option.
- `BulkBar` belongs inside `ListPage`. Beside it, as the example had it, the last row of the list could not be moved out from under the bar.

## 1.0.0, 26 December 2026

The first version, made to version 1 of the Livery style specification.
