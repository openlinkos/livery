# Ledger: rules for agents

Read this before you change anything that is seen. The reasons are in [RATIONALE.md](RATIONALE.md), and `style.json` says where each component is.

## Signature

Every object carries a row of bars of one height, one bar for each stretch of its recent time, right beside its name and its state.

## Set up

```tsx
import "./ledger/style.css";
import { CSPProvider } from "@base-ui/react/csp-provider";
import { Toasts } from "./ledger/components/toast";
import { restoreMode } from "./ledger/lib/mode";
import { connect } from "./ledger/lib/navigation";

restoreMode();
connect({ href, go, current, order: [["/"], ["/experiments", "/samples"], ["/flights", "/weather"]] });
```

`href` makes the address of a link, and `current` returns the present one with its query. `go` changes the address in the router of your project. It draws the page anew before it returns, or it returns a promise, as `router.navigate` of React Router and of TanStack Router does. `order` holds the pages as they stand in the frame, one list for each function, and decides from which side a page comes. A router that moves between pages by itself gets `movesItself: true`, and Ledger then adds no movement.

Wrap the application in `<CSPProvider disableStyleElements>` and `<Toasts label="Messages" closeLabel="Close">`. Use `Link` and `navigate` of Ledger for every step inside the application. An address with its protocol, such as `https://…`, and a link with a `target` are left to the browser.

Every word on the screen, and every word that a screen reader says, comes from your project. Ledger has none of its own. Set `lang` on `<html>` and keep it up to date when a person changes the language: the order of names, the form of numbers and the marks between words follow it. A `DateField` gets its `locale` from `react-day-picker/locale`.

A project without a router needs no more than this:

```tsx
import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

const listeners = new Set<() => void>();
const current = () => location.pathname + location.search;
const draw = () => flushSync(() => listeners.forEach((one) => one()));
const go = (to: string) => {
  history.pushState(null, "", to);
  draw();
};
/** For a search or a filter in the address: the way back does not go through every letter. */
export const replace = (to: string) => {
  history.replaceState(null, "", to);
  draw();
};
addEventListener("popstate", draw);
connect({ href: (to) => to, go, current, order });
/** The address, for a component that is drawn anew when it changes. */
export const useAddress = () =>
  useSyncExternalStore((one) => {
    listeners.add(one);
    return () => listeners.delete(one);
  }, current);
```

`Frame` has places for the search over everything (`search`) and for the person who is signed in (`account`). Leave out what the application does not have. When a function has more than about six pages, give its menu parts: `part` is the name of the part that begins with a page. A function that something else leads to, such as the pages of the account, gets `unlisted`. It is then not in the bar, and its menu is as any other.

Two things are left to the project. It opens the `CommandPalette` on `⌘K` or `Ctrl K`, because only the project knows what is in it. When a server does the searching, `onType` says what to ask it for. And it keeps the last address of each list, so that `back` of an object leads to the list as it was, with its search and its order.

Load the font before the first page is drawn. Without this the words are seen in a font of the system first, which has the same width, and change once. With Vite this line in `index.html` is enough:

```html
<link rel="preload" href="/src/ledger/fonts/geist-latin.woff2" as="font" type="font/woff2" crossorigin>
```

Icons come from `lucide-react`.

Ledger works under the content security policy `style-src 'self'`. The rolling digits come from a library that writes its rules into itself. Add their hash to `style-src` so that the browser does not report them: `'sha256-HR6/MuuYfB8aijiNP5MPm3YOR8WqVmL7UkE3Q8OslTs='`, for `number-flow` 0.6.2.

## Rules

### Pages

1. Every page MUST be composed from a recipe in `recipes/`, or from components when none fits. *An own layout breaks the one left edge that all pages share.*
2. The main action MUST be the `action` of `ListPage`, which puts it directly after the title, and there MUST NOT be more than one on a page. *It is found without looking when it is always in one place.*
3. Search and filters MUST stand at the end of the same row. Filters open from one button.
4. A page MUST NOT have a subtitle or a sentence that explains it.

   ```tsx
   // wrong
   <ListPage title="Experiments"><p>View and manage your experiments.</p>
   // right
   <ListPage title="Experiments" action={…} counts={…}>
   ```
5. A list of objects with states MUST have counts when it usually has more than ten rows, and each count MUST filter the list. A count that filters nothing is a figure and belongs on another page. Give every state that the objects can have, also one that none has now, whose count is zero. Eight counts fit. With more states, count the eight that need somebody most, and let the filter have all of them. Only when fewer than eight need somebody, put the rest into one count, such as "Closed". What the objects of a state come to, such as their weight, is the `sum` of its count.
6. A list MUST begin with what is wrong, then what needs care, then the rest.
7. An object MUST open with its own address through the `object` property of `Frame`. The list stays mounted underneath. Pass the list's last address to `back`, so that its search and filters are still there. Pass `beside` as well, with the addresses in the order of the list, which `inOrder` gives.
8. The page of an object MUST begin with one panel that says how it stands: its heartbeats, then up to six figures. Panels about other questions follow.
9. A form with up to about twelve fields MUST be a `FormDialog` over its list or object. A longer one is composed like settings. A `Field` holds one control. Where two answer one question, such as the first and the last hour, each of them MUST have a name of its own, which is read aloud in place of that of the field: `aria-label` of a `TextField` or a `PasswordField`, `label` of a `Select`, a `RadioGroup` or a `SegmentedControl`. Several ticks stand in a `FormGroup` and not in a `Field`. A `Field` that has to be filled in MUST have `required`, which is the sentence that it says when the form is sent without it: `required="Enter a name."`. Its control is then marked for a screen reader. A `DateField` and a `FileField` are buttons and cannot be marked. `FormDialog`, `Dialog`, `SettingsPage` and `SignInPage` do not go off as long as the field is empty. `required` on the control alone holds nothing in a dialog or at the sign-in, because the browser does not check these forms. When an interface changes to Ledger, every field that had to be filled in keeps it in this way. `error` is for what is filled in wrongly.
10. The overview MUST NOT repeat a list that has its own page. A `ShortList` or a `Ranking` that shows only the first entries gets `rest`: a link to that page, or a button that shows the others in place. An entry MAY have one `action`, an icon button, when one step answers it and can be taken back. *Everything else is decided where the object can be read.*

### Lists

11. The state MUST stand right after the name, in `Name`. There MUST NOT be a column for it.

    ```tsx
    // wrong
    { key: "state", label: "State", cell: (one) => <State tone="success" label="Running" /> }
    // right
    <Name name={one.name} state={<State tone={tone} label={word} dot={tone === "success"} />} />
    ```
12. `dot` MUST be set only for the state in which all is well. Every other state shows its word.
13. Every bar of a heartbeat MUST stand for the same length of time, such as an hour or a week, and the last bar for the present. A bar MUST NOT say an amount by its height. For amounts use `BarChart`. A list of things that have no such time, such as people or addresses, has no heartbeat. In a narrow column the bars come closer, and when even that is too little, the oldest ones are left out. 48 bars have room from 143 pixels on. When the head of the column says how many there are, such as "Last 26 weeks", and the column can be narrower than that, give it `whole`.
14. A name MUST be a link when the object has a page. Give `open` to the table as well, so that the row can be pressed. An object without a page, such as a rule that is changed in a dialog, gets `onOpen` in both places instead. Its name is then a button, which the keyboard reaches. A name MUST NOT be cut off or shortened by the page: it goes on in the next line.
15. Numbers MUST be aligned at the end (`align: "end"`) and have their unit, unless the head of the column says it.
16. Each column of a `Table` beyond the first two MUST say from which width it is shown (`from`). A phone shows every column, whatever its `from` is. One without `phone` stands in the second line there, under the name. `phone: "beside"` puts it at the end of the first line. A drawing of your own gets `phone: "line"`, which is as wide as the row. `phone: "hide"` leaves the column out, and MUST be given only when the value is on the page that the row opens or in what unfolds under it.
17. Actions of a row MUST be icon buttons, at most two. More go into a `Menu` whose trigger is `<IconButton edged label="More actions" icon={Ellipsis} />`.

35. A list whose objects are acted on MUST have `chosen` and a `BulkBar` inside `ListPage`, also on a phone.
36. An object that always goes through the same steps, such as an order or a claim, MUST show them with `Steps` on its page, also the ones to come. The steps that are done have their day (`time`).

### Colour and values

18. Colours, sizes of text, weights, corners, shadows and times MUST come from `values/values.css`.

    ```css
    /* wrong */  .note { color: #6b7280; font-size: 13px; }
    /* right */  .note { color: var(--text-3); font-size: var(--size-note); }
    ```
19. Red MUST be used only for what is wrong now and for the question before something is lost.
20. A hue MUST say a state, a kind or a person. Give each kind of object one hue in one file of the project, and leave out red (10 to 40), which means that something is wrong.
21. The main action MUST be ink. Blue is for links, for what is chosen and for the focus.
22. Every page MUST be looked at in light and in dark. A colour of the project needs `light-dark()` with both.

### Movement and behaviour

23. Steps inside the application MUST go through `navigate` or `Link`, so that pages move in the right direction.
24. A movement of your own MUST explain where something came from or what changed, use the times and curves of the values, and stop for `prefers-reduced-motion`.
25. What can be taken back MUST be done at once, with a message that offers to undo it. What cannot be taken back MUST be asked with `Confirm`, which names the object and repeats the verb on its button.
26. A list on its way MUST show `Loading` with the counts in their places (`value: null`). Something that failed MUST show `Failed` and never an empty list.

### Words

27. A button MUST be a verb, with its object when the page does not say it. A title MUST be a name.
28. A missing value MUST be a dash. Zero means zero. In a table, write the dash with the class `ledger-none`: on a phone, where the head of its column is not there, it then takes no line.

### Documents, code and things that are shown

31. A text of more than a few paragraphs MUST be `Prose` on a `DocumentPage`. A list or an object MUST NOT hold one.
32. Code, a command and what a program prints MUST be a `CodeBlock`, with the path of the file or what it is as its name, and with `CopyCode` when the reader needs it elsewhere. Words in it are marked with `CodeWord` and never with a hue.
33. A running page inside a page MUST be a `Stage`. What changes it MUST stand above or beside it and never below. *The box keeps its size, so nothing that is pressed moves away.*
34. The pictures of a `Gallery` MUST show the same part of the same thing, in light and in dark. *Only then is the difference seen that one chooses by.*

### Changing Ledger itself

29. A change that every page needs MUST be made in the value, the component or the recipe. A class of Ledger MUST NOT be overridden from a page.
30. A new class in the project MUST NOT begin with `ledger-`. That prefix finds what belongs to the style.

## Avoid

- Cards on the sheet, and panels inside panels
- An icon in front of every title, and icons in the bar at the top
- Badges with a filled ground for states
- Colour gradients, glows, coloured shadows, borders on one side of a panel
- A row of four large numbers that lead nowhere
- Illustrations, emoji, pictures of people
- Text smaller than 12 pixels, letters in capitals with wide spacing
- Tooltips that repeat a visible word
- A second main button, or a coloured one
- "Successfully saved!", "Oops", "Welcome back", "Manage your …"

## When you are done

1. `livery check` finds nothing.
2. Every page was seen at 1440 and 390 pixels, in light and in dark.
3. The first three tasks of section 1 of the rationale were gone through, once with the keyboard alone.
4. Blur a picture of each list: the title, the main action and what is wrong are what is left.
