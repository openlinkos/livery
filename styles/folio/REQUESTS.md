# Requests

What this style works around, or cannot do from a style. When one is solved, remove the workaround it names and then the entry.

## Base

1. **From right to left, the name of a limit runs out of the chart.** `packages/livery/css/components/line-chart.css` moves the name back with `:dir(ltr)`. The drawing runs from the left in both directions, and `:dir()` says `rtl` there. So the rule does not apply, and the name stands beside the plot. The style repeats it for `:dir(rtl)` (`css/shared/charts.css`).
2. **A message covers the bar at the foot of the page.** Both stand in the same corner, so after saving, the message lies over the buttons of `SaveBar`, and after an action on rows over those of `BulkBar`. The style hangs the messages above the bar with an anchor (`css/components/toasts.css`). The base should do it for every style.
3. **Without a `LiveryProvider`, less movement still means waiting.** The last rule of `packages/livery/css/reset.css` takes the duration out of animations and transitions but leaves the delay. What comes in by turns then pops in by turns. With the provider it is right.
4. **A change of the mode is not at once.** What has a transition for its ground goes to the other mode in 60 to 120 ms, and everything else is there in the first frame. One sees the page go through grey rows. The provider should switch transitions off for the frame in which it changes `data-mode`.
5. **A property of a style is written for two selectors.** What the style mixes from its tokens stands on `:root` and `[data-mode]` (`css/ink.css`), because a part of a page can have another mode. Nothing tells a style that forgets the second.

## Pages

6. **The settings never take over what was saved.** "Changes not saved" stays after the message says that the settings are saved, because the pages give the bar the same changes again. So nobody sees the tick in its button and the bar leave.
