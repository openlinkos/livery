# Changes of Ledger

## 1.1.0, 26 December 2026

New parts. A project that uses 1.0.0 changes nothing.

- The recipe `DocumentPage` for a page that is read and looked up, with `Prose` for its text, `CodeBlock`, `Stage`, `Gallery` and `Swatch`. Rules 31 to 34 are about them.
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

## 1.0.0, 26 December 2026

The first version, made to version 1 of the Livery style specification.
