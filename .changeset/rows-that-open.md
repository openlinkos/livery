---
"@openlinkos/livery": minor
"@openlinkos/livery-spec": minor
---

A row of a `Table` can open. `rowDetail` says what stands under it, and `rowParent` which row it stands under itself. The table keeps which rows are open, or the project does with `openRows` and `onOpenRowsChange`. A long table also keeps what is in view in its place when rows are added above it.

A project has nothing to change. A style keeps working, because the base dresses what is new in a quiet way. To make it its own, a style adds four parts and two states of `Table`:

- `fold`, the cell before the name, and `toggle`, the button in it: at rest, under the pointer, pressed, with the focus, and turned when its row is `open`.
- `detail`, the line under an open row, and `content`, the cell in it. `content` and the cells of rows need a ground that nothing shows through, because the rows below slide off what opens. Do not animate its height.
- `open` on `row`, and `nested` on a row that stands under another one, with its depth in `--livery-level`.
- All of it once more with `data-collapsed`, where the button stands between the box to choose the row and the name.

A `Table` can now stand inside another one. A rule that goes from the root down to a part that belongs to one table alone, such as the bar for `busy`, has to go from child to child.
