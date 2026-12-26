---
"@openlinkos/livery": minor
"@openlinkos/livery-spec": minor
---

`Tree` can do more with an entry. `itemActions` puts up to two buttons at its end, such as a star or a menu. `status` with `statusLabel` says in what condition it is. With `selectable`, a person chooses several: a box on a group takes all in it, and shows a dash when only some are chosen. `onSelectedChange` gives what contains nothing itself, never a group.

An entry of a `BarChart` can have an `href`. The bar is then a link that says its name and its amount, by keyboard and pointer, and so is the name in the table. It uses the `navigate` of `LiveryProvider`.

`Diff` takes a change as a `patch`, a unified diff of one file, in place of `before` and `after`. It says how many lines are left out between two places, whether the file is new or was removed, and where a text ends without a line break. A patch that cannot be read stands there as it came, under a warning. A long comparison with changes in many places draws faster too.

A project has nothing to change. A style keeps working, because the base dresses what is new in a quiet way. To make it its own, a style adds these parts:

- `Tree`: `picker`, `badge` and `actions`. The box in `picker` is made of the parts of `Checkbox` and looks like one already.
- `BarChart`: `link`, at rest, under the pointer, pressed and with the focus. It lies over the entry and is empty, so a style changes what comes after it.
- `Diff`: `gap`, `section`, `file`, `ending` and `problem`. A `gap` is no button, and should not look like a `fold`.
