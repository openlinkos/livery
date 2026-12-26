# Speed

What the page may do in one frame, for whoever writes a component or a style. A screen gives 60 frames in a second and more, so all of it together has a few milliseconds: the script, finding out which rules hold, the layout and the drawing. A long table that takes 80 ms for a frame cannot be scrolled, however good it looks.

The limits are counts and not times. A count is the same on a laptop and on a busy machine that runs the tests. A time is not. Where nothing can be counted, the work is compared with other work that is done at the same moment, in the time of the processor and not of the clock (`packages/conformance/src/effort.ts`).

## What a component may do

| While | At most | Checked by |
| --- | --- | --- |
| A person scrolls a long list | One drawing by React for a frame, of the lines that come. No line that stays is drawn again, and none comes in or leaves as if it was another one. | `Table/only what comes`, `packages/livery/test/frames.browser.test.tsx` |
| A person scrolls a long list | Two layouts for a frame that a script asks for. | `frames.browser.test.tsx` |
| A person scrolls past what is open under rows, of any height | The same as without. Rows go exactly as far as a person scrolls, also when the height of what comes was only a guess. | `frames.browser.test.tsx` |
| Something above what is in view gets another height, or is opened or closed | What is in view stays where it is. | `Table/the place in a long table`, `frames.browser.test.tsx` |
| A row is opened in a long list | A fixed number of drawings and layouts. | `frames.browser.test.tsx` |
| A list has 1,284 entries | 60 of them and 2,500 elements in the document. | `frames.browser.test.tsx` |
| A tree shows 2,000 entries | All are in the document with their name and what they say. Those near the view, and never more than were seen, have their icon, their box and what can be done with them. | `frames.browser.test.tsx` |
| An entry of a tree is chosen, or the page gives the tree another function | What is drawn again is the entry and those around it, or what can be done with the entries near the view. | `frames.browser.test.tsx` |
| A row comes into view, or one page follows another | A new style only for what has come. The browser counts the elements itself. | `frames.browser.test.tsx` |
| Many things move at once | A fixed number of layouts, however many things move. | `frames.browser.test.tsx` |
| The pointer goes along a chart | The cursor and its card. Scales, lines and dates are worked out when the data or the size changes. | `frames.browser.test.tsx` |
| A part gets another size | It is told once in a frame. What it changes then does not change the size that it is told about, or changes it in the next frame. | `frames.browser.test.tsx` |
| A comparison has 4,000 lines, in one place or in hundreds, from two texts or from a patch | Styles and layout for 400 of them. The others are in the document, where they can be found, selected and read out. | `frames.browser.test.tsx` |
| Two texts of 2,000 lines are compared | Twice the work of as many lines that are only new, and six times the script that draws the same lines by itself. | `Diff/long texts` |
| A terminal is there | One place on the graphics card, and none when it has gone. | `Terminal/card` |
| A person finds something in a terminal while its program writes | The lines that the program has written, and those on the screen. What has scrolled out was read once. Marks for the words in view. | `packages/livery/test/finder.browser.test.ts` |
| Nobody does anything | No drawing, no layout, no timer for each frame. | `frames.browser.test.tsx` |

How one stays within them:

- **What changes often stands in a small component of its own.** The place in a list is known to the box that scrolls and not to the whole table. An entry of a long list is a `memo`.
- **An entry gets values and functions that stay the same.** `useSteady` of the foundation makes a handler that is the same at every render. A new object, array or function in a prop draws every entry again.
- **First read everything, then write everything.** `getBoundingClientRect`, `offsetHeight`, `getComputedStyle` and `getAnimations` make the browser finish the layout first when anything was written before. A loop that reads one and writes one lays out the page for each round.
- **What is set already is not set again.** React looks at the component once more when a state gets the value that it has, and in a handler for `scroll` that is a second drawing in every frame. Ask first whether it is another one.
- **A height that opens does not grow.** What is new stands there at once, and what stands below it slides away with a transform. An animated height lays out everything below it in every frame.
- **A context gives the same value while nothing in it has changed.** Everything that reads it is drawn again otherwise.
- **What only waits is not drawn.** A tip, a menu and a card are there when somebody asks for them, and take no second drawing before that.

## What a style may do

| Rule | Checked by |
| --- | --- |
| Only what costs no layout moves: `opacity`, `translate`, `scale` and what is only painted. | `motion/cheap` |
| A registered property that inherits moves only where it is drawn: on `::before` and `::after`, or on a part that holds little. | `motion/inherited` |
| `:has()` on a part that can hold a page or a long list says something about that part alone, and not about what is in it. | `style/reach` |
| After `+` and `~` comes one part with its name, and nothing below it. | `style/reach` |
| `::selection` for everything is written `:not(:root)::selection`. Its colours go on from parent to child, so a rule for the root gives the whole page another style whenever the root gets one. | `style/reach` |
| What is behind a part is blurred only where there is one of it, by 32 pixels at most. | `style/blur` |
| What repeats for ever moves `opacity`, `translate`, `scale` or `rotate`, which the browser does beside the page. A ground or a shadow that runs for ever is painted anew in every frame, so it stands on few and small parts. | By reading |

The rules about selectors are there because of how a browser finds what a change can concern. It goes by the names of attributes and not by their values, and every part has the same one, `data-livery`. This rule is meant for a page with a brand in it:

```css
/* Refused. */
[data-livery="page"]:has(> [data-livery="page.brand"]) > [data-livery="page.header"] {
  text-align: center;
}
```

For the browser it says: whenever anything with `data-livery` comes or goes anywhere in the page, look again at everything in the page that has `data-livery`. With one such rule, each row that is scrolled into view cost more than a whole frame.

Let the part itself keep the answer in a property, and ask for that:

```css
[data-livery="page"]:has(> [data-livery="page.brand"]) {
  --sample-page: alone;
}
@container style(--sample-page: alone) {
  [data-livery="page.header"] {
    text-align: center;
  }
}
```

A property goes on to everything in the part. Where only its direct children are meant, register it with `inherits: false`:

```css
@property --sample-holds {
  syntax: "*";
  inherits: false;
}
```

`:has()` on something small, such as an `Identity` or a `Field`, may go on to what is in it. So may `:has()` in the last place of a selector, on any part: then only that part is looked at.

A property that moves is the other thing that reaches everything. When a page changes the colour of its light from `--sample-light`, and the property is registered and inherits, all that stands in the page has another style in every frame, also what never reads it. So the page sets the colour at once, and each light goes there slowly by itself:

```css
[data-livery="app-shell"]:has([data-livery="page-header"][data-status="danger"]) {
  --sample-light: var(--lv-color-status-danger-fill);
}
[data-livery="app-shell"]::before {
  background: linear-gradient(var(--sample-light), transparent);
  transition: --sample-light 700ms;
}
```

The rows of a new table read no figure that counts from 0 to 1 either. The table says for a second that it is new, with a property that has one value, and each row has an animation of its own with its own delay.

## How to measure

The counts say that nothing has become worse in kind. How long it takes shows a recording in the browser, of a build and not of the development server, in a fresh page, with the style that is meant and with real data. Scroll by 40 pixels in each frame and look at “Recalculate style” and “Layout”. When one of them grows with the size of the page and not with what has changed, look for a rule from the table above. When the script does, look for a component that is drawn and has not changed.

`packages/livery/test/speed.browser.test.tsx` has wide limits in milliseconds for the largest changes, against mistakes that no count finds.
