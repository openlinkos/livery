# Changes of Ledger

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
