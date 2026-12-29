# Ledger: the reasons

Ledger is a style for applications in which people look after many things at once. It began as the interface of Beacon, an open-source console for operating servers. Ledger keeps Beacon's decisions and changes what did not hold up; section 13 lists the changes with their reasons.

Nobody was interviewed or watched for this version. What is said about people is marked: (Beacon) when it can be read in Beacon's source, its rules for contributors or its history, (assumed) when it is what the design supposes. An assumption that turns out to be wrong reopens the decisions that rest on it.

## 1. Who it is for

People who are responsible for some twenty to a few thousand objects of a few kinds: machines, experiments, orders, stock, flights. They have the application open all day beside other work and look at it many times, mostly for a short time (assumed). They work on a laptop or a larger screen with a pointer, and use the keyboard for searching and for moving within a list (assumed). On a phone they look and answer, act on one object or on a few at once, and rarely set anything up (assumed).

Their tasks, in this order (assumed; Beacon puts what is down above everything else):

1. **Find what is wrong now.** Many times a day. Missing it costs the most.
2. **Read one object closely enough to act.** After most findings. The question is since when, how badly, and what else happened at that time.
3. **Find one object by its name.** Many times a day, usually typed.
4. **Add or change an object.** A few times a week. A mistake is seen by everybody.
5. **Change a setting.** Rarely.

Choose another style for reading long texts, for selling, and for an application with fewer than ten objects. Most of what follows is made for comparing many rows, and with few rows it leaves the page bare.

## 2. Principles

When two of them conflict, the lower number wins.

**1. What is wrong is the strongest thing on the page.** So the states that need nobody are quiet: a small dot, calm green bars, no word. Red is a word, a dot, a bar and a number, and appears nowhere else. *Rules out*: a red button on a page, red for a kind of thing, badges with a filled ground, a brand colour on large surfaces.

**2. A question about a list is answered in the list.** Counts, search, filters and the recent hours of each object stand on the page of the list, and the first look tells which object to open. *Rules out*: a page of statistics about a list, a filter page, a column "State" that says "fine" in nearly every row.

**3. Everything has one place, and it keeps it.** The main action stands after the title on every page, search at the end of the row, state at the name. A movement shows where something came from and where it went. *Rules out*: placing an action where there is room on this page, a list that goes away when an object opens, pages that all come from the same side.

**4. Ink carries the page, and a hue has to say something.** Text, lines, buttons and grounds are one slightly cool grey. A hue says a state, a kind or a person. *Rules out*: a coloured main button, coloured panels, a tinted header.

A shop would choose the opposite of the first, because there the offer is the strongest thing. A tool for reporting would choose the opposite of the second.

## 3. Page composition

**Frame.** The functions of the application stand as words in a bar at the top, on the ground and without icons. Four to eight words are read faster than four to eight icons and need no explanation. The pages of the function in use stand at the left as a short menu; a function with one page has none, and the sheet takes the whole width. In a function with more than about six pages the menu has parts with names, because a longer menu without them is read from the top each time. When the menu is folded, and in the row on a phone, a line stands in the place of a name. The other functions' pages are not shown, because nobody needs them while working in this one. Pages that something else leads to, such as those of the account, have their menu and no word in the bar, because a word there would say that they are part of the work. A small red number at a word says that something there is wrong. Search and account are at the right end. The present place has a slightly darker ground, in the bar and in the menu, and the ground slides to the next one. The menu folds to its icons for a person who wants the room. On a phone the bar and the menu become two rows that scroll sideways. What is given up is that a page of another function takes two presses, or one search.

**Sheet.** All content lies on one sheet on a slightly darker ground. Lines divide it. A list runs from edge to edge of the sheet, and its first column stands under the title. Cards would give every part an edge and a distance of its own, and rows would be lost to them.

**List.** One row holds the title, the main action directly after it, and at the far end the search and one button for the filters. The action follows the title because "Experiments, add experiment" is one thought, and because the end of the row changes with the width of the window while the title does not. Below stands a strip of counts, one for each state. A count is a filter: one press shows only those objects, a second press all of them again. A count can carry a sum, such as the weight of all orders in that state. Both stay as they are while the rows are in another order. A state that no object has shows a zero, because "none is late" is an answer that people look for. The counts are the first thing read, since they answer whether anything is wrong at all. A list that seldom has more than ten rows has no counts, because the rows say it just as fast. Then come the rows, with what is wrong first.

A row begins with a mark for the kind, the name, and the state right after the name. An object that is well has only the dot. A name that is longer than its line goes on in the next one and is never cut, because two long names often differ at their end. Under the name stands one line that tells it from others. The recent time of the object follows as a heartbeat as wide as its column allows, then who is responsible, then numbers at the right. A page explains itself by its content and has no subtitle.

When there is little room, columns go in the order that each list declares. On a phone the main action goes to the end of the title's row, where the thumb is, and the search takes a row of its own. On a phone a row has the name and its most important number on the first line, and the heartbeat across the whole width on the second. A column is left out on a phone only when the list says so, because nobody sees that a value is missing. Its tick stands before the name, as on a desk. The heads of the columns that sort stay above the rows, with the tick for all rows at their beginning, and take a second line when one is too short. They stand in columns of one width, so that none goes into another line when Geist comes. Until 1.3.1 they were one line that is pushed sideways. In an application for loans the first and the last day of a loan then lay past the edge, and nothing said so. The first version had left ticks and heads out on a phone. In an application for loans, made for a trial, loans could then only be handed over one by one on a phone, and the decision was reopened. What this page makes harder is comparing objects by a fact that has no column.

**Object.** It takes the place of the list, and the list stays as it was underneath, with its search, its filter and its scroll position. A panel beside the list was the alternative. It leaves about half of the sheet for the object, and two heartbeats, six figures and a chart need more. Beacon had such panels and removed them in favour of pages (Beacon). At the head stand the way back and, at the other end of that line, the way to the object above and below in the list. Then come the mark, the name with its state and its code, and the actions. A line of facts follows. Then comes one panel that says how the object stands: the last two days, the last ninety days, and up to six figures, in one frame because they answer one question. An object that goes through steps, such as an order from the request to the delivery, has them as a row of bars under its facts, each with its word and the day on which it was reached. The chart follows, then parts, then history. The action that removes the object is in the menu after the others.

**Overview.** It answers what needs somebody. That list stands at the right behind a line, on a phone first. At the left are four numbers over one chart, and a press on a number draws how it came about. Two short rankings and a strip of present values close the page. No list that has its own page is repeated. Every line leads to where the thing can be seen to. A list that shows only its first entries says so in its last line, which leads to the others or shows them there. The agent that rebuilt a first product in Ledger had to add that line. Where one step answers it and can be taken back, such as ordering more of what runs out, that step stands at the end of the line as an icon.

**Form.** A dialog over the list that it adds to, so that the list is there again when the form closes, at the same place and with the new row in it. Names stand above their fields, and short fields share a row. The buttons stay in view at the foot. It bears about twelve fields in up to three groups. A longer form is composed like settings. When something typed would be lost, the dialog asks first.

**Settings.** The name of the subject at the left, then the names of the settings, then the fields, in three columns over the full width. The eye finds the subject in the first column without reading the rest. One button saves everything and stays in sight. It can be pressed only when something has changed.

**Sign-in.** A narrow sheet on the ground. There is no picture and no praise beside it, because everybody who sees it already uses the application.

**Public page.** The same bar, sheet and lines, with larger text and one column for names beside one for content. On a phone the parts of the page stand in a row under the bar, which scrolls sideways. It shows what the place measures, with the same components as inside.

**Document.** Instructions and reference stand beside many applications, and people look something up in them more often than they read them through (assumed). So the pages that belong together stand in a menu at the left and the headings of the page at the right, both in sight while the text is scrolled. The text has one column of at most 72 characters, because a longer line is hard to follow back. On a phone the menu is closed above the text, since the text is what somebody came for. A table with more than three columns turns into a list there, and each value carries the name of its column.

**Empty, no match, loading, error.** An empty list says what will be here. The action that adds the first one stays after the title and is not repeated in the middle. When a search finds nothing, the counts show zeros and one button brings everything back. While loading, title, actions and counts are already in their places and the rows are drawn as high as they will be. An error stands at the top of the page and says what failed, what was last known and offers one try.

## 4. Interaction

- What can be pressed gets a ground one step darker under the pointer, a link gets darker itself, and a button shrinks a little while it is pressed.
- A press anywhere in a row opens the object. The name is a link, so that it can be opened in another tab and read by a screen reader. A row that has no page of its own unfolds in place, or opens the dialog in which it is changed. Its name is a button then, so that the keyboard reaches it.
- The arrow keys go from name to name. On the page of an object `J` goes to the next one of the list and `K` to the one before. `/` goes to the search of the list, `⌘K` finds every page and object. `Escape` closes what lies on top.
- Actions for one row stand at its end as faint icons and darken when the row is pointed at. Actions for ticked rows come up in a bar over the end of the list, so that a tick moves nothing.
- With a mouse the value of a chart, a heartbeat or a band is seen while the pointer is over it. A tap shows the value there, and it stays until something else is pressed. A finger lies over what it touches, so the value can only be read when the finger is gone. A finger that is drawn along them reads one value after the other.
- Something that can be taken back is done at once, and a message offers to undo it. Something that cannot be taken back is asked about once. The question names the object, and the button repeats the verb.
- A form is checked when it is sent. The focus goes to the first field that is wrong, and from then on a message leaves as soon as its field is right. Nothing is called wrong while it is still being filled in.
- A form in a dialog begins with the focus in its first field. Any other dialog has it at first as a whole, so that its title is read. In the close button the focus opened the hint of that button, and the first press of `Escape` closed the hint and not the dialog.
- A button never appears where another one stood a moment before.

## 5. Type

One family, Geist, in seven sizes that each have a job: 12 for notes and the heads of columns, 13.5 for nearly everything, 15 for introductions, 17 for the title of a page, 20 for the name of an object, 24 for numbers, and one larger size for the first line of a public page. Within a list only two sizes occur, and rank comes from weight and lightness. All rows then have one height, and the eye goes down one edge.

13.5 pixels is smaller than the usual 14. At the width of a name column it cuts fewer names, and these texts are names and not sentences. A public page is for reading and uses 15 and 17.

There are three weights for text: 400, 500 for names, 560 for titles. Large numbers have 450, because 500 looks heavy at that size (taste). Numbers have figures of equal width wherever they stand above each other or change. Lines are 1.5 times as high as the text, and 1.65 times where sentences are read. Titles are set a little closer than the font comes, since it is drawn for small sizes. Geist Mono sets what is read letter by letter: codes, addresses, keys. Chinese and Japanese text uses the fonts of the system, which are drawn for small sizes. A browser breaks such text between any two signs. Titles and the names of columns are divided evenly over their lines there, so that no sign stands alone on the last one. Until Geist has come, Arial or a font with its measures stands in, scaled to the length that the words have in Geist, so that a line breaks at the same place before and after.

## 6. Colour

The grey has a trace of blue (hue 264), which lets it stand beside the blue of links without looking brown. Lines, edges and the ground under the pointer are one ink made thinner, between 3 and 34 per cent. They fit every surface that they lie on, in both modes, and a new surface needs no new lines.

A hue says one of three things. *State*: green, amber, red, blue for something under way. *Kind*: each kind of object has a hue of its own on its mark, 32 pixels at the start of a row, so that a long list has something to scan by. *Person*: a disc with a letter in the hue that belongs to the name. Marks and persons are pale and cover little, and red is not among their hues.

Blue is also what is chosen, what is a link and what has the focus. The main action is ink, nearly black in light and nearly white in dark. A coloured button would be stronger than a red dot, against the first principle.

A heartbeat has three colours of its own. The green is paler than that of the dot, because a list has several hundred bars, and in full green they would be stronger than a red dot. All bars have one height, since they are stretches of time and not amounts. When a stretch of time has no room at the full distance between its bars, they come closer, and only then the oldest ones are left out: a head that says "Last 48 hours" is wrong over 42 bars. Their state is told twice by colour: green, amber and red differ in lightness as much as in hue, and stay apart in grey and for people who do not see red or green.

Code has no hue. None of its words is a state, a kind or a person, and a page with coloured code beside a red dot has two things that call. Remarks are lighter, words of the language are heavier.

Dark is a second design with its own values. Surfaces get lighter the higher they lie, text is slightly less than white, and hues are lighter and less saturated. Six colours for charts are ordered so that neighbours stay apart with every kind of colour blindness. They are equally light, so every second part of a bar is hollow and can be told from the next in grey.

## 7. Space and density

A row is 46 pixels high with two lines of text. At 1440 by 900 that shows 14 objects under the counts. 40 pixels would show 16 and leave the two lines of one row as far apart as those of two rows. The head of a page is 58 pixels, the bar 50, a button 30, a field in a form 36.

The edge of a page is 24 pixels, and 16 in a narrow window. Titles, first columns, counts and panels all begin at it, so that a page has one left edge. The distances inside a part are written where they are used, and their exact numbers are taste. Making them values would suggest that they change together, and they do not.

On a touch screen buttons are 38 high, fields 44, and everything that is pressed is at least 34.

## 8. Shape, elevation and material

Corners follow the size of the part: 2 for a bar, 4 for a tick, 6, 8 for controls, 10 for panels, 12 for the sheet and menus, 14 for a dialog. A part inside another has the outer corner less the distance between them, so that both curves run side by side. The mark in the segmented control is the clearest case.

There are three levels. The sheet has a line around it and hardly a shadow. What lies over it for a moment (menu, popover, message, the bar for ticked rows) has a shadow and is slightly transparent, so that the list is felt underneath. A dialog has the largest shadow and dims everything else. Nothing on the sheet has a shadow, apart from buttons, whose half a pixel says that they can be pressed.

## 9. Icons and imagery

Icons are outlines from one set, 16 pixels, with one weight of line. They name the kind of an object, and they stand before a verb on a button. In the menu at the side they make it possible to fold the names away. The bar at the top has none.

There are no illustrations and no photographs. The picture of an object is its data. On the public page of the example it is the light of a year as 365 bars.

Where a running page is itself what is shown, it stands on a stage: a box whose size follows from the window and from nothing in it, with everything that changes it above or beside it. What is pressed then never moves away from the pointer.

## 10. Motion

Movement is used freely, and each one explains something. It takes about a third of a second, gives way to the next press at once, and does not happen for what is done with the keyboard, because a person who types is faster than any movement. What arrives starts fast and comes to rest slowly. What slides between two places starts gently. Only small things spring: a tick, a switch, a message.

| Movement | What it explains | Time |
| --- | --- | --- |
| A page comes from the side on which its function stands in the bar, or from above or below when it is in the same menu | Where it lies | 320 ms |
| The name in a row travels to the head of the object's page, and back | That it is the same object, and that the list is still there | 320 ms |
| Light or dark spreads as a circle from the button | What caused it | 620 ms |
| The mark behind what is chosen slides to the next | One of these, now another | 320 ms |
| Digits of a count roll | That the number has changed, and in which direction | the time of the digits |
| Rows come in one after the other, 16 ms apart | The order in which they are read | 320 ms |
| A chart is drawn from left to right, bars grow from their base | The direction of time, the measure from zero | 900 and 460 ms |
| The bar under the pointer stands up, its neighbours a little less | Which bar the words belong to | 200 ms |
| Menus and popovers grow from the button that opened them | Where they belong | 200 ms |
| A message springs up from the lower edge | That something new has come | 460 ms |
| A dot breathes while something is live, the rows of a list on its way shimmer, a busy button turns | That it goes on | 0.8 to 2 s, repeated |
| A row unfolds and pushes down what is below it | Whose details these are | 200 ms |
| A button shrinks to 96.5 per cent while it is pressed | That the press arrived | 140 ms |
| One page on a stage fades into the next | That the place is the same and what is in it has changed | 200 ms |

With less movement asked for, all of this changes at once. Direction is then told by the marked place in the frame and by the way back at the head of an object.

## 11. Words

Things have the names of the trade in which the application is used. A button is a verb, with its object where the page does not say it: "Pause", "Add experiment". A title is a name. An error says what happened, since when, and what can be done. A missing value is a dash and never a zero. Numbers have their unit, in a lighter ink. Nobody is praised, and nothing jokes. In the interface a sentence that explains the page is a sign that the page is not clear.

All words belong to the application, and Ledger has none of its own. The first product that was rebuilt in Ledger has a Chinese interface, in which the bar over ticked rows said "1 selected". Words that nobody sees were in English as well: the buttons of a number, the head of the calendar, the region of the messages. A component now asks for every word it needs, and the type checker names what is missing.

## 12. Accessibility commitments

Kept, and checked by a script on every screen in both modes:

- Text has at least 4.5:1 on every ground on which it stands, also under the pointer. The names of columns and fields have 6.3:1 in light and 8.5:1 in dark on the page. In dark mode the older formula rates grey text too well, so it is held to APCA as well: the first text has at least Lc 95 on the page there, the text beside it Lc 71, and names Lc 55.
- Everything that can be done with a pointer can be done with the keyboard. The focus is a blue ring with at least 5:1. What gets it is never behind a bar or a head that stays in the window.
- A state is a word as well as a colour. Where a list shows only the dot, the word is read aloud and shown when the dot is pointed at. A paused object has a ring where others have a dot, and its bars are lower.
- A heartbeat has a sentence that says how many stretches were bad. On the page of an object the arrow keys read it bar by bar.
- At 200 per cent and at 390 pixels nothing is cut off and nothing scrolls sideways, apart from the rows of the frame.

Exceptions, with their reasons:

- **The edge of a field** has 1.4:1 in light and 1.6:1 in dark, less than the 3:1 that WCAG asks of an edge that is needed to recognise a control. In Ledger the edge is not what makes a field known: its name stands above it in every case, a placeholder or a value stands in it, and it stands where fields stand. A form with twelve edges at 3:1 becomes a grid that is stronger than what is written in it. An edge gets stronger under the pointer and becomes a ring with the focus. For a person who asked the system for more contrast, every edge has at least 4.8:1.
- **The green and the amber dot** have 2.9:1 and 2.1:1 in light. A darker amber looks brown (taste). The word beside them says the same.
- **The bars of a heartbeat in which all was well** have 1.8:1 in light and 2.8:1 in dark. They are the calm ground on which the others stand out, and what they say is also in the state, in a number at the end of the row and in the sentence that is read aloud. The red bars have at least 5:1.

## 13. Known weaknesses and rejected alternatives

**What Ledger does badly.** It looks bare with fewer than ten objects. The two rows of the frame take 100 pixels of a phone. A document page has no search and does not mark the heading that is being read. Counts work for up to about eight states, and with more than six they are small on a phone. The bar at the top holds about eight functions before it needs another answer. The table draws all rows that it is given, so a list of more than a few hundred has to come in parts, with `Pagination`.

**What was changed from Beacon.**

| Beacon | Ledger | Why |
| --- | --- | --- |
| Sixteen sizes of text from 10.5 to 26 | Seven, the smallest 12 | Sizes half a pixel apart do not tell two things apart, and 10.5 is hard to read on an ordinary screen |
| Thirteen radii from 1 to 14, some of them only once | Seven, and inner corners follow outer ones | Corners one pixel apart look like mistakes, and curves inside each other did not run side by side |
| More than twenty durations | Six, and three for what repeats | Things that begin together should also end together |
| Names of columns and fields in dark at about Lc 46 by APCA | Lc 57 on the page | They are small and read often, and WCAG 2 rates grey text on dark too well |
| In the list of monitors a dot for everything that is not up, with its word when it is pointed at | A dot for what is well, a dot and a word for everything else | About one man in twelve has trouble with red and green, and a phone has no pointer |
| Paused differs from the rest by grey alone | Paused is a ring, with lower bars | Its form says it too |
| Buttons of a row appear when it is pointed at | They are always there, faintly | A new user learns that they exist without pointing at every row (assumed) |
| Columns are left out after the table has been measured | Each column says from which width it is shown | The first picture is already the right one, and the style sheet does it without a script |
| Every form is a dialog | Up to about twelve fields | A longer one scrolls inside a dialog that lies over a page that scrolls |
| Bars whose green, amber and red are partly of the same lightness | Three lightnesses as well as three hues | In grey, and for a person who does not see red, a bad hour looked like a good one in dark mode |
| Every heartbeat takes a stop of the Tab key | Only on the page of an object | In a list it is one more stop in each row |

**What was rejected.**

- *Navigation at the side with every page.* It is the usual frame of consoles and shows everything. It takes 200 pixels on every page, also on those that need the width, for entries that are not needed during the present task.
- *The main action at the right end of the head.* It is the convention. The distance to the title grows with the window, and the search is there.
- *Edges of fields at 3:1.* An earlier style of this project had them. In its form they were the darkest lines and the first thing one saw.
- *Compact rows as a setting.* A second height has to be designed and checked everywhere, and 46 pixels already show 14 rows.

**What would reopen a decision.** The frame, when an application has more than eight functions. The page for an object, when people go back and forth between neighbours more than they read one: the two buttons at its head take them there, but the list is not in sight. The faint row actions, when a list has more than two.

## 14. Decision index

| No. | Decision | From | In the source |
| --- | --- | --- | --- |
| 1 | Functions as words in the bar, pages of one function at the side | 3 | `recipes/frame.tsx` |
| 2 | One sheet, divided by lines, lists from edge to edge | 2 | `recipes/frame.css`, `components/table.css` |
| 3 | Main action after the title, search at the end of the row | 3 | `recipes/list-page.tsx` |
| 4 | Counts filter the list | 2 | `components/numbers.tsx` |
| 5 | State at the name, a word only when it is not well | 1, 2 | `components/state.tsx`, `components/table.tsx` |
| 6 | Heartbeat of one height, as wide as its column | 1, 2 | `components/heartbeat.tsx` |
| 7 | The object takes the place of the list, which stays | 3 | `recipes/frame.tsx`, `recipes/object-page.tsx` |
| 8 | One panel that says how an object stands | 1 | `components/record.tsx`, `components/numbers.tsx` |
| 9 | A form is a dialog over its list | 3 | `recipes/form-dialog.tsx` |
| 10 | The main action is ink | 1, 4 | `values/values.css` |
| 11 | Hue for state, kind and person | 4 | `lib/hue.ts`, `components/mark.tsx`, `components/person.tsx` |
| 12 | Lines and grounds from one thinned ink | 4 | `values/values.css` |
| 13 | Two sizes within a list, rank by weight and lightness | 2 | `values/values.css` |
| 14 | Rows of 46 pixels | 1, 2 | `values/values.css` |
| 15 | Edges of fields at 17 per cent of the ink | 1, exception in section 12 | `values/values.css` |
| 16 | Pages move in the direction in which they lie, the name travels | 3 | `lib/move.ts`, `lib/navigation.ts`, `values/motion.css` |
| 17 | Light and dark spread from the button | 3 | `lib/mode.ts`, `values/motion.css` |
| 18 | No subtitle, no explanation on a page | 2 | `recipes/list-page.tsx` |
| 19 | Counts, title and actions stay in place while a list loads | 3 | `components/numbers.tsx`, `recipes/states.tsx` |
| 20 | Geist, 13.5 pixels | taste, within what section 5 asks | `values/fonts.css` |
| 21 | A document has its neighbours at the left and its headings at the right, both in sight | 3 | `recipes/document-page.tsx` |
| 22 | Code has no hue | 1, 4 | `components/text.css` |
| 23 | A stage has a size that nothing on it changes | 3 | `components/stage.tsx`, `components/stage.css` |
| 24 | The way to the object above and below stands at the head of the page | 3 | `components/record.tsx`, `recipes/object-page.tsx` |
| 25 | The steps of an object are drawn with the bars of the heartbeat | 1 | `components/steps.tsx` |
| 26 | A name is never cut in a list | 2 | `components/table.css` |
| 27 | A long menu has parts with names | 2 | `recipes/frame.tsx` |
| 28 | The application gives every word, and the language of the page decides order, numbers and marks | taste, within what section 11 asks | `lib/language.ts` |
