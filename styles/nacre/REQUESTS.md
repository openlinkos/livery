# Requests

What this style works around, or cannot do from a style. When one is solved, remove the workaround it names and then the entry.

## Base and specification

1. **From right to left, the name of a limit runs out of the chart.** `packages/livery/css/components/line-chart.css` moves the name back with `:dir(ltr)`. The drawing runs from the left in both directions, so the name has to be moved back in both. The style repeats the rule for `:dir(rtl)` (`css/components/line-chart.css`).
2. **A toast covers the bar at the foot of the page.** Both stand in the same corner, so after saving, the toast lies over the buttons of `SaveBar`. The style puts the toasts above the bar with an anchor (`css/components/toasts.css`). The base should do it for every style.
3. **A style cannot have tokens of its own.** The edges and the glass are values of the design, but they stand in `css/light.css` and not in the token files.
4. **The icon in the name of a row cannot have a status.** The list of alerts puts the sign of a failure or of a warning into `Identity`. It is grey, because nothing in the document says that this sign has a meaning.

## Pages and checks

5. **`checkScreens` renders with a mode only.** A run without a mode would find a style that follows the system in its tokens and not in its own properties.
6. **The settings page never takes over what was saved.** "Changes not saved" stays after the toast says that the settings are saved, because `saved` does not change. So nobody sees the bar leave.
