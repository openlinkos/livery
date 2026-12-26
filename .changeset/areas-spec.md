---
"@openlinkos/livery-spec": minor
---

Four icons are new, and the manifest of a style has to draw them: `command`, `emergency`, `favorite` and `scan`.

`AppShell` has the parts `areas` and `pages`. `NavList` has the part `more`, and its root says with `data-arrangement` whether the entries stand in a `column` or in a `row`. A style that has rules for `NavList` should have some for the row: the mark of the current entry goes sideways there, and a group has no heading.

`rootAttributes` asks for the choices of a root that come from no prop, such as this `arrangement`.
