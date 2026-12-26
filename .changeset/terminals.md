---
"@openlinkos/livery": minor
---

`Terminal` can do what people do in terminals all day.

- Words can be found in the screen and in the lines that have left it, with a button, Ctrl Shift F, or Command F on a Mac. Nothing has to be set for it.
- Addresses in plain text are links.
- The element that `ref` gives has `focus()`, `paste(text)`, `play()` and `pause()`.
- `fixedSize` gives a live terminal the columns and rows of somebody else, whose shell is watched. `write` takes later sizes, in turn with the output.
- `recording` takes the text of an asciicast file, version 2 or 3, as well as data, with changes of the size in both. `position`, `defaultPosition` and `onPositionChange` say where it is, `idleLimit` shortens the time in which nothing happens, and `moments` are the places that a person can go to. The speeds go from 0.5 to 8.

`LiveryProvider` has `terminal`, with what a person wants in every terminal: `textSize`, `font`, `palette` and `copyOnSelect`.
