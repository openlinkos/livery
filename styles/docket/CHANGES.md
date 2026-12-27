# Changes of Docket

## 1.1.0, 27 December 2026

New parts. A project that uses 1.0.0 changes nothing in its pages, but its lists look different where a state has no thing:

- `List` shows every group that it is given. One without a thing is a strip with the count zero. A project that wants it gone leaves the group out. Eight states fit, where six did before.
- A group takes a `sum`, such as the weight of its things. It stands under the count, also when the list is in another order.
- `RowName` takes a `mark` for the kind.
- `Counts` shows a state with the count zero.
- `Steps` shows the way of a matter from its first step to its last. Rule 35 is about it.
- `Lines` takes a `total` as its last line.
- `Frame` takes a `count` for each page of a function, beside the one of the function.
- A fact in the `strip` of a `DeskPage` can lead to an address (`to`).
- A command of the `CommandPalette` can be found by further words (`words`).
- `onSubmit` of a `FormPage` can wait for a server.
- `Missing` is the page for an address that leads to no matter. `Empty` takes `whole`, when its title is that of the page.
- Rules 35 to 37. Rule 11 allows eight states.

Corrected:

- A long name goes on in the next line of a list. It was cut off.
- On a phone a list has the names of its columns, which sort it, and the tick for all rows.
- On a phone the filters could not be reached while the search had something in it. Their button stands before the search now, and stays.
- The word of a radio button and what stands in it can be pressed.
- A dialog on a public page takes the whole width. It left room for a column that such a page does not have.
- A press on the chosen day in the calendar of a `DateField` closes it. It took the day away and left the calendar open.
- Where the browser does not let the page write to the clipboard, `Copy` selects what is to be copied.

## 1.0.0, 26 December 2026

The first version, made to version 1 of the Livery style specification.
