# Conformance

An implementation with a style conforms to the specification when every check of the suite passes. The suite is `@openlinkos/livery-conformance`. It runs in a real browser, with Vitest in browser mode, on the components and on the style sheets that are in the document. [The style package](style-package.md#conformance) shows the file that runs it.

`runConformance(target, { only: "Button" })` runs the checks of one component, and `only: "style"` those of the style. Test files run at the same time, so a file for each takes less time than one for all. For the base, `pnpm generate` writes these files.

A failure says which check, with which props, in light or dark, and lists everything it found.

## Checks of a component

These follow from the definition. Nobody writes them for a component, and no component is excused from one. The suite tries every word of every choice, every condition under which a part or a state appears, every handler that can bring a button with it, such as `onRemove`, and what the component's suite says how to reach.

| Check | Requires |
| --- | --- |
| `parts` | Every part is there exactly when the interface says so, in its place, with its family. One that comes with a condition is also absent once. |
| `choices` | Every choice shows its value, and its default when it is left out. |
| `states` | Every state shows while it holds, and not otherwise. Not every element has it all the time, and assistive technology does not hear the opposite. |
| `closed` | `className`, `style`, `id`, `data-*`, `aria-*` and `onClick` do nothing. |
| `ref` | `ref` gives the element that the interface names. |
| `no-injected-styles` | No style sheet is added. |
| `accessibility` | axe finds nothing for WCAG 2.2 AA, in light and dark. Two words that stand apart have a space between them in the text, or they are read out as one. |
| `contrast` | Text has 4.5:1, or 3:1 when large, and icons 3:1, in light and dark, also under the pointer. Computed from what is painted, through every translucent layer. |
| `focus` | The focus can be seen, on every part that takes it, in light, dark and forced colours: a change of 3:1, about as large as a line of one pixel around the part, and close to it. The ring of a link that covers a whole card can stand around the card. |
| `visible` | A person sees every part that is there, in a wide and in a narrow window, and at least the first two letters of its text. In forced colours, what says something without words is drawn as well. At least half of every button and field in it is there, or the keyboard does not reach it. |
| `text-size` | No text is drawn smaller than 11 pixels, in both densities. |
| `look` | Every state, and any two words of a choice, look different, as far as [the conventions](conventions.md#states) ask, in light, dark and forced colours. In forced colours, only words that have to do without colour. |
| `edge` | The edge of a field, a box or a track has 3:1 to what is around it. What lies above the page, such as a dialog, a menu or a tooltip, can be told from what is under it on every side. |
| `highlight` | In a list to pick from, the entry that Enter would take can be told from the others, also when it is picked already, with a contrast of 3:1. Only for components that have such a list. |
| `target` | What a pointer has to hit is 24 by 24 pixels, in both densities. |
| `mirror` | From right to left every part stands at the same distance from the other side, and two words with room between them in a line keep it. Code and time run from left to right in every language, so components about them are left out. |
| `width` | It is as wide as the room, or as what is in it when the definition says `ownWidth`: in a `Stack`, a `Page`, a `Card` and a plain block alike. |
| `reflow` | Nothing sticks out of a window of 320 pixels, with long words, a long name without spaces, and Chinese. |
| `moments` | Every part that [comes or goes](motion.md#which-component-has-which-moment) is marked, has its turn, stays until it has left, and is then gone. Holds for any style: the check brings a movement of its own. |
| `movement` | What comes is at its place within 2 seconds and can be used on its way. What goes is gone after 700 ms. Nothing repeats, or takes more than 5 seconds, unless something is under way. |
| `less` | With less movement, nothing but opacity moves. |
| `settles` | After `settle`, nothing moves and nothing is marked. |

Two things that no person meets are left out: the elements with which Base UI passes the focus on around something open, and what is one pixel large, for a form or for a screen reader.

`focus`, `look`, `edge` and `highlight` compare pictures of the page, so they see what a person sees and not what a rule says. What belongs to one state is found by taking the state away from the finished component.

A component adds its own checks, for its keyboard, its events and what assistive technology hears. Their names stand beside the general ones: `Button/submit`. Those about a movement of one component look for the mark and the values that a style needs: `Table/reorder`, `Tabs/slides`, `Stat/count`, `Meter/resize`, `LineChart/glide`, `Button/pressing`, `Form/outcome`.

## Checks of a style

| Check | Requires |
| --- | --- |
| `tokens/roles` | The style itself gives every token role a value. That the base has one does not count. |
| `tokens/contrast` | Every pair of colours in [the token roles](tokens.md) has its contrast, in light and dark. |
| `tokens/palettes` | Every palette for terminals is there, on a light or a dark ground as its name says, with the contrast of the roles, and 7:1 in `contrast`. A soft one has less than the other. The mode of the page changes none of them. |
| `tokens/fonts` | Every font for terminals is there, and that of `narrow` is at least a tenth narrower than the usual one. |
| `tokens/limits` | Sizes, line heights and durations are within the limits of their role, in both densities. |
| `tokens/density` | Only the roles that follow the density change with it. |
| `tokens/series` | Neighbouring series of a chart can be told apart, also without red or green cones. |
| `style/layers` | Every rule for Livery is in one of its layers. |
| `style/selectors` | Rules select only on parts, choices, states and families that exist, with values that exist, or on what the style added itself. None counts rows of which only those in view are there. |
| `style/reach` | No selector makes the browser look at the whole page again when one row comes: `:has()` on a part that can hold much is about that part alone, only one part with its name follows after `+` and `~`, and `::selection` leaves the root out. [Why, and what to write instead](performance.md#what-a-style-may-do). |
| `style/blur` | What is behind a part is blurred only where there is one of it, by 32 pixels at most. |
| `style/values` | Colours come from tokens or are made from them, the tokens exist, nothing is loaded from elsewhere, the window matters only at the breakpoints, sides and movements turn around. |
| `motion/cheap` | Nothing moves that makes the browser lay out the page for every frame: no `transition: all`, no width, no margin. Two things may have another height: what [opens to its height](motion.md#moments), and what is drawn beside everything with `::before` or `::after`. |
| `motion/inherited` | A registered property that everything in a part inherits moves only on what is drawn beside it, or on a part that holds little. One that has a single value for a while, or jumps, may stand anywhere. |
| `manifest/valid` | The manifest follows the schema, with a different drawing for every icon. |
| `manifest/agrees` | The manifest says the same as the style sheets about fonts, and the build has added the values. |

The neutral base goes through the same checks, except the two for a manifest.

## Whole pages

What each component does right can still be wrong together. [The page set](../../pages/README.md) has the screens to try it on: `checkScreens` of `@openlinkos/livery-pages/checks` shows each of them and looks at it.

| Check | Requires | The base runs it with |
| --- | --- | --- |
| `layout` | `layoutProblems` finds nothing | 1440, 1024 and 390 pixels, each in English and Chinese; compact and from right to left, at 1440 and 390 |
| `accessibility` | axe finds nothing for WCAG 2.2 AA and in its advice on headings and landmarks | light and dark |

Each also fails when React reports an error, or when there is not exactly one heading of level 1.

`layoutProblems`, from `@openlinkos/livery-spec/layout`, looks for what nobody means to happen, whatever a style looks like:

<!-- generated: layout-problems -->

| Problem | What it is |
| --- | --- |
| `sideways` | The page is wider than the window, so that it moves sideways. |
| `cut` | Words or a control are cut off, and nothing shows the rest of them. |
| `squeezed` | Words have so little room that hardly a letter of them is left in a line. |
| `overlap` | Two things that belong to the same layer are on top of each other. |
| `empty-end` | The page goes on for a long way after the last thing on it. |

<!-- /generated -->

- It uses nothing from outside itself, so `page.evaluate(layoutProblems)` of Playwright runs it on any page. `writeLayoutProblems` writes what it found, one line for each.
- It knows which components show the rest of a text that they cut, at the pointer and with the focus. Everything else that is cut is a problem.
- It cannot see whether a page is good. Look at the pictures.

## The code of a page

`livery check <file or folder>` reads code and runs nothing. It finds what ties a page to one style, and exits with 1 when there is something:

<!-- generated: check-rules -->

| Rule | What it says |
| --- | --- |
| `no-class-name` | `className` ties a page to one look. Say what is meant with a prop, or use another component. |
| `no-style` | `style` ties a page to one look. The layout components have words for distances. |
| `use-component` | There is a component for this element, which every style knows. |
| `no-raw-html` | Code from elsewhere looks like nothing here, and can run. Use `Code` or `CodeBlock`. |
| `no-css` | A page has no style sheet of its own. |
| `no-dead-control` | Pressing it does nothing. Give it `onPress` or `href`, or leave it out. |
| `no-lost-answer` | What a person enters goes nowhere. Give it a `name` in a `Form`, or `onValueChange`. |
| `no-such-icon` | A style draws only the icons of the specification. |
| `syntax` | The file cannot be read. |

<!-- /generated -->

`livery check --fix` writes what can be replaced without a doubt. For a product that is being moved, `--write-baseline` keeps what there is, and `--baseline` fails only on what has come since.

A project runs it on its pages. A component of the project's own may have a `className`, see [layout](layout.md#a-projects-own-components), so `livery.json` names the folders that hold these under `own`. There, a button that does nothing is still found. The page set goes through it in its tests.

## The suite of a component

`packages/conformance/src/components/<component>.ts` exports `defineSuite(definition, { … })` with

- `base`: the least props with which it can be used. For something that opens: with `defaultOpen`. A function, if it needs other components.
- `around`: what has to stand around it, if anything.
- `samples`: values for props where the plain example of the suite, such as "Example" or 1, does not do.
- `reach`: for every part and state whose `when` is a sentence, how to get there: other props, something around it, something a person does. A state that several parts can have is named with its part: `entry.busy`.
- `without`: for every such part and state that every other scenario has, how to be without it.
- `apart`: by the name of a choice, what there has to be so that its words look different, such as several things with a distance between them.
- `checks`: its own checks. The key is the name, `requires` completes "has to", `run` throws when it is not so.

A check gets the components and the functions of the implementation in `target`, such as `target.functions.toast`, and hands them to `around`. What is only leaving is not there for `findParts`: for a person who reads or presses it is gone already.

A check sees a component only as a project and a person do: it passes props and looks at roles, names, parts and states. It does not import the implementation. So it holds for any implementation, and says so in `requires`.

## A check has to be able to fail

For every check there is at least one broken example that it refuses, for the right reason:

- the general checks in `packages/conformance/test/contract.browser.test.tsx`,
- the checks of a style in `packages/conformance/test/style.browser.test.ts`,
- the own checks of a component in `packages/livery/test/components/<component>.browser.test.tsx`. Its broken examples are the real component with one thing done wrong.

A test compares the lists, so a check without a broken example does not pass. The layout checks have theirs in `packages/spec/test/layout.browser.test.ts`, the rules of `livery check` in `packages/cli/test/check.test.ts`.

## What it cannot see

Whether words are clear, whether a style is good, whether a screen reader says it well. Whether a difference that can be seen also says the right thing: a tick that means off passes. [The checklist](../contributing/component-checklist.md) asks for these.

It runs in Chromium. Safari, Firefox, a finger on glass and a real contrast theme of Windows have to be tried by hand.
