---
"@openlinkos/livery-spec": minor
---

A person chooses how terminals are drawn, and every style has to have what can be chosen. The resolver document of a style needs two more modifiers, `palette` with `dark`, `light`, `soft-dark`, `soft-light` and `contrast`, and `font` with `system`, `legible` and `narrow`. The manifest names the files of the fonts under `fonts.terminal`. The new role `font.terminal` is the font of terminals when nobody has chosen one.

`Terminal` has the parts `match`, `tools`, `find`, `found`, `bar`, `moment` and `moments`. `hint` stands in `tools` now, and `seek` in `bar`. The message `Terminal.speed` is only the name “Speed”, without `{speed}`. The speeds themselves are `Terminal.times`.

A definition can say which functions the element behind `ref` has, with `ref.functions`.
