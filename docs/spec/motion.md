# Movement

What can move in an interface, how a style writes what is seen, and what holds for every style.

A style decides how much moves and how. It does so in CSS, with the token roles of [movement](tokens.md#movement). A project writes nothing for it and has one switch. What CSS cannot do by itself is done by `@openlinkos/livery` for every component in the same way: it notices the moment, marks the part, and gives the numbers that a rule needs.

- React takes an element out at once. The implementation keeps it on the page until its movement has ended.
- CSS does not know where something was before, or which entry was chosen before this one. The implementation measures it and writes it down.
- CSS cannot tell that a text is another one. The implementation marks the part, and draws the digits of a figure one by one.
- CSS does not know where the pointer is, or that a press was so short that nobody saw it.

Without a rule for a moment nothing moves, and nothing is kept, delayed or drawn a second time.

## Moments

Every occasion for a movement has a name. The table at the end says [which component has which](#which-component-has-which-moment), and the page of each component repeats its own.

<!-- generated: moments -->

| Moment | When | In the DOM |
| --- | --- | --- |
| `enter` | The part comes into something that is already there. | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| `follow` | The part comes together with what it stands in: a row with its table, an entry with its menu. It waits for its turn. | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| `exit` | The part is gone. Its element stays where it was until it has left, and nothing can be done with it. | `data-ending-style` |
| `arrive` | Something new comes into a list that a person is already reading. | `data-arriving` beside `data-entering` |
| `reorder` | The part has another place, because of a sort or of what came and went before it. | `data-moving`, with `--livery-move-x` and `--livery-move-y` |
| `resize` | The part has another size as well, because it shows another figure: a bar, a fill, a line. | `data-moving`, with `--livery-scale-x` and `--livery-scale-y` as well |
| `open` | The part opens to the height of what is in it, or closes. What is in it stays in the document. | `data-starting-style` and `data-ending-style`, with `--livery-height` |
| `select` | The part is chosen or current now, and another one of the same list was before. | `data-selecting`, with the place and the size of the other one as for `resize` |
| `change` | The part says something else: another word, another status. | `data-changing` |
| `count` | A figure becomes another one. Every digit that changes is an element of its own. | `data-rolling`, `data-digit` and `data-face` in the part |
| `hover` | A pointer is over it. | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| `press` | It is pressed, with a pointer or with a key. | `data-pressing` until the movement has ended as well, with the place of the pointer |
| `focus` | The keyboard comes to it. | `:focus-visible` |
| `load` | It waits for something. | `data-busy`, or the part that says so |
| `live` | What it shows is kept up to date. | `data-live` |
| `stale` | What it shows may be out of date. | `data-stale` |
| `attention` | It wants somebody to look. | `data-status="danger"` or `data-status="warning"` |
| `success` | What was asked for is done. | `data-outcome="success"` |
| `failure` | What was asked for has failed. | `data-outcome="failure"` |

<!-- /generated -->

The attributes stand on the part, beside `data-livery`. Each is taken away when nothing moves in the part any more. The implementation asks the browser what is running, so a style never says how long something takes in a second place, and there is no time that a movement has to keep to.

The numbers are custom properties on the same part:

<!-- generated: motion-variables -->

| Property | What it says |
| --- | --- |
| `--livery-index` | The place among those that come at the same time, from 0 to 12. |
| `--livery-turn` | The place among all that come with it in the same component, from 0 for the first to 1 for the last. For a chart that is drawn from one end to the other. |
| `--livery-stage` | The place of the block of the page that it stands in, from 0 to 6. |
| `--livery-delay` | How long it waits for its turn, made of the two above and `motion.stagger`. At most 400 ms. |
| `--livery-move-x` | How far to the right of its place it was. For a part that has another size as well it is counted from middle to middle. |
| `--livery-move-y` | How far below its place it was. |
| `--livery-scale-x` | How wide it was, as a multiple of what it is now. |
| `--livery-scale-y` | How high it was, as a multiple of what it is now. |
| `--livery-pointer-x` | Where the pointer is in the part, from 0 at the left to 1. |
| `--livery-pointer-y` | Where the pointer is in the part, from 0 at the top to 1. |
| `--livery-height` | How high a part is that opens, such as the content of a `Collapsible`. For its height. |
| `--livery-from` | The digit that was there, from 0 to 9. |
| `--livery-to` | The digit that comes, from 0 to 9. |

<!-- /generated -->

A length is in pixels, in a drawing in the units of the drawing. A property is there only while the movement lasts, so a rule that is not bound to the attribute needs a second value: `var(--livery-index, 0)`.

## How it works

### What comes

`data-entering` stands on the part for the whole of its movement, and `data-starting-style` before the first frame. So the first state goes into a rule for `data-starting-style` and the transition into one for `data-entering`:

```css
[data-livery="callout"][data-entering] {
  transition: opacity var(--lv-motion-normal) var(--lv-ease-enter), translate var(--lv-motion-normal) var(--lv-ease-enter);
}

[data-livery="callout"][data-starting-style] {
  opacity: 0;
  translate: 0 var(--lv-motion-near);
}
```

An animation on `data-entering` does as well. The part can be pressed, read and focused from the first moment.

Surfaces above the page, such as a menu, a dialog and a toast, have the same two attributes and `data-ending-style`. Their transition can stand on the part itself.

What a server has sent does not come in again when the script has loaded.

### Taking turns

Rows of a table, entries of a menu, tiles, bars and ticks that come together have their place in `--livery-index`, counted up to 12, and all of them in `--livery-turn`, from 0 to 1. The blocks of a page that is opened have `--livery-stage`. The base makes one delay of the first and the last:

```css
--livery-delay: min(calc((var(--livery-stage) * 3 + var(--livery-index)) * var(--lv-motion-stagger)), 400ms);
```

A style changes the pace with `motion.stagger`, or uses the numbers itself. Nothing may wait longer than 400 ms before it is seen.

A list that gets a few new entries while somebody reads it marks them with `data-arriving` as well: up to 10 entries, and not more than were there already. A filter that shows other rows or the next page of a table is not news.

### What goes

React removes the element. Before the browser draws, the implementation puts the same element back to where it was, out of the flow, with `data-ending-style`. What is around it has its room at once. When nothing that comes to an end is running in it, it is taken out for good.

A part that is leaving is only a picture: it has `inert` and `aria-hidden`, takes no press, and has lost its IDs and the names of its fields. If it had the focus, the focus has gone [where it goes when something is removed](conventions.md#when-what-has-the-focus-goes-away). Tests and scripts that look for elements leave it out with `:not([data-ending-style])`.

This holds for everything that has a moment, whoever took it out: a component, or a project that no longer draws a `Callout`.

```css
[data-livery="callout"][data-ending-style] {
  opacity: 0;
  scale: var(--lv-motion-small);
  transition: opacity var(--lv-motion-fast) var(--lv-ease-exit), scale var(--lv-motion-fast) var(--lv-ease-exit);
}
```

Not kept is what would begin again when it is put back: something that holds an `iframe`, a video, a sound or a script. A part that scrolls in itself is seen from its beginning while it leaves.

### What has another place

Before React changes a list, the implementation notes where its entries stand; afterwards it writes how far each one is from there and sets `data-moving`. One animation does the rest, for a row, a card, a tag, a bar, a toast or whatever a project has put into a `Stack`:

```css
[data-moving] {
  animation: livery-move var(--lv-motion-glide) var(--lv-ease-move);
  animation-composition: add;
}

@keyframes livery-move {
  from {
    scale: var(--livery-scale-x, 1) var(--livery-scale-y, 1);
    translate: var(--livery-move-x, 0) var(--livery-move-y, 0);
  }
}
```

The base has this rule. A style changes `motion.glide` and `ease.move`, or gives a part an animation of its own. `animation-composition: add` keeps the place and the size that the part has given itself.

`data-selecting` works in the same way for the mark of a selection. It stands on the entry that is chosen now, with the place and the size of the one before. The mark is drawn by the entry, with `::before` or `::after`, and starts from there. When several entries are chosen at once, nothing goes anywhere.

A part that opens to the height of what is in it, such as a `Collapsible`, has that height in `--livery-height`. This is the one place in which a height moves.

### Figures

A figure that becomes another one is drawn digit by digit while it moves. The text is the new one from the first moment, for a screen reader, for the clipboard and for a test. It gives the room, so nothing beside it is pushed around, and the digits are drawn over it:

```html
<span data-rolling="up">
  <span data-figure="">1,240</span>
  <span data-digits="" aria-hidden="true">
    <span data-sign="1"></span><span data-sign=","></span>
    <span data-digit="" style="--livery-index: 2; --livery-from: 1; --livery-to: 2">
      <span data-face="old" data-sign="1"></span><span data-face="new" data-sign="2"></span>
    </span>
    …
  </span>
</span>
```

- `data-rolling` is `up` or `down`.
- `--livery-index` counts the digits from the last one, so a delay lets the last one go first.
- `[data-sign]::before` draws the sign. A style moves the two faces and can hide, blur or turn them.
- A bar beside the figure, in `Meter`, `Progress` and `BarChart`, goes to its new length as something that has another size.

### Charts

- **Drawn for the first time**, a line, an area, a bar and a tick are parts that `follow`. Lines and areas are uncovered with `clip-path: inset(…) view-box`, which leaves dashes and gaps as they are. `--livery-turn` lets a strip fill from one end to the other.
- **The time goes on, or the scale is another one:** the course is drawn for the new scales, and starts where it stood in the old ones. It has `data-moving`, and so have the dots on it.
- **Other figures in the same scales:** the course has `data-changing`, and `transition: d` turns one shape into the other. A browser without it shows the new shape at once.
- **Another period altogether:** less than a fifth of the time is the same, or the scale is more than eight times as large. The old course leaves and the new one is drawn.
- **A new last value** in a `Sparkline` brings a new dot with `data-arriving`.
- **The cursor and what it points at** have their place in `--livery-x` and `--livery-y`, and go there with a transition. The card with the values goes with them, in the time of `motion.fast`.

### From page to page

`navigate` of `LiveryProvider` goes to the next page in a [view transition](https://developer.mozilla.org/docs/Web/API/View_Transition_API) with the type `livery-turn`, however long the router takes to load it. A style finds two classes:

| Class | What it is |
| --- | --- |
| `livery-page` | The `Page`, without the frame around it. |
| `livery-title` | The title in the `PageHeader`. When a person came by a link in the page, it is the words of that link before, and the title after. On the way back the title goes into its row again. |

```css
:root:active-view-transition-type(livery-turn)::view-transition-old(.livery-page) {
  animation: my-page-out var(--lv-motion-page) var(--lv-ease-exit) both;
}

:root:active-view-transition-type(livery-turn)::view-transition-new(.livery-page) {
  animation: my-page-in var(--lv-motion-page) var(--lv-ease-enter) both;
}
```

The blocks of the new page come in as well, each at its `--livery-stage`. Whatever is pressed meanwhile reaches the new page. A browser or a version of React without view transitions shows the new page at once, and its blocks come in.

A `Drawer`, the detail of a `ListDetail` and the panel of `Tabs` are parts that enter and exit.

What a project does for this: it gives `navigate` to `LiveryProvider`, and `navigate` shows the next page by setting state in React, at once or after loading. A router that only changes the address and hears of it later gives React nothing to wait for, and the next page is simply there.

### Pressing and pointing

- `data-pressing` begins with the press, by pointer or key, and ends when what it has started has ended. A rule for it is seen also when the finger is gone after 30 ms. `:active` is not needed.
- `--livery-pointer-x` and `--livery-pointer-y` say where in the part the pointer is, from 0 to 1. A light under the pointer is a gradient at `calc(var(--livery-pointer-x, 0.5) * 100%)`.
- `data-outcome` says for a moment how something ended that a person has waited for. A `Form` whose `onSubmit` gives a promise sets it on its button, and so do a `ConfirmDialog`, a `CopyButton` and a `SaveBar`. A `SaveBar` that goes because everything was saved leaves with it.

## Rules

| Rule | Checked by the suite |
| --- | --- |
| Whatever comes is at its place after 2 seconds, and what can be used can be used on its way. Whatever leaves is gone after 700 ms. | `movement`, for each component |
| What repeats says that something is under way. Everything else ends after 5 seconds, as WCAG 2.2.2 asks. | `movement` |
| With less movement things fade and nothing else moves. | `less`, for each component |
| Everything can be brought to its end at once. | `settles`, for each component |
| Every part has the moments that the specification gives it, under any style. | `moments`, for each component |
| Only `opacity`, `translate`, `scale`, `rotate`, `transform`, `clip-path`, `filter`, and what is only painted, such as colours and shadows, move. Anything that changes the size or the place of other things makes the browser lay out the page for every frame. The exceptions are a part with `--livery-height`, and `::before` and `::after`, which stand beside everything else. `transition: all` names nothing, and is refused. | `motion/cheap` |
| A registered property that everything in a part inherits moves only on what is drawn beside it. [Why](performance.md#what-a-style-may-do) | `motion/inherited` |
| No step of a task waits for a movement. The next focus, the next request and the next page do not begin at the end of one. | By reading |
| A style does not select on `data-motion`. | `style/selectors` |

## How much may move

`LiveryProvider` has `motion`:

<!-- generated: motion-settings -->

| `motion` | What moves |
| --- | --- |
| `full` | Everything that the style has. Whoever asks the system for less movement gets `reduced`. |
| `reduced` | What comes, goes or changes fades. Nothing else moves. |
| `none` | Everything is at its end at once. |

<!-- /generated -->

The value that holds stands on `<html>` as `data-motion`. The base holds every style to it, with rules that no later layer can undo. A style needs no `@media (prefers-reduced-motion)`.

For a picture or a test, `settle()` from `@openlinkos/livery` ends everything at once: what leaves is gone, what comes is there, what repeats stands still at its beginning.

```ts
import { settle } from "@openlinkos/livery";

await settle();
```

A test that is not about movement renders with `motion="none"`.

## Limits

Above these, everything is at its end at once.

<!-- generated: motion-limits -->

| Limit | At most |
| --- | --- |
| `index` | 12 |
| `stage` | 6 |
| `entering` | 200 |
| `leaving` | 40 |
| `measured` | 2000 |
| `moving` | 200 |
| `changing` | 40 |
| `arriving` | 10 |

<!-- /generated -->

- Only what is in the window or comes from it is moved. In a table that draws only the rows in view, the others are not there, so 5,000 rows cost as much as 40.
- Scrolling is no movement: a row that is scrolled into view does not come in.
- What a person opens in a table is no news, so it has no `data-arriving`. It does not grow either: it stands there at once and fades in, and the rows below it slide off it. When it is closed they slide over it, and it is there until it is covered. So a detail of any height costs one layout, and the transforms of the rows in view.
- All places are read at once and all attributes are written at once, so a change costs one more layout, and none when nothing went and no list was changed.

What it costs, measured by `packages/livery/test/speed.browser.test.tsx`: how long the browser is held up by the change, script, style and layout together. Each figure is the middle of seven runs on a laptop that did other things as well. In the frames that follow, none was late: they take the 16.7 ms that the screen gives them.

| Change | With `motion="none"` | With `motion="full"` |
| --- | --- | --- |
| A table with 5,000 rows is sorted | 31 ms | 43 ms |
| A table with 90 rows, all drawn, is sorted | 52 ms | 51 ms |
| 200 toasts at once | 18 ms | 19 ms |
| A line with 10,000 points, a sparkline and a strip get other data | 40 ms | 66 ms |

## Recipes

What a style writes for each moment. The base has something quiet for all of them, so a style writes only what it wants to be different. The rules go into the sheet of the component, in the layer `livery.style`.

### A character for everything

Values come first. Every rule of the base follows them.

```json
{
  "motion": {
    "normal": { "$value": { "value": 320, "unit": "ms" } },
    "glide": { "$value": { "value": 480, "unit": "ms" } },
    "stagger": { "$value": { "value": 40, "unit": "ms" } },
    "near": { "$value": { "value": 14, "unit": "px" } },
    "pressed": { "$value": 0.95 }
  },
  "ease": {
    "spring": {
      "$value": [0.3, 1.6, 0.5, 1],
      "$extensions": { "com.github.openlinkos.livery": { "spring": { "bounce": 0.45 } } }
    }
  }
}
```

A `spring` with a `bounce` from 0 to 0.9 is written as a `linear()` curve that swings around its end. The cubic Bézier curve beside it is for tools that know only those.

### `enter`, `follow`: rows that rise one after the other

```css
[data-livery="table.row"][data-starting-style] {
  opacity: 0;
  translate: 0 var(--lv-motion-far);
}

[data-livery="table.row"][data-entering] {
  transition: opacity var(--lv-motion-slow) var(--lv-ease-enter) var(--livery-delay), translate var(--lv-motion-slow) var(--lv-ease-spring) var(--livery-delay);
}
```

### `arrive`: a new row is lit

```css
[data-livery="table.row"][data-arriving] > [data-livery] {
  animation: my-table-new var(--lv-motion-notice) var(--lv-ease-exit);
}

@keyframes my-table-new {
  from {
    background-color: var(--lv-color-selection);
  }
}
```

### `exit`: a tag shrinks away

```css
[data-livery="tag"][data-ending-style] {
  opacity: 0;
  scale: 0.5;
}
```

### `reorder`, `resize`: a longer way in a softer curve

```css
[data-livery="toasts.toast"][data-moving] {
  animation-duration: var(--lv-motion-slow);
  animation-timing-function: var(--lv-ease-spring);
}
```

### `select`: a ground that slides

The ground is drawn by the entry that is current, behind its words, and takes the place of the bar that the base draws there. Its line says without colour which entry it is.

```css
[data-livery="nav-list.entry"][data-current] {
  isolation: isolate;
  background: none;
}

[data-livery="nav-list.entry"][data-current]::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  border: 1px solid var(--lv-color-accent-fill);
  border-radius: inherit;
  background: var(--lv-color-selection);
}

[data-livery="nav-list.entry"][data-selecting]::before {
  animation: my-nav-list-slide var(--lv-motion-glide) var(--lv-ease-spring);
}

@keyframes my-nav-list-slide {
  from {
    translate: var(--livery-move-x) var(--livery-move-y);
    scale: var(--livery-scale-x) var(--livery-scale-y);
  }
}
```

### `open`: a section that fades while it opens

```css
[data-livery="collapsible.content"] {
  transition: block-size var(--lv-motion-slow) var(--lv-ease-spring), opacity var(--lv-motion-slow) var(--lv-ease-enter);
}
```

### `change`: another status

```css
[data-livery="status-badge"][data-changing] {
  animation: my-status-badge-turn var(--lv-motion-slow) var(--lv-ease-spring);
}

@keyframes my-status-badge-turn {
  from {
    transform: perspective(20rem) rotateX(90deg);
  }
}
```

### `count`: digits one after the other, out of focus

```css
[data-face="new"] {
  animation: my-digit-in var(--lv-motion-count) var(--lv-ease-spring) calc(var(--livery-index) * var(--lv-motion-stagger)) backwards;
}

[data-face="old"] {
  animation: my-digit-out var(--lv-motion-count) var(--lv-ease-exit) calc(var(--livery-index) * var(--lv-motion-stagger)) both;
}

@keyframes my-digit-in {
  from {
    opacity: 0;
    filter: blur(4px);
    translate: 0 60%;
  }
}

@keyframes my-digit-out {
  to {
    opacity: 0;
    filter: blur(4px);
    translate: 0 -60%;
  }
}
```

### `hover`: a light under the pointer

```css
[data-livery="card"]:hover {
  background-image: radial-gradient(circle at calc(var(--livery-pointer-x, 0.5) * 100%) calc(var(--livery-pointer-y, 0.5) * 100%), var(--lv-color-selection), transparent 50%);
}
```

### `press`: a wave from the finger

```css
[data-livery="button"][data-pressing] {
  animation: my-button-wave var(--lv-motion-slow) var(--lv-ease-exit);
}

@keyframes my-button-wave {
  from {
    background-image: radial-gradient(circle at calc(var(--livery-pointer-x) * 100%) calc(var(--livery-pointer-y) * 100%), var(--lv-color-selection) 0%, transparent 0%);
  }
}
```

### `focus`: a ring that closes

```css
[data-livery="button"]:focus-visible {
  animation: my-button-focus var(--lv-motion-normal) var(--lv-ease-spring);
}

@keyframes my-button-focus {
  from {
    outline-offset: 8px;
    outline-color: transparent;
  }
}
```

### `load`: a light that runs over the bars

```css
[data-livery="skeleton.bar"] {
  overflow: clip;
  animation: none;
}
[data-livery="skeleton.bar"]::after {
  display: block;
  block-size: 100%;
  background: linear-gradient(90deg, transparent, var(--lv-color-hover), transparent);
  content: "";
  animation: my-skeleton-run var(--lv-motion-pulse) linear infinite;
}

@keyframes my-skeleton-run {
  from {
    translate: -100%;
  }
  to {
    translate: 100%;
  }
}
```

What repeats for ever is best a `translate` or an `opacity`, which [the browser does beside the page](performance.md#what-a-style-may-do).

### `live`, `attention`: a few beats, and then rest

```css
[data-livery="live-indicator"][data-live] [data-livery="live-indicator.mark"] {
  animation: my-live-indicator-beat var(--lv-motion-pulse) var(--lv-ease-move) 2;
}

@keyframes my-live-indicator-beat {
  50% {
    opacity: 0.4;
    scale: 1.2;
  }
}
```

### `success`, `failure`: the answer on the button

```css
[data-livery="button"][data-outcome="success"] {
  animation: my-button-done var(--lv-motion-notice) var(--lv-ease-spring);
}

@keyframes my-button-done {
  20% {
    scale: 1.04;
    box-shadow: 0 0 0 4px var(--lv-color-status-success-soft);
  }
}
```

### From page to page: the next one comes from the side

```css
@keyframes my-page-in {
  from {
    opacity: 0;
    translate: var(--lv-motion-far) 0;
  }
}
```

With the two rules under [From page to page](#from-page-to-page).

## Which component has which moment

What stands in no column has been left out on purpose; the last column says why where one could wonder.

### Foundation

<!-- generated: movements foundation -->

| Component | Comes and goes | Has another place or value | Answers a person | Says how it is | Beside that |
| --- | --- | --- | --- | --- | --- |
| [Button](../components/button.md) | enter: `icon`, `indicator`; exit: `icon`, `indicator` |  | hover: `root`; press: `root`; focus: `root`; success: `root`; failure: `root` | load: `indicator` | It learns the outcome from the form, the question or the copy that it belongs to. A button that stands alone does not know it: the project says it with a toast. |
| [Field](../components/field.md) | enter: `error`, `answer`; exit: `error`, `answer` |  |  |  |  |
| [Icon](../components/icon.md) |  |  |  |  | An icon that becomes another one enters and exits in the part that holds it. |
| [IconButton](../components/icon-button.md) | enter: `icon`, `indicator`, `count`; exit: `icon`, `indicator`, `count` | count: `count` | hover: `root`; press: `root`; focus: `root`; success: `root`; failure: `root` | load: `indicator` |  |
| [Link](../components/link.md) |  |  | hover: `root`; press: `root`; focus: `root` |  |  |
| [TextInput](../components/text-input.md) |  |  | hover: `root`; focus: `control` |  |  |

<!-- /generated -->

### Frame and layout

<!-- generated: movements frame -->

| Component | Comes and goes | Has another place or value | Answers a person | Says how it is | Beside that |
| --- | --- | --- | --- | --- | --- |
| [Stack](../components/stack.md) |  | reorder: what is in it |  |  | What a project puts into it moves when a neighbour comes or goes. |
| [Inline](../components/inline.md) |  | reorder: what is in it |  |  | As in `Stack`. |
| [Grid](../components/grid.md) |  | reorder: what is in it |  |  | As in `Stack`. |
| [Split](../components/split.md) |  |  |  |  | Its two sides are there all the time. What stands in them moves. |
| [ListDetail](../components/list-detail.md) | enter: `detail`, `nothing`; exit: `detail`, `nothing` |  |  |  |  |
| [Page](../components/page.md) | follow: `header` | reorder: what is in it |  |  | From page to page it has a movement of its own: see “From page to page”. |
| [AppShell](../components/app-shell.md) | enter: `sidebar`, `scrim`, `drawer`; exit: `sidebar`, `scrim`, `drawer` |  |  |  | Its frame stands still while the page changes, and the areas while the sidebar comes or goes. |
| [NavList](../components/nav-list.md) | follow: `entry`; open: `list` | select: `entry`; count: `count` | hover: `entry`, `toggle`; press: `entry`, `toggle`; focus: `entry`, `toggle` |  | The mark of a group turns with `data-open`. In a row, which entries have room changes with the window, and nothing moves for it. |
| [Breadcrumb](../components/breadcrumb.md) | enter: `entry`, `separator`; exit: `entry`, `separator` |  |  |  |  |
| [PageHeader](../components/page-header.md) | enter: `badge`, `description`; follow: `actions`, `tabs`; exit: `badge`, `description` |  |  |  | The title is the part that the next page takes over. |
| [Tabs](../components/tabs.md) | enter: `panel`; exit: `panel` | select: `entry`; count: `count` | hover: `entry`; press: `entry`; focus: `entry` |  |  |
| [Section](../components/section.md) | enter: `root`; follow: `root`; exit: `root` | reorder: what is in it |  |  |  |
| [Card](../components/card.md) | enter: `root`; follow: `root`; exit: `root` |  | hover: `root`; press: `root`; focus: `link` |  |  |

<!-- /generated -->

### Fields

<!-- generated: movements fields -->

| Component | Comes and goes | Has another place or value | Answers a person | Says how it is | Beside that |
| --- | --- | --- | --- | --- | --- |
| [Form](../components/form.md) | enter: `problem`, `list`; exit: `problem`, `list` | reorder: what is in it | success: `root`; failure: `root` |  |  |
| [Textarea](../components/textarea.md) |  |  | hover: `root`; focus: `control` |  |  |
| [NumberInput](../components/number-input.md) |  |  | hover: `root`; focus: `control` |  |  |
| [DurationInput](../components/duration-input.md) |  |  | hover: `frame`; focus: `control` |  |  |
| [SearchInput](../components/search-input.md) | enter: `clear`, `shortcut`; exit: `clear`, `shortcut` |  | hover: `root`; focus: `control` |  |  |
| [SecretInput](../components/secret-input.md) | enter: `strength`; exit: `strength` | change: `strength` | focus: `control` |  |  |
| [OneTimeCodeInput](../components/one-time-code-input.md) |  |  | hover: `digit`; focus: `digit` |  |  |
| [FileInput](../components/file-input.md) | enter: `file`, `refused`, `error`; exit: `file`, `refused`, `error` | reorder: `file` | hover: `zone`; press: `zone`; focus: `zone` |  | A file that is held over it is a state, `data-dropping`. |
| [Select](../components/select.md) | enter: `popup`, `check`, `symbol`; follow: `option`; exit: `popup`, `check`, `symbol` | change: `value` | hover: `root`; press: `root`; focus: `root` | load: `loading`, `indicator` |  |
| [Combobox](../components/combobox.md) | enter: `popup`, `check`, `picked`, `clear`; follow: `option`; exit: `popup`, `check`, `picked`, `clear` | reorder: `picked` | hover: `root`; focus: `control` | load: `loading`, `indicator` | Entries that come and go while a person types do not move, or every key would set the list in motion. |
| [Checkbox](../components/checkbox.md) | enter: `mark`; exit: `mark` |  | hover: `box`; press: `option`; focus: `box` |  |  |
| [RadioGroup](../components/radio-group.md) |  | select: `option` | hover: `option`; press: `option`; focus: `ring` |  |  |
| [Switch](../components/switch.md) | enter: `indicator`; exit: `indicator` | reorder: `thumb` | hover: `track`; press: `root`; focus: `track` | load: `indicator` |  |
| [SegmentedControl](../components/segmented-control.md) |  | select: `option`; count: `count` | hover: `option`; press: `option`; focus: `option` |  |  |

<!-- /generated -->

### Showing and finding things

<!-- generated: movements data -->

| Component | Comes and goes | Has another place or value | Answers a person | Says how it is | Beside that |
| --- | --- | --- | --- | --- | --- |
| [StatusBadge](../components/status-badge.md) |  | change: `root` |  | attention: `root` |  |
| [Tag](../components/tag.md) | enter: `root`; follow: `root`; exit: `root` |  |  |  |  |
| [Identity](../components/identity.md) | enter: `picture` |  |  |  |  |
| [IdentityGroup](../components/identity-group.md) | enter: `entry`, `rest`; follow: `entry`; exit: `entry`, `rest` | reorder: `entry` |  |  |  |
| [FactList](../components/fact-list.md) | enter: `fact`; follow: `fact`; exit: `fact` | reorder: `fact`; change: `value` |  |  |  |
| [Code](../components/code.md) |  |  |  |  | Only words. |
| [QrCode](../components/qr-code.md) |  |  |  |  | A picture that a camera reads. |
| [Shortcut](../components/shortcut.md) |  |  |  |  | Only words. |
| [CopyButton](../components/copy-button.md) | enter: `problem`; exit: `problem` |  | success: `root`; failure: `root` |  | The icon in the button becomes the check, as in every button. |
| [Timeline](../components/timeline.md) | enter: `entry`, `problem`; follow: `entry`; arrive: `entry`; exit: `entry`, `problem` | reorder: `entry` |  | load: `root` |  |
| [Tree](../components/tree.md) | enter: `entry`, `empty`, `loading`; follow: `entry`; exit: `entry`, `empty`, `loading` | reorder: `entry`; select: `entry`; count: `count` | hover: `entry`; press: `entry`; focus: `entry` |  | The toggle turns with `data-open`. The mark in a box comes and goes as in a `Checkbox`. |
| [Collapsible](../components/collapsible.md) | open: `content` |  | hover: `trigger`; press: `trigger`; focus: `trigger` |  | The mark turns with `data-open`. |
| [CommandPalette](../components/command-palette.md) | enter: `root`, `scrim`; follow: `entry`; exit: `root`, `scrim` |  | press: `entry` | load: `indicator` | Entries do not move while a person types. |
| [ObjectSwitcher](../components/object-switcher.md) | enter: `popup`; follow: `option`; exit: `popup` | change: `value` | hover: `root`; press: `root`, `option`; focus: `root` | load: `loading` |  |

<!-- /generated -->

### Tables and machine output

<!-- generated: movements tables -->

| Component | Comes and goes | Has another place or value | Answers a person | Says how it is | Beside that |
| --- | --- | --- | --- | --- | --- |
| [Table](../components/table.md) | enter: `row`, `group`, `detail`, `problem`, `notice`, `loading`; follow: `row`, `group`, `detail`; arrive: `row`; exit: `row`, `group`, `detail`, `problem`, `notice`, `loading` | reorder: `row`, `group`, `detail`; select: `row`; change: `cell`; count: `count` | hover: `row`, `sorter`, `toggle`; press: `row`, `sorter`, `toggle`; focus: `cell`, `name`, `head` | load: `root`; stale: `root` | In a long table only the rows in view move. Scrolling is no movement. What opens under a row does not grow: it stands there at once, and the rows below, which are drawn over it, slide off it. The toggle turns with `data-open`. |
| [FilterBar](../components/filter-bar.md) | enter: `filter`, `count`; exit: `filter`, `count` | reorder: `filter`; change: `value`; count: `amount` | hover: `filter`; press: `filter`; focus: `filter` |  | The list that a filter opens has the moments of `Popover`. |
| [BulkBar](../components/bulk-bar.md) | enter: `tools`; exit: `tools` | count: `count` |  |  |  |
| [Pagination](../components/pagination.md) | enter: `page`, `gap`; exit: `page`, `gap` | select: `page` |  |  |  |
| [CodeBlock](../components/code-block.md) |  |  |  |  | The text stands still. Its button moves as `CopyButton`. |
| [LogViewer](../components/log-viewer.md) | enter: `problem`, `jump`, `found`; arrive: `line`; exit: `problem`, `jump`, `found` |  |  | live: `root` | Lines that come faster than ten at a time do not move, and neither does what is scrolled into view. |
| [Diff](../components/diff.md) | enter: `scroll`, `problem`; exit: `scroll`, `problem` |  |  |  | Lines stand still, so that they can be compared. |
| [Terminal](../components/terminal.md) | enter: `problem`, `notice`, `hint`, `find`, `found`; exit: `problem`, `notice`, `hint`, `find`, `found` | select: `match`, `moment` |  | load: `root` | What a program writes is drawn by the terminal, and nothing is added to it. Words that are found are marked at once. Only the mark of the one that a person is at goes from one to the next. |

<!-- /generated -->

### Figures, charts and time

<!-- generated: movements charts -->

| Component | Comes and goes | Has another place or value | Answers a person | Says how it is | Beside that |
| --- | --- | --- | --- | --- | --- |
| [Stat](../components/stat.md) | enter: `change`, `trend`, `reference`; follow: `root`; exit: `change`, `trend`, `reference` | change: `root`; count: `figure` |  | load: `root`; stale: `root`; attention: `root` |  |
| [Amount](../components/amount.md) |  | count: `root` |  |  |  |
| [Sparkline](../components/sparkline.md) | enter: `line`, `area`, `dot`; follow: `line`, `area`, `dot`; arrive: `dot`; exit: `dot` | reorder: `dot`; resize: `line`, `area`; change: `line`, `area` |  |  |  |
| [LineChart](../components/line-chart.md) | enter: `line`, `area`, `dot`, `stretch`, `limit`, `event`, `cursor`; follow: `line`, `area`, `stretch`, `limit`, `event`; exit: `series`, `dot`, `stretch`, `limit`, `event`, `cursor` | reorder: `dot`; resize: `line`, `area`; change: `line`, `area` |  | load: `root`; stale: `root` | Points that were there go to their new places together, with the scales. The cursor and the tooltip go from point to point. |
| [BarChart](../components/bar-chart.md) | enter: `bar`, `entry`, `cursor`; follow: `bar`; exit: `entry`, `cursor` | reorder: `entry`; resize: `bar`; count: `amount` | hover: `link`; press: `link`; focus: `link` | load: `root`; stale: `root` |  |
| [StatusStrip](../components/status-strip.md) | enter: `tick`, `gap`, `cursor`; follow: `tick`, `gap`; arrive: `tick`; exit: `tick`, `gap`, `cursor` | reorder: `gap`; resize: `tick`; change: `tick` |  | load: `root`; stale: `root` |  |
| [Meter](../components/meter.md) | enter: `fill`; follow: `fill` | resize: `fill`; change: `root`; count: `value` |  | load: `root`; stale: `root`; attention: `root` |  |
| [Progress](../components/progress.md) | enter: `fill`; follow: `fill` | resize: `fill`; change: `root`; count: `value` |  | load: `fill` |  |
| [Time](../components/time.md) |  |  |  |  | A clock that runs would draw the eye to it all the time. |
| [DateTimeInput](../components/date-time-input.md) | enter: `popup`; follow: `month`; exit: `popup` | select: `day` | hover: `day`; press: `day`; focus: `segment`, `day` |  |  |
| [TimeRangeInput](../components/time-range-input.md) | enter: `popup`, `error`; follow: `option`; exit: `popup`, `error` | change: `value` | hover: `root`, `option`, `day`; press: `root`, `option`, `day`; focus: `root`, `option`, `segment`, `day` |  |  |

<!-- /generated -->

### Overlays and feedback

<!-- generated: movements overlays -->

| Component | Comes and goes | Has another place or value | Answers a person | Says how it is | Beside that |
| --- | --- | --- | --- | --- | --- |
| [Dialog](../components/dialog.md) | enter: `root`, `scrim`; exit: `root`, `scrim` |  |  |  |  |
| [ConfirmDialog](../components/confirm-dialog.md) | enter: `root`, `scrim`, `error`; follow: `entry`; exit: `root`, `scrim`, `error` |  | failure: `root` |  | When it has worked, it goes. |
| [Drawer](../components/drawer.md) | enter: `root`; exit: `root` |  |  |  |  |
| [Popover](../components/popover.md) | enter: `root`; exit: `root` |  |  |  |  |
| [Tooltip](../components/tooltip.md) | enter: `root`; exit: `root` |  |  |  |  |
| [Menu](../components/menu.md) | enter: `root`; follow: `entry`, `heading`; exit: `root` |  | press: `entry` |  |  |
| [Toasts](../components/toasts.md) | enter: `toast`; exit: `toast` | reorder: `toast` | success: `toast`; failure: `toast` | attention: `toast` | The outcome is its `data-status`. |
| [Callout](../components/callout.md) | enter: `root`; follow: `root`; exit: `root` |  |  | attention: `root` |  |
| [SaveBar](../components/save-bar.md) | enter: `root`, `error`, `entry`; exit: `root`, `error`, `entry` | reorder: `entry`; change: `after` | success: `root`; failure: `root` | load: `root` |  |
| [EmptyState](../components/empty-state.md) | enter: `root`; follow: `root`; exit: `root` |  |  | load: `root` |  |
| [Skeleton](../components/skeleton.md) | enter: `root`; exit: `root` |  |  | load: `bar` |  |
| [LiveIndicator](../components/live-indicator.md) |  | change: `condition` |  | load: `mark`; live: `mark`; stale: `mark` |  |

<!-- /generated -->
