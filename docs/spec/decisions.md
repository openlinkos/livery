# Decisions

What was asked of the foundation while the components were written, what was decided, and why. It is here so that nobody has to decide it again without knowing the reason. What holds now is in the other documents. Where a decision and they differ, they are right.

A decision is judged by three questions. Does an agent that knows only the documents use the component correctly? Can the author of a style change everything from the style sheet and the manifest? Do changing the style and taking a new version stay cheap?

## What the interface can say

| Asked for | Decided | Why |
| --- | --- | --- |
| A state on several parts, such as `busy` on a tree and on one of its entries | Yes. A state can have a list of places, each with its own `when`. | A style finds every place in the table of states. Before, the second one stood in prose. |
| A choice on a part that comes from no prop, such as the status of a message in `Toasts` | Yes: `choices` on a part, with words and meanings as in a prop. | The check of a style refused to colour what the component does show. |
| Values that a component works out for the style sheet, such as the share of a `Meter` | Yes: `variables` in the definition, written `--livery-…` in the DOM. | They were described by hand, five times, and a style that misspelt one was not told. |
| Numbers in `when` | Yes. | “Not 0” is a condition like others, and in words nothing checks it. |
| Another part that shows the focus, and “takes it only while there is more to see” | In another form: `interactive: "focus"` on the part around it. The check looks for the element inside that takes the focus. | Two more words in every definition for two components. The check can find out by itself. |
| `Checkbox`: a part that is there for each of `items`, or once without them | No. Its `when` stays a sentence. | One component needs it, and a reader understands the sentence sooner than a rule. |
| A `ref` to the control of a component inside, for `CopyButton` | Yes: `ref: { contains: […] }`. | Whoever asks for a `ref` wants to move the focus. The frame around the button cannot take it. |
| `children` that is one string, for `Code` | Yes. | The general checks then try long and Chinese text on it. |
| `null` as a value of its own for `value` | Yes. Only `undefined` leaves the value to the component. | `value={null}` showed the default as picked. It means that nothing is. |
| Families for what charts and calendars have in common | `reading`, `day` and `segment`: yes. A family for the plot: no. | A card, a day and a piece of a date are drawn anew by every style. The plot has no look of its own. |
| One way to write keys | Yes: `mod+k`, as in `Shortcut`, in all four components. | Two ways to write the same would be mixed up. |
| `time` or `at` for a moment | `at`, everywhere. | An axis, an entry and a line of a log all have a moment. `time` stays the name of the part that shows it. |
| A place to ask a server while a person types | `onSearchCommit` and `onValueCommit`, after a pause. `CommandPalette` has `search`, not `value`. | Four components had four names for it and three rules, and one left the timer to the project. |
| `error` and `onRetry` for `Timeline` | Yes. | It fills a section by itself, as `Table` and `LogViewer` do. |

## What the foundation gives

| Asked for | Decided | Why |
| --- | --- | --- |
| Contexts end where something opens | Yes: `Apart` goes around what every overlay shows. It ends the field, the form, the trigger and the level of headings. | React hands contexts on through a portal. A control in a popover would take the label of the field behind it. |
| Where the focus goes when what had it is gone | In the foundation, once for the whole page, from `LiveryProvider`. | Every component that opens something had its own answer, `Menu` had none, and all ended at the top of the page when a row was deleted from its own menu. |
| The level of a heading | In the foundation. It starts again at 2 in an overlay. | `Section`, `Card`, `Dialog` and `EmptyState` all have headings. |
| `Field` tells `Form` what is wrong | Yes, through a context. | The form read the page and watched it for changes. |
| Buttons in a `Dialog` send the form in its content | Yes, through a context. | The attribute `form` was set in the document, where React does not know of it. |
| A hidden input for controls that are none | In the foundation, as `HiddenInput`. | Dates and ranges need a name in the form, the label of the field, and a way back when the form is reset. |
| The time zone | `timeZone` on `LiveryProvider`. Left out, that of the browser. | Teams across zones want one time, and a server does not know the zone of the reader. |
| `onPress` beside `href` | Called for a plain click only. | Whoever opens a page in a new tab has not left this one. `Pagination` keeps `pageHref` and `onPageChange` apart all the same: the page comes from the address, or it does not. |
| May `Trigger` carry `aria-current` and `aria-expanded`? | Yes, and its comment says so. | A second way to give attributes to a button would be worse than a wider use of the first. |
| `Tooltip` in `IconButton`, and all other parts that stood in for a component | Replaced by the component. | A style that changes the component has changed it everywhere. |
| `open` on `Button` and `IconButton` | Yes. The button knows from the trigger around it. | A button whose menu is open looks pressed in most styles. |
| Where shared code stands | `foundation`, `lists`, `dates` and `charts` for behaviour, `css/shared` for looks, `shared` in the specification and in the tests. | Copies had begun to differ. |

## Rows that open

`Table` had neither a detail under a row nor rows under a row. Lists of runs, of alerts and of records need the first, and lists of monitors in groups the second.

| Asked for | Decided | Why |
| --- | --- | --- |
| What stands under a row | `rowDetail`, a function of the row. `null` says that there is nothing more, and the row has no button. | It is written like `cell`, and only what is open is drawn. A second prop that says which rows can be opened would contradict the first one sooner or later. |
| Rows under a row | `rowParent`, the ID of the row that it belongs to. The rows stay one flat list. | It is how a server gives them, and how `rowGroup` works already. Rows in rows would need a second way to choose, sort, count and find them. |
| A parent that is not there, or a ring of parents | The row stands at the top. | A row that is not shown is one that nobody misses. |
| How deep | As deep as the data. Made for one level, and from the fifth on nothing stands further in. | A limit in the code would drop rows. More levels are a `Tree`. |
| One set of open rows, or one for details and one for groups | One: `openRows`, `defaultOpenRows`, `onOpenRowsChange`. | A row has one button. With two, a person has to find out which of them opens what. |
| One row open at a time | No prop. `onOpenRowsChange={(ids) => setOpen(ids.slice(-1))}`. | The last one that was opened is the last in the list. |
| A moment `open` | No. `detail` has `enter` and `exit`, and the rows below have `reorder`. | A moment would invite a height that grows, which lays out every row below it in every frame. What is open stands there at once, and the rows slide off it. |
| Is what opens news? | No. It has no `data-arriving`. | The person asked for it. |
| Choosing a group | Chooses the group alone. The box of a row that hides chosen rows is half ticked. | Whether “delete the group” means what is in it is for the project to say. A box that chooses what is not seen does harm. |
| “All rows” | All, also under closed rows. | It says “all rows”, and `onSelectedChange` gives their IDs. |
| `treegrid` or `grid` | `treegrid` with `rowParent`, otherwise `grid`. | Levels are only said where there are some. A row with a detail has no rows under it, and its button says that it is open. |
| The keys in what is open | It is one stop of the arrow keys. Tab goes in, Escape goes back. | A detail can hold a log, a field or a table, which need the arrow keys themselves. |
| A press anywhere in the row | Opens it, unless the row has something else to do. | The button is small, and a row that does nothing when it is pressed is a waste. |
| What is open and scrolled out of view, in a long table | Is taken out, like its row. Its height is kept. | Holding it would make the document grow with everything that was ever opened. |
| The place in a long table when something above gets another height | What is in view stays. This is also so when rows are added above, which it was not before. | The table draws only a part and guesses the rest, so the browser cannot keep the place. |

## Looks and tokens

| Asked for | Decided | Why |
| --- | --- | --- |
| A colour for “Other” in charts | Yes: `color.chart.series.other`. | The colour of the neutral status means something else. |
| The width of the sidebar | Yes: `size.sidebar`. | It is the one width of the frame that a style wants to decide. |
| The highlight on an option that is picked | Both show, one over the other, and the check `highlight` looks at it for every list. | With the keyboard one could not see where one was. |
| The size and the focus of buttons in a field | The family `field` sets both. | Four components worked it out, each for itself. |
| The reset for `h5` and `h6` | Yes. | Headings reach level 6. |
| `Split` with the side part at the start, in a narrow window | It stands above the main part. | What is read first is then seen first, in every browser. |
| Where the CSS goes that a product already has | Into a layer for it, `livery.legacy`, between the reset and the components. The layer `livery.own` lets a component begin anew after it. [Moving a product](moving-a-product.md) | In a layer before all of Livery, as was proposed, the old pages lost what the reset takes from `button`, `a` and `h2`. And old rules reached into 47 of 78 components. |
| CSS outside every layer | `LiveryProvider` finds it once, in development, and says what it changes. | `* { padding: 0 }` takes the room out of every component, and nothing said why. |

## Movement

[Movement](motion.md) says what there is. This is why.

| Asked for | Decided | Why |
| --- | --- | --- |
| Who notices that something comes, goes or moves? | One observer for the whole page, in the foundation. It works after React has changed the page and before the browser draws. | A hook in every component would be forgotten in one of them, and could not see what a project puts into a `Stack` or takes out of its page. |
| How does something leave that React has removed? | The element itself is put back, inert, until nothing in it moves any more. | A component that keeps what is gone would have to be written for each list, and draws it with props that are gone. A copy loses what was typed, scrolled and drawn. |
| How long does it stay? | As long as the browser says that something is running in it. | A time in the script is a second place for what the style has decided, and one of the two is wrong sooner or later. |
| View transitions or measuring for a new order | Measured, for everything in a page. View transitions only from page to page. | A view transition has to be asked for before the change, which the project makes. While it runs, the page is a picture: nothing in it can be pressed, a second change breaks it off, and every row needs a name of its own. From page to page all of that is right, and only a view transition can turn a row into a title. |
| `number-flow`, or something of our own, for figures | Our own: `Rolling` in the foundation. | It draws in a shadow root with rules of its own, which no sheet of a style reaches, and its animations are options in the code and not CSS. A policy without `'unsafe-inline'` needs a nonce for it. Ours is a few hundred lines that all of `Stat`, `Amount`, `Meter`, `Progress`, the counts and the badges share, and a style decides with keyframes what a digit does. |
| Two faces for each digit, not a wheel from 0 to 9 | Two faces, with `--livery-from` and `--livery-to` beside them. | Ten elements for each digit, of which eight are never looked at, in every row of a table. A style that wants to count through has both digits to do so. |
| Is there an end to it? | Yes: [the limits](motion.md#limits). When more than 200 parts would go to another place, none of them does. | Nobody can follow 200 rows, and some moving while others jump looks broken. |
| May a role be left to the base? | Those that came with movement, by `optional` in the data. | A style that was finished before stays valid, and one that has nothing to say about a beat does not have to invent a figure. |
| A switch for how much moves | `motion` on `LiveryProvider`: `full`, `reduced`, `none`. A style does not see it. | It belongs to the person and to the project. If every style had to respect it, one would forget. |
| Does a button say by itself that it has worked? | Only when something waited for the answer: a form, a question, a copy. | A button calls a function and does not know what became of it. Without a promise, success would be a guess. |
| Attributes and variables, not a function for styles | Yes. | A style is CSS, as [the package](style-package.md) says. A movement in a script cannot be reviewed beside the rest of the look, and does not end when the look changes. |

## Checks and examples

| Asked for | Decided | Why |
| --- | --- | --- |
| The elements with which Base UI passes the focus on | Left out of the check with axe. | They are hidden and take the focus on purpose. `Select` had blocked the whole page only to avoid them. |
| Hidden inputs, and elements of one pixel | Left out of `target` and `reflow`, and of the test of the site. | Nobody can see or hit them. |
| Entries that are not drawn | The check `choices` leaves them out. | Long lists draw only a part. |
| A state that a family does not have | The check looks at the family alone. | It let `highlighted` on a field pass as soon as any component had that state. |
| Functions of a component in a suite | `target.functions`, filled from the definitions. | `toast` hung on the component for the sake of its test. |
| Broken examples for what is drawn late | Helpers in `packages/livery/test/flaws.tsx`. | Four copies of the same lines. |
| Types, functions and entries in examples | The generator finds them and writes the imports. | Examples were written around what it could not do. |
| The rules of the site for bare elements | They end at a component: `@scope (:root) to ([data-livery])`. | The site showed tables, headings and code in a look that no product gets. A list of exceptions would be forgotten at the next element. |
| The names in the documents | A test finds components, parts and roles that do not exist. | Seventeen names of components that nobody wrote stood in the tables “Use instead”. |
| A style that hid messages, ticks and the difference between on and off passed the suite | The checks `visible`, `text-size`, `look`, `edge` and `mirror` look at what is drawn. `focus` and `highlight` ask for a contrast of 3:1. | The suite had asked whether a part is in the document. It is the only promise that a style can be judged by. |
| That every state looks different | As far as `seen` asks: `clear`, `visible` or `free`. `shownBy` names what says it instead. | A tick in an option says that it is picked, so its ground may stay. Something else already says that a list is open. |
| That any two words of a choice look different | `alike` gives the reason where they may not. | A field for an address looks like one for a name. |
| `data-<name of the style>`, any width in `@container`, colours made from tokens | Allowed. | The documents had told styles to use them, and the suite refused them. |
| `:nth-child` on the rows of a `Table` | Refused. There is the state `even`. | Only the rows in view are drawn. Stripes changed places while one scrolled. |
| Elements in selectors, such as `[data-livery="button"] svg` | Refused, as before. | The icon is `[data-livery="icon"]`. What is inside it is the business of the icon. |
| “Contains” in the catalogue | Written from the imports. | Kept by hand, more than half of the entries were wrong. |
| Where the suite stands | In a package of its own, `@openlinkos/livery-conformance`. | It brought Vitest, Playwright and axe with it into every product that uses a component. |
| What a product gets | A test packs every package, installs it into an empty project, type checks it there, and renders a page on a server and in a browser under `default-src 'self'`. | In this repository a package finds what it forgot to name. The command asked for the specification without having it among its dependencies. |
| Descriptions in what a product sends to its users | Left out. The implementation imports `@openlinkos/livery-spec/runtime`, which has the same types and no prose. | They were two thirds of the data. |
| Pages from a server | Supported, with what [the readme](../../packages/livery/README.md#on-a-server) asks for. | Under a policy the inputs behind the controls stood on the page, and charts stayed empty. |
| How wide a component is | The definition says it with `ownWidth`, and the check `width` measures it in four places. | The rule stood in the layout document alone. A badge directly in a page was as wide as the page, and a `Select` changed its width with the answer. |
| Limits for speed | Counts: how often something is drawn, and how often a script asks for a layout. Times only as wide limits beside them. | The suite runs several browsers at once on machines that differ. A limit in milliseconds that holds there finds nothing, and a narrow one fails without a reason. |
| `:has()` on a page, for something in it | Refused, for all parts that can hold much. A property and `@container style()` say the same. | Three styles did it. Each row that was scrolled into view made the browser look at the whole page, 60 to 80 ms in every frame, and the page set passed every other check. |

## What whole pages showed

The components were written one by one. [The pages of a console](../../pages/README.md) then put all of them beside each other, in 91 screens, and showed what no example of a single one had. A page never worked around a gap: the specification was extended or corrected first.

**What was missing**

| Seen on a page | Decided | Why |
| --- | --- | --- |
| Figures with units in cells and sentences, written by hand in every place | The component `Amount`, and one way to round for all figures. A byte is `B`, and what is close to a hundred per cent has two digits. The rules are in [Figures](conventions.md#figures). | “99.99%” and “100%” are not the same promise. |
| A queue in which one decides one after the other | The component `ListDetail`. | A `Drawer` covers the list, a page of its own loses it, and `Split` has no answer for a phone. |
| A second factor to set up | The component `QrCode`, dark on light in every mode. | Nothing else can stand for it. The suite reads the picture back as a camera would. |
| Unread notifications, filters that are set | `count` on `IconButton`. | Drawn by a project, the number was neither in the name of the button nor in its place. |
| Sign-in, setup and an invitation, without the frame | `brand` on `Page`. The page then fills the window and is the main part of the document. | An `AppShell` without navigation is no frame, and `div` elements around a `Page` belong to nobody. |
| A page that shows only an `EmptyState` | Its title is the title of the page. | Such a page had no heading of level 1. |
| Deleting a workspace: a title, a line, a button | `Section` can do without `children`. | Its content was an empty box with a distance to it. |
| Cards that are being loaded | `cards` in `Skeleton`. | Rows promised something else than what came. |
| The log of a run that has failed | `startAt="last"` on `LogViewer`. | The reason stands at the end, and only a log that is `live` began there. |
| Pictures that are the same every time, and pages from right to left without a translation | `now` and `direction` on `LiveryProvider`. Every component reads the clock there and nowhere else. | A test that waits for the minute to change tests nothing. |
| A `count` of 0 in the navigation | Nothing is shown. | It looked as if something waited. |

**What stood wrong beside other things**

| Seen on a page | Decided | Why |
| --- | --- | --- |
| Controls of fields beside each other at different heights, because one has help | `Field` has two parts, `words` and `answer`, and shares the rows of its `Grid`. | A project cannot reach into a field to line it up. |
| Names in a table squeezed to a letter, bars of a `Meter` of different length, strips cut in half | `Identity`, `Meter` and `StatusStrip` say how wide a column has to be. What is cut inside a cell can be read at the pointer. | A table makes a column as narrow as what is in it allows. |
| Things in a `Dialog`, a `Drawer` or a `Popover` touching each other | They keep the distance `normal`, as `Section` does. | Every project had to add a `Stack`. |
| Pages longer than what is on them | What is only spoken is placed inside its component. | Hidden words at the end of a list made the document longer. |
| Buttons and badges as wide as a column | What stands in a line keeps its own width everywhere. | |
| Two names at a chart on top of each other | The first ends at its place when the second is too close to begin after it. | |
| The error of a table above its heads, where no rows are | It stands in the place of the rows. | |

**What could not be read as it was meant**

| Seen on a page | Decided | Why |
| --- | --- | --- |
| The title of a section in a section, a card or a dialog looks like the one above it | The state `nested`. The base makes the title smaller, and a style has to tell the two apart as well. | Without a sign for it, no style could show which belongs to which. The component knows it from the level of headings; a project does not say it. |
| Two sections beside each other begin at different heights when one has a button | The title has a line as high as a control, with and without one. | The alternative, to take the button out of the flow, would have cut it off where a box scrolls. |
| An input for a number as wide as the form | `NumberInput`, `DurationInput`, `DateTimeInput` and `TimeRangeInput` are as wide as an answer needs, as `Select` was. | The width tells what is expected. A field for text fills the form, because its length is not known. |
| An `EmptyState` in the middle of the page, with the name of the product at the left | The state `alone`: when its title is that of the page, it stands where the title of a page stands. | Two edges on one page belong to two pages. In a list or a card it stays in the middle, where rows would be. |
| Entries of a `Tree` that hardly move in | One step is as wide as the toggle. The steps give way together, and only when the deepest entry shown would need more than two fifths of the tree. `--livery-depth` gives a style the same knowledge. | They gave way in every narrow tree, also with two levels. A list with two levels looked like one. |
| The full date in every entry of a `Timeline` | The day stands once, above its first entry. The entry has its time. | What repeats hides what differs. An entry holds the day as a part, so that the list has only entries for a screen reader. |
| The same two dates under every `StatusStrip` of a column | In a `Table` a strip leaves them out. The label of the column names the period. | The same reason. The card at the cursor still has the dates. |
| Tables that scroll sideways on a phone | A table whose columns do not fit into less than 40rem is a list, the state `collapsed`. See [layout](layout.md#little-room). | On a phone one saw the name or the value, never both. Leaving out columns would hide what somebody came for. The limit is part of the component, because the roles for a screen reader depend on it. |
| A `Table` that would fit made into a list as well | No. It stays a table. | Two short columns are easier to compare than to read in pairs. |
| Titles of sections hardly larger than text | `text.heading` has 1rem in the base. | The step between the title of a page, of a section and of one in it has to be seen without colour. |

**What the pages did wrong**

| Seen on a page | Decided | Why |
| --- | --- | --- |
| “Saved” before the server had answered | The handlers of the pages say whether it worked, and the message comes after that. | Agents start from these pages. |
| One setting that counts at once among others that wait for the `SaveBar` | It waits too. | The rule was there already, see [saving](patterns.md#saving). |
| A name and an address to edit, among settings that count at once, and nothing to save them with | They are shown as facts, and a button opens them in a `Dialog`. | The same rule. |
| A `QrCode` for a text that is too long took the page away | It stays empty and is reported while developing. | What stands beside it says the same in words. |

**What agents write**

Five ordinary pages, written the way a dozen other libraries taught it, had 42 type errors. Most of them were right code.

| Seen | Decided | Why |
| --- | --- | --- |
| `useState<string[]>([])` did not fit `onSelectedChange`, because it gave a `readonly` list | Lists are given as new ones that may be changed. Lists that are taken in are still `readonly`, which every list fits. | `readonly` protected nothing: the component does not keep the list. |
| `useState<Kind>("http")` did not fit a `Select`, whose value was any text | The components that pick from `items` know the IDs. They are generic in them. | A union for a closed set is good code. As a second gain, a value that is not in the list is an error. |
| `useState(443)` did not fit a `NumberInput`, which could give `null` | `null` is given only with `clearable`. | Most numbers are always there. Everybody had to say what happens with nothing, for the few that may be missing. |
| `onClick`, `className`, `variant`, `data-testid` were errors that quoted half of the definition | [`habits.ts`](../../packages/spec/src/habits.ts) names them, with what to write instead. | The message is the only document that is sure to be read. |
| `icon="server"`, `"trash"`, `"bell"`, `"plus"` | Still errors. The list of icons, `livery check` and the console say which one is meant. | A second name for one thing would be in every project after a year, and every style and every search had to know both. |
| `<ConfirmDialog>` without `onConfirm`, `<FilterBar onSearchChange>` without `searchLabel` | Type errors. | The first did nothing when a person confirmed. The second had a search without a name. |

**How it stays so**

| Asked for | Decided | Why |
| --- | --- | --- |
| Who notices when a style breaks a page? | `layoutProblems` in the specification, run on every screen in three widths. It knows neither the page nor the style. | Pictures show that something changed, not that it is wrong. See [conformance](conformance.md#whole-pages). |
| Who notices when a page belongs to one style? | `livery check` reads the code. The page set goes through it. | The types refuse `className` on a component, not on a `div`. |
| Buttons in examples that do nothing | A rule of `livery check`: `no-dead-control`. | An agent copies the button and forgets the rest. |
| Controls whose answer goes nowhere | A rule of `livery check`: `no-lost-answer`. A control has a `name` for its form, or a handler. | Seven were on the pages, and all of them looked right in a picture. |
| Screens named in documents | A test finds them in the manifest. | Names change, and documents do not notice. |

## What the first product needed

Livery's first product of its own was planned page by page before any of it was moved. What its pages had and Livery had not was added here first.

| Asked for | Decided | Why |
| --- | --- | --- |
| A second navigation in the top bar | Yes, for one case: a product has areas when different people use different parts of it. `AppShell` has the slot `areas` for them, and `sidebar` then has the pages of one. | The rule was that a short sidebar does for a small product, and it still does for one that everybody uses as a whole. In one for several kinds of people each of them would have the pages of all the others in the sidebar. |
| How `NavList` learns that it is a row: a prop `arrangement` | No prop. It knows from its place, as a `Table` in a `Drawer` knows that it is dense. A style finds the word in `data-arrangement`. | A project says what a thing is, and `areas` has said it. The prop could be forgotten in the bar and be given in a sidebar, and in the drawer of a narrow window it would have been wrong. |
| Areas that do not fit | The first ones and the current one stay, the others go behind a button that opens a `NavList` with their counts and groups. | A row that scrolls sideways hides what waits there. A second line moves the whole page. A `Menu` has actions, and no counts. |
| Arrow keys in the row, as in a toolbar | No. Each area is a stop for Tab. | They are links to other pages, as in the sidebar. A person who works with the keyboard would have to know which list of links is of which kind, and the link “Skip to the page” passes over all of them. |
| `aria-current="page"` on the area as well | `aria-current="true"` there, `"page"` in the sidebar. | There is one page. A screen reader would have read two, and the sidebar scrolls to the current page by this word. |
| The button for the navigation, when an area has no sidebar | It goes, and its place stays. With areas it stands behind the name of the product. | The areas moved by the width of a button with every change to such an area and back. |
| Two marks that move at the same time, that of the area and that of the page | Each goes its own way: what is chosen is compared within a list. | A choice counted as one for the whole page. When two lists changed at once, neither mark moved. |
| Icons for a way in when no other is open, for a favourite, for reading a code and for a command that is run at once | `emergency`, `favorite`, `scan`, `command`. A favourite that is set is said by `toggle="on"` of the `IconButton`, not by a second icon. | `alert` was the only sign for an emergency, and it means that something calls. For a filled star every pair of icons would have needed a word of its own, and the button says already that it is down. |
| `textSize`, `font` and `palette` as props of `Terminal` | One prop of `LiveryProvider`, `terminal`, as `mode` and `density` are. `Terminal` takes none of them. | They belong to the person and not to the place. As props every page with a terminal would have to fetch and pass them, and the page that forgets it looks wrong to one person only. |
| Names of fonts and of colour schemes to choose from | Three words for fonts and five for palettes. Every style has to have all of them. | A name of a font in the code of a project is a look, and stays when the style is changed. The words say what somebody needs: letters that cannot be mixed up, more letters in a line, less glare, more contrast. |
| The colours of a terminal that follow the page | Without a choice they are those of the style. A chosen palette stays as it is in light and in dark. | Who has chosen a dark one wants it dark. The person has said something about the terminal, and the mode says something about the page. |
| Find in a terminal, as a prop that switches it on | Always there, in a line under the screen that is always as high. | A project that forgets it has a terminal in which nothing can be found. A line that comes and goes would tell the program another size each time. |
| Enter goes to the next place | It goes to the one before, which is older. Shift Enter goes to the newer one. | One looks back in a terminal. Finding begins with the newest, so “next” would jump to the oldest at once. `LogViewer` begins at the first line, and there Enter goes on. In both it goes away from where one began. |
| Find and addresses in plain text with the add-ons of xterm.js | Written here, in some 400 lines. | The add-on for finding searches the whole history again whenever a program pauses, stops counting at 1000 places, and is given its colours by code, where no style reaches. The one for addresses takes Chinese words that follow without a space for a part of them. |
| A handle with `focus()` and `paste()` | `ref` is the root as before, and the element has these functions, with `play()` and `pause()`. | Everywhere else `ref` is an element. An object of its own would be the one exception, and could not be measured. |
| `size` for a terminal that nobody can type in | `fixedSize`, for any live terminal. | In a shared shell a second person can be given the keyboard, and the size stays that of the first. No component has a prop `size`, because everybody would expect small and large behind it. |
| A component of its own for recordings | No, `Terminal` with `recording`, and the text of an asciicast file as it is. | A person sees the same thing. What differs is a line of controls, and the types refuse props of one kind for the other. |
| `idleLimit` and the bar | The bar is as long as it takes to play. What it says, and `position`, are the seconds of the recording. | With the bar in seconds of the recording, a night in which nothing happened would take the whole of it. With `position` in seconds of playing, an address that names a moment would be wrong as soon as somebody changes the limit. |
| A button that goes through the speeds | A `Select` with 0.5 to 8. | With 0.5 among them, going from 1 to 0.5 would take four presses. |
| Marks for commands that can be pressed | They are drawn on the bar, and a `Combobox` beside it leads to them. | Forty marks on a phone are 8 pixels apart, and a press has to hit 24. In the list a command can be found by its words. |

### A change that comes as a patch

A server that keeps versions, and an agent that writes files, give what changed as a unified diff. `Diff` wanted the two whole texts.

| Asked for | Decided | Why |
| --- | --- | --- |
| `patch` in place of `before` and `after` | Yes. The types take the two texts or the patch, never both. | A project would have to build two texts from the patch, with wrong numbers and without what is between the places. |
| A patch that cannot be read | It stands there as it came, under a warning. The console says which line is wrong. It is not thrown, and there is no prop for it. | People read a change to agree to it. An `EmptyState` would take away the only thing they have, and a part that is understood would look like the whole. |
| A patch with several files | It counts as one that cannot be read. | A `Diff` has one title, one summary and one set of numbers. The project knows the names of the files, and which of them belong in a `Collapsible`. To show the first one alone would hide the others. |
| Lines between two places | A `gap` says how many there are. It has no button, unlike a `fold`. | What is not in the patch cannot be opened. A handler that loads it can be added when a product needs it. |
| “New file” and “Removed file” | Only when the patch says so. | A text that begins with nothing may have been an empty file. |
| The title, from the names in the patch | No. | `a/` and `b/`, two names after a move, and what a project calls the file are three answers. |
| A library that reads patches | No, although one is there for comparing. | It passes over lines that it does not know. Here that would be a change that nobody sees. |

## The command line

| Question | Decided | Why |
| --- | --- | --- |
| What a command says to a script | 0: done, nothing to look at. 1: done, and somebody has to look. 2: called wrongly. 3: not done, and the project is as it was. `--json` writes one object to the standard output, also when it fails. | An agent has to tell “there is something to do” from “it did not work”. |
| What `find` reads | The data of the specification that the project has installed, and `guide.json`, which the build takes out of the pages of the components: when, when not, the smallest example, the rules. | One text, for the site and for the answer. A second one for agents would say something else after a month. |
| Other names for a component | In the specification, beside those for icons: `modal` for `Dialog`. They are words to search with, and no names. | People and agents ask in the words that they know. |
| Which pages `shot` opens | Those in `livery.json`. `init` writes the routes that it finds there. Stories and screens are not looked for. | There is no convention for them that every project has, and a page that was guessed wrongly is a picture of an error that nobody looks at. |
| Whose browser takes the pictures | That of the Playwright in the project, or the Chrome that is installed. Without them, the command says what to call, and ends with 3. | 150 MB do not come without a question. |
| The CSS that a project has | `init` puts `@layer livery.legacy` around it in its own file. Only sheets of packages go through a file of imports. | The order in which the sheets are loaded stays, and so does what wins among the old rules. |
| What `AGENTS.md` says about the style | Nothing. The section names the file that does. | A switch changes one file. |
| The accent of a project after a switch | `brand.css` stays as it is. The command says which colours have too little contrast on the new style, and how to make the file anew. | A project may have changed the file by hand, and two styles do not have to want the same lightness. |
| What a style asks of a project | It stands in the manifest, as `asks`, each with an `id`. Two styles that ask the same use the same one. The readme of the style takes the list from there. | A program can say what is new after a switch. From two readmes it cannot. |
| How a release says that something has another name | As data in the changeset, in a block that says `json livery`. So it is in the changelog of the version, and in the package. | [Releasing](../contributing/releasing.md#what-has-another-name) has the form. A file beside it would be a second place to forget. |
| What nobody has written down | `upgrade` compares the old specification with the new one, and lists where the project uses a name that is gone. | People forget. A project should not have to find out from a page without its button. |
| What `check --fix` replaces | Only an element whose attributes all have a counterpart, and an icon that means one thing. | A replacement that is right nine times out of ten has to be read ten times. |
| What a baseline keeps | How many findings of a rule a file has, with a mark for each. As many as there were are never new. | A check that fails because somebody has corrected a word is soon switched off. |
| A rule for components of the project's own | `own` in `livery.json` names their folders. There, elements, classes and style sheets are no findings. | Whoever left these folders out of the check did not hear of a button that does nothing either. |

## Components

What was in doubt, and stays as it is for the reason given.

| Component | Question | Decided |
| --- | --- | --- |
| `Terminal` | It sets fields of xterm.js that are not promised. | Kept, because the policy `style-src 'self'` holds in no other way. The version is pinned exactly, a test fails when another one is installed, and the check `policy` fails when a style gets through. |
| `Terminal` | “Escape, then Tab” leaves it. | Kept. Programs use every other key, Shift and Tab as well. The program still gets the Escape, and the way out is written under the screen and read to those who do not see it. |
| `Table` | Columns cannot be dragged to another width. | Kept. Columns take the width of what is in them, what is cut off can be read in full, and `optional` columns make room. A width that is dragged has to be stored by every project. It can be added later as a prop. |
| `BarChart` | It is made of boxes and not of an `svg`. | Kept. A style gives boxes corners, patterns and shadows, long names wrap, and the bars follow the width without being measured. |
| `StatusStrip` | It has no table. | Kept. Every interval can be reached with the arrow keys, and its description counts them. A table under each strip of a list would be longer than the page. |
| `LineChart`, `BarChart`, `StatusStrip` | The cursor has the role `slider`. | Kept. It is one stop that moves through values in order and says where it is, which is what the role says. Nothing is changed by it, and the value text is what the card shows. `application` would switch off the keys of a screen reader. |
| `BarChart` | With an `href` on an entry the plot has the role `list`, and its entries are links. | A slider has nothing in it for assistive technology, so a link in it would not be there. The other way, one that keeps the slider and follows an address with Enter, cannot be opened in a new tab, has no address to copy and is no link to a screen reader. The keys stay the same in both, and so does the one stop for Tab: thirty bars are thirty links, which nobody wants to pass by one after the other. |
| `BarChart` | The link lies over the entry and has its words in a label. | The name is before the bar and the amount after it, each in a column of its own that all entries share. A link around them would be a box between the grid and its columns. What is seen is hidden from assistive technology, because the label says the same words in one sentence, with the parts of the amount. |
| `Form` | It is not built on the form of Base UI. | Kept. That one does not call `onSubmit` while a field has an error, so an error from the server could never be sent away. |
| `Select` | It blocked the page while open. | Changed. The page beside it stays usable, as with `Menu`. |
| `Tabs` | It has two modes, with panels and with addresses. | Kept. For a person both are tabs. For the keyboard and a screen reader the second is a navigation, and the presence of `href` decides it. A list that mixes the two is reported on the console. |
| `AppShell` | The document scrolls, not a box in it. | Kept. The browser then keeps the place when one goes back, finds and prints the whole page, and hides its bars on a phone. |
| `Tree` | What can be done with an entry stands in it, although the ARIA tree pattern has no buttons. | The pattern only knows entries, and the rule here was the same: no buttons. People star a machine and rename a folder many times a day, and first picking it means that the page beside the tree changes. So the arrows stay with the entries and Tab goes from an entry to its buttons, as from a row of a `Table`. The name of the entry is given, or it would go on with the names of the buttons. |
| `Tree` | One tree is for picking or for choosing, not for both at once. | With `selectable` a press ticks. Two meanings of one press, told apart by where in the line it lands, are what people get wrong, and a phone has no Ctrl. The entry that is open beside the tree can still be shown with `value`. |
| `Tree` | `onSelectedChange` gives what contains nothing in the list, and never a group. | A list with a group in it and one without say the same in two ways, and everybody who counts them has to know. `selected` takes the ID of a group for all in it, because a project knows a group before it has loaded what is in it. |
| `Tree` | The box in an entry is no `Checkbox`. | A control in an entry would be a second stop that says the same as the entry. It is made of the same parts, so every style dresses it with the rules that it has. |
| `Tree` | It has no `error`. | Kept. Only entries may stand in a tree for a screen reader, and a tree that could not be loaded is not there. |
| `SecretInput` | It showed the secret when copying was refused. | Changed. Nobody asked to see it, and someone may be looking. It says that it was not copied. |
| `SecretInput` | The strength is a word and no `Meter`. | Kept. How strong a secret is, is no share of a limit. |
| `FilterBar` | Its filters are neither `Select` nor `Combobox`. | Kept. The name of a filter stays in its button, several options are picked in the room of one, and each says how many it leaves. |
| `LogViewer` | It writes its own times. | Kept. A log needs thousandths of a second, which `Time` does not show. |
| `StatusStrip` | It says “No data yet” in a line, not with an `EmptyState`. | Kept. It is as high as a line of text. |
| `PageHeader` | The main action is the last one, and the first one in a dialog and a form. | Kept. It stands at the outer end in both: a dialog and a form are read from the start, the actions of a page stand at the end of its line. On a phone and with Tab the order is that of the code. |
| `StatusBadge` | Its words are `label`, and those of a `Card` or a `PageHeader` are `statusLabel`. | Kept. A badge has one text. In a card, `label` would leave open what it names. |
| `IconButton` | It is `quiet` when nothing is said, and a `Button` is `normal`. | Kept. Icons stand in rows, at the ends of lines and in fields, where a border around each is noise. |
| `Menu`, `IconButton` | `toggle="on"`, where a `Switch` has a `value`. | Kept. A `Switch` is an answer, with a name in a form. A button that stays down is still a button: `onPress` says that it was pressed, and the project decides what then holds. |
| `Table`, `ListDetail`, `NavList` | What is marked is `selected`, `current` or `value`. | Kept, because they are three things. `selected`: ticked by a person, to do something with. `current`: where the person is. `value`: an answer. |
| `Table`, `LineChart`, `Diff` | Not every list is `items`. | Kept, and the conventions say it. `items` are entries of one kind that a component lists. A table has rows and columns, a chart has series with points, and one word for both would say neither. |
| `Dialog`, `Drawer` | They ask before they close over a form that was filled in, without `changed`. | Yes, for fields with a `name`. A form keeps its values itself, so the project had nothing to set `changed` from, and what was entered was lost. |
| `DateTimeInput` | The second of two equal hours, in the night when the clocks go back, cannot be typed. | Kept. A piece that asks which one would stand there on 364 days for nothing. A value that is in the second hour stays in it. |
| `DateTimeInput` | A value is given while its pieces are still being typed. | Kept. When someone has finished typing is known only when they leave, and a form that is sent with Enter would miss the last digit. |
