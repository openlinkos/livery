---
"@openlinkos/livery-conformance": minor
---

The checks `tokens/palettes` and `tokens/fonts` ask a style for the palettes and the fonts that a person can choose for terminals. New checks for `Terminal`: finding, addresses in plain text, `focus()` and `paste()`, the settings of a person, a given size, asciicast files, positions and moments. The check `ref` tries the functions that a definition names.

The wrapper of a style gets `terminal` beside `children`, and has to pass it to `LiveryProvider`. Its type is `Wrapped`.
