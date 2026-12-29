# Docket: rules for agents

Read this before you change anything that is seen. The reasons are in [RATIONALE.md](RATIONALE.md), and `style.json` says where each component is. A matter is whatever waits for somebody: an order, a case, a machine.

## Signature

Things are grouped under a slab that carries their state as one large word and a count. Opening one stretches the slab across the page, and it becomes the head of that thing.

## Set up

```tsx
import "./docket/style.css";
import { CSPProvider } from "@base-ui/react/csp-provider";
import { Toasts } from "./docket/components/toast";
import { restoreMode } from "./docket/lib/mode";
import { connect } from "./docket/lib/route";

restoreMode();
connect({ href, go, current, order: [["/"], ["/claims", "/letters"], ["/people"]] });
```

`href` makes the address of a link, and `current` returns the present one with its query. `go` changes the address in the router of your project. It draws the page anew before it returns, or it returns a promise, as `router.navigate` of React Router and of TanStack Router does. `order` holds the pages as they stand in the frame, one list for each function, and decides from which side a page comes. When the browser goes back or forward, call `travel(from, to, change)` from the same file. A router that moves between pages by itself gets `movesItself: true`, and Docket then moves only the focus.

Wrap the application in `<CSPProvider disableStyleElements>` and `<Toasts label="Messages" closeLabel="Close">`. Use `Link` and `navigate` of Docket for every step inside the application. An address with its protocol, such as `https://…`, and a link with a `target` are left to the browser.

Every word on the screen, and every word that a screen reader says, comes from your project. Docket has none of its own. Set `lang` on `<html>` and keep it up to date when a person changes the language: the order of names, the form of numbers and the marks between words follow it. A `DateField` gets its `locale` from `react-day-picker/locale`.

A project without a router needs no more than this:

```tsx
import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

const listeners = new Set<() => void>();
const current = () => location.pathname + location.search;
const draw = () => flushSync(() => listeners.forEach((one) => one()));
const go = (to: string) => {
  // Another page or matter begins at its top. A filter leaves the window where it is.
  if (to.split("?")[0] !== location.pathname) scrollTo(0, 0);
  history.pushState(null, "", to);
  draw();
};
/** For a search or a filter in the address: the way back does not go through every letter. */
export const replace = (to: string) => {
  history.replaceState(null, "", to);
  draw();
};
let last = current();
listeners.add(() => {
  last = current();
});
addEventListener("popstate", () => travel(last, current(), draw));
connect({ href: (to) => to, go, current, order });
/** The address, for a component that is drawn anew when it changes. */
export const useAddress = () =>
  useSyncExternalStore((one) => {
    listeners.add(one);
    return () => listeners.delete(one);
  }, current);
```

`Frame` has places for the search over everything (`search`) and for the person who is signed in (`account`). Leave out what the application does not have. A function that something else leads to, such as the pages of the account, gets `unlisted`. It is then not in the column, and the names of its pages are in the head as anywhere. The bar at the foot is part of the frame and stays when a page has nothing to put into it.

Two things are left to the project. It opens the `CommandPalette` on `⌘K` or `Ctrl K`, because only the project knows what is in it. When a server does the searching, `onType` says what to ask it for. And it keeps the last address of each list, so that `back` of a matter leads to the list as it was, with its search and its order.

Load the font before the first page is drawn. Without this the words are seen in a font of the system first, which has the same width, and change once. With Vite this line in `index.html` is enough:

```html
<link rel="preload" href="/src/docket/fonts/archivo-latin.woff2" as="font" type="font/woff2" crossorigin>
```

Icons come from `@phosphor-icons/react`. Give the component itself (`icon={FlaskIcon}`), and Docket draws it solid.

Docket works under the content security policy `style-src 'self'`.

## Rules

### Pages

1. Every page MUST be composed from a recipe in `recipes/`, or from `Planes` in a `SinglePage` when none fits. *A page with its own layout leaves ground between its planes.*
2. Everything that acts on the whole page MUST be in the bar at the foot, through `answers`, `find`, `filters` and `turn` of the recipe. The main action MUST be the last of the `answers`, and there MUST NOT be more than one. On a phone the bar of a matter has room for the way to the next, the menu, one more button and a main action of about twenty letters. Put every other answer into the menu. Four and more beside each other take a second row there, over the main action, and the page loses the height of that row. *The hand finds it at the same point of the window on every page.*

   ```tsx
   // wrong
   <ListPage title="Claims"><Button kind="main">Add claim</Button>…
   // right
   <ListPage title="Claims" answers={<Button kind="main" to="/claims/new">Add claim</Button>}>
   ```
3. Planes that touch MUST have different tones: give neighbours `ground="case"`, `"evidence"` and `"evidence-2"` in turn, and let the spans of a row add up to 12. There MUST NOT be a margin, a gap, a line or a shadow between them.
4. The first page MUST be a `DeskPage` when matters of several kinds wait. The most pressing one is open on it, and its answers are those of the matter.
5. A thing MUST open beside its list: give `ListPage` the `open` matter and the `queue`. A `Dialog` MUST NOT be used to look at a thing. *The list has to stay in sight, because the next matter is in it.*
6. The page of a matter MUST begin with its slab: the state as a word, since when, the name, one sentence that says what is the matter, and up to five facts. The parts under it go from what the decision rests on to what is only worth knowing.
7. A `MatterPage` MUST have a `Turn` whose `order` comes from `inOrder` with the same rows and groups as the list. *The next matter is then the one below in the list. When an answer moves the open matter to another group, the next one is still the one that was below it.*
8. A form MUST be a `FormPage`. The field that names the thing is a `TextField` with `matter`, and the others stand in `Band`s. A thing without a name, such as a report, has no `name` in its form. A form has no `Turn`. A `Field` holds one control. Where two answer one question, such as the first and the last hour, each of them MUST have a name of its own, which is read aloud in place of that of the field: `aria-label` of a `TextField` or a `PasswordField`, `label` of a `Select`, a `RadioGroup` or a `SegmentedControl`. Several ticks stand in a `Band` and not in a `Field`. A `Field` that has to be filled in MUST have `required`, which is the sentence that it says when the form is sent without it: `required="Enter a name."`. Its control is then marked for a screen reader. A `DateField` and a `FileField` are buttons and cannot be marked. `FormPage`, `Dialog`, `SettingsPage` and `SignInPage` do not go off as long as the field is empty. `required` on the control alone holds nothing, because the browser does not check these forms. When an interface changes to Docket, every field that had to be filled in keeps it in this way. `error` is for what is filled in wrongly.
9. A page MUST NOT have a subtitle or a sentence that explains it.
10. A function MUST NOT have more than four pages. Their names stand beside each other in the head, so each of them is one or two short words.

### Lists

11. A list of things with states MUST be grouped by state, in the order in which they need somebody. Rule 38 is about things without states. Give every state that the things can have, also one that nothing has now: `List` shows it as a strip with the count zero. Eight states fit. With more, those that get the same answer go into one group, such as "Closed" for all that need nobody, and the sentence under the name says which it is. Things that do not open have neither `to` nor `onOpen`, and are only read. A thing that is changed in a dialog and has no address gets `onOpen`, on the `List` and on its `RowName`. Its name is then a button, which the keyboard reaches.
12. There MUST NOT be a column for the state. The slab says it. An order by a column MUST stay inside the groups, as `List` does it. What the things of a group come to, such as their weight, is its `sum`. *Across the groups each row would need a slab of its own, and the counts and sums would be gone.*

    ```tsx
    // wrong
    { key: "state", label: "State", cell: (one) => <State tone="danger">Late</State> }
    // right
    <List groups={[{ key: "late", label: "Late", tone: "danger" }, …]} groupOf={(one) => one.state} …>
    ```
13. The label of a group MUST be one or two short words. It stands on a slab of 176 pixels in condensed type, and about 18 letters fit.
14. A row MUST have at most one shape (`Silhouette` or `Meter`) and one large number (`Large`), which stands in the last column. *A second large number takes the size away from the first.*
15. Each column of a `List` after the second MUST say from which width it is shown (`from`). A phone shows every column, whatever its `from` is. One without `phone` has a line of its own under the name there, which begins with its label. `phone: "end"` puts it at the end of the first line, and at most one column has it. `phone: "under"` is for a drawing or a word that needs no label. `phone: "no"` leaves the column out, and MUST be given only when the value is on the page that the row opens. In a list whose rows open nothing no column has it.

    ```tsx
    // wrong: the page of the monitor does not say who is responsible, so on a phone nobody learns it
    { key: "owner", label: "Owner", from: "medium", phone: "no", cell: (one) => one.owner }
    // right
    { key: "owner", label: "Owner", from: "medium", cell: (one) => one.owner }
    ```
16. A `Silhouette` MUST be used for time that went well or not. For amounts use `BarChart`. Give each column its `words`, such as "13 Nov, 10:30: No readings". They are shown when it is pointed at or tapped, so what matters in them also stands in the `label`.

    Every column stands for the same length of time, which may be an hour, a day or a week. For a history of weeks give one column for each week: `share: 1` for a week that went well, with the `tone` of its state when it did not, and `share: 0.12` with `neutral` for a week in which nothing was to happen. `BarChart` draws an amount for each week with one bar for each in `bars`, and `moment` writes which week it is.

### Colour and values

17. Colours, sizes of text, weights, widths of letters, corners and times MUST come from `values/`.

    ```css
    /* wrong */  .note { color: #5d7372; font-size: 13px; }
    /* right */  .note { color: var(--text-2); font-size: var(--size-note); }
    ```
18. A state MUST be a surface with its word on it: `Slab`, `State`, `Callout` or the `tone` of a component. A word, a sign or a line MUST NOT have the colour of a state.

    ```tsx
    // wrong
    <span style={{ color: "var(--stop)" }}>Late</span>
    // right
    <State tone="danger">Late</State>
    ```
19. What stands on a plane MUST use `--text`, `--text-2`, `--press` and the other names under "On a plane", and never `--on-state` or a colour of its own. A plane of your own that is dark or carries a state gets `data-plane="frame"`, `"over"` or `"state"`, with `data-tone` for the state. *The same component then stands right on every plane.*
20. `--act` MUST be used by the main action alone. No mark, chart, picture or chosen thing has it.
21. A kind and a person MUST NOT have a hue. A kind has a sign beside its word, a person has letters. In a list the sign is the `mark` of `RowName`, and its `label` is the word. *The word is then read aloud and shown when the sign is pointed at.*
22. What is important MUST be larger and not only heavier. Use the sizes of `values/values.css`, and give everything from `--size-number` on `--weight-large` and `--width-large`.
23. Every page MUST be looked at in light and in dark. A colour of the project needs `light-dark()` with both.

### Movement and behaviour

24. Steps inside the application MUST go through `navigate`, `Link` or `Button` with `to`, so that planes cross from the right side and the focus goes along.
25. A movement of your own MUST be that of a plane (it crosses, stretches from an edge, or pushes) or of something that comes up from behind an edge. It uses the times and curves of the values and stops for `prefers-reduced-motion`. Nothing springs, turns or fades in place.
26. What can be taken back MUST be done at once, with a message that offers to undo it. What cannot be taken back MUST be asked with `Confirm`, which names the thing and repeats the verb on its button.
27. A list on its way MUST show `Loading`. Something that failed MUST show `Failed` and never an empty list. A `Plane` whose content is missing says so with `none`. When there is something to explain or to do about it, it holds an `Empty`, which is as small as the question there.

### Words

28. The sentence of a matter MUST say what happened and, when it is known, since when: "No power since 06:12". It MUST NOT repeat the word of the state. On the plane of "Late" it is "Due back 10 days ago".
29. A button MUST be a verb, with its object when the page does not say it. A title MUST be a name.
30. A missing value MUST be a dash. Zero means zero.

### Shapes and signs

31. What is pressed or filled in MUST have round ends, and nothing else MUST be round. *That is how a person sees what can be pressed.*
32. A button with a word MUST NOT have a sign. A sign in the frame or a menu MUST have its word.

### Matters that go through steps, rows that are acted on, and things without a state

35. A thing that always goes through the same steps, such as an order or a claim, MUST show them with `Steps` on its page, also the ones to come. The steps that are done have their day (`at`). A button that takes the thing to its next step names that step.
36. What can be done to a thing from the list MUST be in the `BulkBar` that `ListPage` gets as `bulk`. A row MUST NOT have buttons of its own. *One tick and one press do it, for one row and for ten, on a desk and on a phone.*
37. A name MUST NOT be cut off or shortened by the page. `List`, `Queue`, `Lines` and `Person` let it go on in the next line. Where the columns of `Lines` have no room beside each other, it puts the values under the name by itself. A line that can be linked to, such as one record in a log, is unfolded by the page with `unfolded` and `onUnfold`.
38. A list of things without states MUST be grouped by the one question that a person looks for them by, with the tone `neutral`: people by the place where they are, samples by their kind, letters by the day. Take a question with two to eight answers. When there is none, one group with the name of all the things holds them.

### Changing Docket itself

33. A change that every page needs MUST be made in the value, the component or the recipe. A class of Docket MUST NOT be overridden from a page.
34. A new class in the project MUST NOT begin with `docket-`. That prefix finds what belongs to the style.

## Avoid

- Cards, borders, dividers, shadows, gaps between parts, a page on a ground of another colour
- Coloured dots, coloured words, a coloured line at the side of something
- Rounded planes, rounded pictures, round pictures of persons
- Outlined icons, icons before titles, icons in buttons with words
- A second yellow-green thing on a page
- Bold text where a larger size is meant
- Gradients, glows, transparency, illustrations, emoji
- A row of equal boxes with numbers that lead nowhere
- Letters in capitals with wide spacing
- "Successfully saved!", "Oops", "Welcome back", "Manage your …"

## When you are done

1. `livery check` finds nothing.
2. Every page was seen at 1440 and 390 pixels, in light and in dark. No ground is left between planes, and no two planes of one tone touch.
3. Three matters were opened and decided one after the other, once with the keyboard alone.
4. Look at a picture of each page from two metres away or at a quarter of its size: the name of the open matter, the states and the main action can still be read.
