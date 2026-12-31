# Docket: the reasons

Docket is a style for applications in which people take one matter after another and decide it. A matter is whatever waits for somebody: a stopped experiment, a flight to be cleared, a claim, a request.

Nobody was interviewed or watched for this version. What is said about people is marked: (assumed) when it is what the design supposes, (observed) when it can be seen in the public products or read in the public texts that section 13 lists. An assumption that turns out to be wrong reopens the decisions that rest on it.

## 1. Who it is for

People whose work comes to them as a row of matters, between a handful and a few dozen a day: who is on duty at a station, in a claims office, at a service desk, in a purchasing department (assumed). They come to the application when something waits, and leave it when nothing does (assumed). They work at a desk with a pointer and a keyboard, and as often on a phone while they stand or walk (assumed). Some of them read the screen from two metres away, because it hangs on a wall or stands across the table (assumed).

Their tasks, in this order (assumed):

1. **Take in one matter, decide it, and take the next.** This is most of the work. The question is what it is, how bad it is, and what the decision rests on.
2. **See what waits.** Before each matter and after it. The question is how many there are and which is the most pressing.
3. **Compare many.** A few times a week, when something is looked for or put in order.
4. **Add or change a matter.** Daily.
5. **Change a setting.** Rarely.

Choose another style for comparing hundreds of records by many columns, for reading long texts, and for work without a next matter, such as writing or drawing. Ledger, the other official style, is made for the first of these.

## 2. Principles

When two of them conflict, the lower number wins.

**1. One matter is large, and the rest waits small beside it.** A person decides one thing at a time, and what is decided on needs the room. So a page opens the most pressing matter by itself, an open matter takes two thirds of the window, and what waits is a narrow column. *Rules out*: a list that stays as wide as it was when something is opened from it, a page of equal parts, a dialog for looking at a thing. Ledger decides the opposite: there, a question about the list is answered in the list, and all its rows are even.

**2. Size says what matters.** The name of the open matter, its state and the number that the decision rests on are the largest things on the page. *Rules out*: importance told by a heavier weight or a darker ink at the same size, a small title over a large picture, and a page on which everything has the size of text.

**3. A state is a surface.** Whoever looks at the page from far away or for a second sees how things stand from the areas alone. *Rules out*: coloured words, coloured dots beside a name, a coloured edge, and colour on a surface that says no state.

**4. The answer is always at the same point.** Whoever decides forty times a day should find the button without looking. It is at the end of the bar at the foot, on every page, on a phone under the thumb. *Rules out*: a main action in the head, beside a title or inside a part of the page, and a second thing in the colour of the main action. Ledger puts the main action after the title and gives it the ink of the text.

A shop would choose the opposite of the first, because there people compare before they decide. A tool for writing would choose the opposite of the third, because there the surface belongs to the text.

## 3. Page composition

**Frame.** The functions stand in a column at the left edge, each a sign with its word below it and with the number of matters that wait. A bar runs along the foot. Column and bar are one dark surface in light and in dark, and hold everything that is the same on every page. The pages of a function are the words at the head of the page, all of them in the size of a title, the present one in full ink. They need no menu, and a title that is there anyway becomes the navigation. This holds up to about four pages with short names. Names that do not fit beside the title go on in a second line and are never broken. Pages that something else leads to, such as those of the account, have their names in the head and no sign in the column, because a sign there would say that work waits in them. On a phone the column becomes a row under the bar, within reach of the thumb. Each function in it is as wide as its longest word, and they share the room that is left. In parts of one width a long word went under the function beside it.

**Planes.** Everything on a page is a plane that touches the next one and ends where it begins. The planes fill the window, so that no ground is left over around them. There are no cards and no distances between parts. What was given up is the pause that empty room gives; the head of a page and the plane of the open matter provide it.

**List.** Rows are grouped by state. The slab of a group stands at the left as high as its rows, with the state as a word and the count as a large number, and stays in sight while its rows go by. A sum, such as the weight of all orders in the group, stands under the count. The groups stand in the order in which they need somebody. A state without a thing is a strip of one line with the count zero, because "none is late" is an answer that people look for. A strip takes 36 pixels, so that eight states fit. The rows share the height of the window: eighteen have 56 pixels each and scroll, six have as much as there is, up to 168 pixels, and their names are set larger. A short list then looks finished. The heads of the columns stand above, and a press on one puts the rows of each group in order. In a narrower window the columns that are read last go first, the others become narrower, and the name keeps its room. A name that is longer than its line goes on in the next one and is never cut, because two long names often differ at their end. The sign of the kind stands before the name and says the word when it is pointed at. On a phone the heads of the columns stay as buttons, with the tick for all rows before them. They go on in a second line when one is too short, because a button past the edge of the window is not found. All have one width, so that none goes into another line when Archivo comes. As wide as their words, one of them did. A column whose place on a phone nobody has decided stands under the name there, on a line that begins with its label. Until 2.0.0 it was left out. When the console of a real product was redone, nineteen values were gone at 390 pixels, and nothing said so. A row that is higher than it needs to be is seen at once, and a value that is missing is not. The search and the filters stand at the beginning of the bar at the foot. Under 1181 pixels the filters lie behind one button, which says how many are on. What this page makes harder is an order across all groups, for example all experiments by name. Searching does that job, and a question such as "which are the ten dearest" gets a `Ranking` on the first page. A list whose groups were broken up by an order across them was tried in a project: each row then has a slab of its own, the counts are lost, and the colours say nothing.

**Matter.** The list draws together to a column of 336 pixels, still grouped, and the matter takes the rest. Its head is the slab of its state, now as wide as the page, with the name in the largest size and up to five facts. A matter that goes through steps, such as an order from the request to the delivery, has them as a row of planes under its head: a step that is done has its day, and the present one is the widest and has the plane of its state. Under it comes what the decision rests on: up to six figures, then a chart, then planes in pairs about single questions. How many figures stand beside each other follows from the width of their place and not from that of the window, because they can also stand in one plane of a pair. The buttons are at the foot, beside the way to the next matter. On a phone the matter covers the list, and the way back is the first thing on it.

**Desk.** The first page is the most pressing matter, already open, with its answers at the foot. Beside it stands the column of what waits, each with the one number that says how pressing it is. A press on one of them changes the matter and not the page. How things go besides stands under it, smaller: courses of the day, two rankings, who is in the field. When nothing waits, the plane of the matter says so. Without evidence the words of a matter begin at the left edge as everywhere. Where no matter has facts or evidence, their plane is as high as its words and no higher. In the first product that was rebuilt in Docket, a short name stood in the right half of a red plane that was otherwise empty.

**Form.** It opens where a matter would be, because it is a matter with blanks. The name is filled in at the size in which it will be read. The other fields stand in bands: the name of the part on one plane, its fields on the next. The buttons are where they always are.

**Settings.** The same bands. One button saves everything. It can be pressed when something has changed, and says "Saved" when nothing has.

**A page about one thing**, such as the weather. One or two numbers fill the upper half in the largest size, with the word under which they are known. Charts and further figures follow.

**Sign-in.** The name of the place on two thirds of the window, with a picture made from planes, and the fields on the last third. The button is at the foot, as inside.

**Public page.** The same picture at the full width, with the name as wide as the window. It takes at most three quarters of the window, so that the first part can be seen to follow. The parts are planes with large titles. The name and the picture are the example's own. The recipe gives the place for them.

**Empty, no match, loading, error.** The sign of what is missing is drawn so large that the plane cuts it off, in a tone just beside that of the ground, and one large sentence stands on it. An error does the same on the plane of what is wrong, and has its button there. In a part of a page the words have the size of a number and the sign is whole, because the empty part must not be louder than the parts beside it that have something to say. While a list is loading, title, foot and rows have their places already.

## 4. Interaction

- A press anywhere in a row opens it. The name is a link, so that it can be opened in another tab and read by a screen reader. A row without an address of its own is open at `?open=`, so that it can be sent to somebody. A thing that is only changed in a dialog has no address. Its name is a button then, so that the keyboard reaches it.
- `J` goes to the next matter and `K` to the one before, in the order of the list. They do nothing while something is typed. An answer can move the open matter to another group. The next one is still the one that followed it, so that a person can go through a group and decide each of its matters.
- A press on the head of a group folds the others to strips of one line. They keep their word and their count, and a press on a strip opens that group in place of the first. Nothing disappears.
- `/` goes to the search of a list, `⌘K` finds every page and matter, `Escape` closes what lies on top.
- When a matter opens, the focus goes to its name. When it closes, the focus returns to its row.
- Ticked rows put a bar in the place of the bar at the foot, with what can be done to all of them. The answer is again at its end. This is also the way to act on one row without opening it, on a desk and on a phone, so a row needs no buttons.
- With a mouse the value of a chart or a silhouette is seen while the pointer is over it. A tap shows the value there, and it stays until something else is pressed. A finger lies over what it touches, so the value can only be read when the finger is gone. A finger that is drawn along a chart reads one value after the other.
- On a phone the search takes the place of the answers while somebody types. The button of the filters stands before it and stays where it is, so that both can be used together.
- What can be taken back is done at once, and a message above the foot offers to undo it. What cannot be taken back is asked about once. The question rises from the foot. The button that keeps everything stands where the hand already is, and the one that goes on is beside it, so that a second press by mistake does no harm.
- A form in a dialog begins with the focus in its first field. Any other dialog has it at first as a whole, so that its title is read. In the close button the focus opened the hint of that button, and the first press of `Escape` closed the hint and not the dialog.
- A form is checked when it is sent. The focus goes to the first field that is wrong, and a field that is wrong is a plane of that state.
- The whole height of a control is one target. Nothing that is pressed is lower than 34 pixels, and what stands in the foot has 44. Where the answers have no room beside each other on a phone, or beside the place in the list in a wider window, the others stand in a row over the main one, which keeps its corner.

## 5. Type

One family, Archivo, because it exists in every width between 62 and 125 per cent in one file. The letters become narrower as they become larger: 98 per cent for text, 82 for names, 67 for everything from 32 pixels on. A long name can then be large without being cut, and the page has the contrast of two families while every letter has the same bones. A code is set at 112 per cent with a little room between the letters, because it is read letter by letter. That takes the place of a monospaced family.

| Size | For |
| --- | --- |
| 13 | Names of fields, times, notes |
| 15 | What is read in lines, words on buttons |
| 20 | Names in a list |
| 32 | A number that is evidence, the title of a part |
| 56, on a phone 40 | The title of a page, the count of a group |
| 44 to 88 with the window | The name of the open matter |
| 68 and more with the window | One word or number that fills a plane |

Each step is at least a third larger than the one before, so that two of them are never mistaken for each other. There are three weights: 470 for reading, 650 for names and buttons, 780 for what is large. 470 in place of 400 keeps the strokes of small text as dark as those of the names beside it (taste). Numbers have figures of equal width wherever they stand above each other or change.

Until Archivo has come, Arial or a font with its measures stands in, scaled for each of these widths and weights to the length that the words have in Archivo. A name then breaks at the same place before and after. In a font without that scaling the names were longer, one more of them had two lines, and the page under it moved by up to 59 pixels on a phone. Spaces, digits and the minus sign have a scale of their own, because they are wider or narrower in Archivo than its letters are. A width that text is to have is written in `em`. In `ch` it would be measured by the zero of the font and change with it.

Archivo has no Chinese, Japanese or Korean. These come from the system and cannot become narrower, so a page in Chinese keeps the sizes and loses the change of width. A browser breaks such text between any two signs, and at these sizes a name of four signs often broke. The names of pages, tabs and things therefore stay whole as long as they fit into a line, and a longer one is divided evenly.

## 6. Colour

The surfaces are one blue-green hue (197) in five tones: frame, waiting, matter, evidence, second tone of the evidence. The hue is there because a neutral grey beside orange and yellow looks dirty (taste). The tones say how near a thing is to the decision: in light, what waits is darker and the open matter is lightest. In dark the order is the same by contrast, with the matter in the middle and the evidence lighter.

A hue says a state, or one course of a chart, and nothing else. Kinds have a sign without a hue, and persons have letters on a plain square. The five states are planes with one ink on them:

| State | In light | In dark |
| --- | --- | --- |
| wrong now | orange-red with dark ink | red with white ink |
| needs somebody soon | amber | brown amber |
| well | blue-green | deep blue-green |
| under way | sky blue | blue |
| none of these | the grey of the surfaces | the same |

In dark the planes are darker and carry white ink. A plane as bright as in light would be the brightest thing in a dark room, for a state that may be "well".

What is pressed or filled in has a ground of its own on every plane. On the light planes, and on the dark surfaces of a page, that ground moves towards the ink a little, as a shade in light and as a light in dark, and enough contrast is left. The planes of the states in dark and what lies over a dark page are of middle lightness. A lighter ground there took the white ink from 4.8:1 down to 3.7:1, and to 3.0:1 under the pointer. So the ground is darker than the plane there, and the ink on it gains contrast. What lies over a page in light is as dark as the frame, and there a lighter ground leaves enough.

"Well" is a plane like the others, although it needs nobody. It is close to the hue of the surfaces, so that it steps back behind orange and amber, and its area shows how much of the whole is well.

The main action is a yellow-green (111) that occurs nowhere else: no state, chart, picture or mark has it. It stands on the dark frame in both modes at 10:1 and more, so that it is the first thing found at the foot. The ring of the focus on dark planes has nearly the same yellow, because it too says where the next press goes.

Charts have six courses of their own. The first is a dark blue-green in light and a light one in dark. The shape of an amount is filled and has no outline. A line is 3.5 pixels thick, because a thinner one is lost beside filled planes. The first three courses have three lightnesses, so that they stay apart in grey.

## 7. Space and density

A row is 56 pixels high with two lines of 20 and 13. At 1440 by 900 that shows 13 of 18 experiments, and all of a list with up to 13. Ledger shows 14 with rows of 46, under a strip of counts that Docket does not need. The bar at the foot is 72, the column of functions 88, a control 44 and inside a row or a head 34.

From the edge of a plane to what stands on it are 32 pixels, 18 on a phone. All planes on one page share this edge, so that names, titles and charts begin on one line. The distances inside a part are written where they are used, and their exact numbers are taste.

A small table inside a plane, `Lines`, has its columns beside each other as long as its words have room. How much they need depends on the words, so the table measures it. Without the room every line becomes its name with the values under it, each after the name of its column. A table that is pushed sideways was the alternative. It hides the last column, and that is often the amount or the date (assumed).

## 8. Shape, elevation and material

Two shapes tell two things apart. What is pressed or filled in has round ends, and nothing else is round. A plane, a state, a person, a tick box and a menu are square. Whoever knows the rule sees what can be pressed without pointing at it.

There is one level. Nothing has a shadow, a line around it or a transparent ground. What lies over the page for a moment is told apart by its tone: it is dark in light mode, and lighter than everything else in dark mode. A dialog also covers the rest of the page with a plane that lets it be seen faintly.

A tick box that is empty is a ring of ink, because a square of a neighbouring tone could be taken for a mark.

## 9. Icons and imagery

Signs are solid, from one set, because an outline of one pixel is lost between large planes. They stand with their word: in the column of functions, in a menu, before the name of a kind. A button with a word has no sign. A link inside a page is underlined in a thin tone and in full ink under the pointer, because it has no ground that a second tone could run through. A few signs that are lines by nature, such as the magnifying glass and the cross, are drawn with heavy lines.

Drawn larger than the plane that holds it, a sign is the picture of a page that has nothing to show. There are no other illustrations and no photographs.

The recent time of a thing is a silhouette: a solid shape from which the missing hours are cut from above. In a list it is as high as the text beside it, on a matter it is as wide as its plane.

## 10. Motion

What moves is a plane or something that comes up from behind the edge of one. A plane starts and stops slowly, as something heavy does. What answers a press starts at once. A second press ends a movement and is followed.

| Movement | What it explains | Time |
| --- | --- | --- |
| The matter crosses the list from the right while the list draws together to its column | That the list is still there, and where | 480 ms |
| On the way back the matter leaves to the right and the list widens | The same, the other way round | 480 ms |
| The next matter pushes the last one out upwards, the one before pushes it down | The direction of the list | 480 ms |
| Another function covers the page from below when it stands further down in the column, from above when it stands further up | Where it lies | 480 ms |
| Another page of the same function covers the page from the side on which its word stands | Where it lies | 480 ms |
| The new state crosses the slab of the old one from the side of the answer | What the answer has changed | 480 ms |
| The slabs of a list stretch from the left, one after the other, 38 ms apart | The order of the groups | 480 ms |
| A number comes up from behind the edge of its line, a changed one in place of the old | That it is new | 260 ms |
| A name comes up in the same way in the head of a matter | That this is another matter | 480 ms |
| The shapes of a chart grow from their base, a silhouette is drawn from its first hour | The measure from zero, the direction of time | 480 ms |
| A chosen range or course slides to its place and the others give way | One of these, now another | 260 and 480 ms |
| A second tone runs through a control from its beginning when it is pointed at | That this can be pressed, and how far it reaches | 260 ms |
| A menu falls a few pixels from its button; a question and a dialog rise from the foot | Where they belong | 260 ms |
| Light or dark comes down over the whole window like a blind | That everything changes and nothing moves | 480 ms |
| A tone goes to and fro on what is on its way, a busy button fills again and again | That it goes on | 1.4 s, repeated |
| On the public page of the example the sun rises over the ice once | Nothing. It is the picture of that page | 900 ms |

With less movement asked for, all of this changes at once.

## 11. Words

A matter says what happened and since when, in one short sentence: "No power since 06:12". A title is a name. A button is a verb, with its object where the page does not say it. A state is one word, or two when one is not enough. A missing value is a dash and never a zero. Units are smaller than their number. Nobody is praised, and nothing jokes.

The large sentence of an empty page is a statement: "No samples". The sentence under it says what will be there.

All words belong to the application, and Docket has none of its own. The first product that was rebuilt in Docket has an interface in two languages, and words that nobody sees stayed in English: the buttons of a number, the head of the calendar, the region of the messages. A component now asks for every word it needs, and the type checker names what is missing.

## 12. Accessibility commitments

Kept, and checked by a script on every screen in both modes:

- Text has at least 4.5:1 on every ground on which it stands, also under the pointer and on the planes of states. The lowest is 4.6:1, of what is read second on red in light, under the pointer. A test computes it for every ink on every plane, with everything that can lie between them. The names of the other pages beside a title have less, 3.1:1 in light and 4.4:1 in dark. They are set in 56 pixels, and in 40 on a phone, and WCAG asks 3:1 at such a size. The placeholder of the name in a form has 4.9:1 and 7.2:1. Names of fields have 8.3:1 in light and 9.8:1 in dark on the plane of a matter.
- A state has its word on its plane, on every page and at every size. Where only the plane is left, in the column of the desk, the sentence beside it has to let the state be understood: "Due back 10 days ago" on the plane of what is late.
- Everything that can be done with a pointer can be done with the keyboard. The focus is a ring of 3 pixels in the ink of the frame on light planes (12:1), in yellow on dark ones (12.6:1), and in the ink of the state on the plane of a state. Where a control touches another plane or the edge of what scrolls, the ring lies inside of it.
- What gets the focus is never behind a bar that stays in the window. The window scrolls until it stands beside the bar.
- What is pressed has at least 34 pixels, in the foot 44.
- At 200 per cent and at 390 pixels nothing is cut off and nothing scrolls sideways.
- Someone who asks the system for more contrast gets a line of ink around every field. It is the only line in the style.

Exceptions, with their reasons:

- **Planes that touch** differ by 1.1:1 to 1.4:1, and a field differs from its plane by 1.2:1 in light and 1.4:1 in dark. WCAG asks for 3:1 where an edge is needed to recognise a control. A field in Docket is known by its name above it, by its round ends and by its value or placeholder. Planes at 3:1 beside each other would be black and white stripes, and the planes of the states would no longer stand out. For planes that carry no control nothing depends on the edge: titles, position and reading order say the same.
- **The planes of amber and "well"** have 1.6:1 to 1.7:1 against the plane of a matter in light. Their word is on them in 9.6:1 and more.

## 13. Known weaknesses and rejected alternatives

**What Docket does badly.** A list keeps an order inside its groups. An application that needed one across all of them got many slabs of one row each, and that was its weakest page. A table with more than six columns has no room beside the slabs. The large planes of colour are tiring for somebody who looks at them for eight hours (assumed), and a page on which four states are present is loud. More than about four pages in one function do not fit in the head. Long names go down to the next smaller size, so that two matters can have titles of different height. Chinese text has less contrast between large and small, because its letters keep their width. There is no page for reading a document.

**What was studied.** Public sites, help pages and texts about them. No code, asset or value was taken.

| Studied | What it decides | What Docket does with it |
| --- | --- | --- |
| Linear, the triage view and its documentation, <https://linear.app/docs/triage> | New issues wait in one place. They are taken one by one and answered with a single key | One matter at a time, answers at a fixed place, keys for the next one. Docket opens the first one by itself |
| The signs of Schiphol airport, by Benno Wissing in 1967 and by Mijksenaar since, <https://www.mijksenaar.com/project/schiphol-airport/> and <https://wimcrouwelinstituut.nl/en/research/designing-for-everyone> | Colour says which category of information a sign belongs to. Large type, solid pictograms, few words, no decoration | A hue for the category of state and one that is only for the answer, solid signs with words, surfaces that touch |
| Flighty, <https://flighty.com> | A flight is one row whose largest item is the time that is left | The desk's column begins with the number that says how pressing a matter is |
| Gmail's automatic advance, <https://gmail.googleblog.com/2010/10/new-in-labs-auto-advance-to-next.html> | After an answer the next conversation can open by itself, so that nobody has to go back to the list | The next matter is one key or press away, in the order of the list |

**What was rejected.**

- *Opening the next matter automatically after an answer.* It saves a press. It also takes away the page on which the person sees that the answer had an effect, and an answer can be a mistake. The new state crosses the head of the matter, and the way to the next is beside it.
- *The bar with the answers beside the name of the matter.* The distance from the name to the button is shorter. The place then changes with the length of the name and with the page.
- *Cards for the matters that wait.* Each would need an edge and a distance, and fewer would fit.
- *Coloured signs for kinds.* Ledger has them. The example has nine fields of science, and nine more hues beside five states can be taken for states.
- *A wide list beside a narrow matter.* It is the usual form of a preview. It leaves the thing that is decided the smaller part.
- *A second family for large type.* A name in the list and the same name in the head would then have letters of two designs, and look like two things.

**What would reopen a decision.** The slabs, when a list has more than eight states. The first version allowed six groups and asked that further states be put together. Two applications had seven and eight, and the agents changed the list for them, so it was reopened: groups without a thing became strips. The large planes, when people have it open all day and say that it tires them. The column at the side, when most matters are decided on a phone.

## 14. Decision index

| No. | Decision | From | In the source |
| --- | --- | --- | --- |
| 1 | The list draws together, the matter takes the rest | 1 | `recipes/list-page.tsx`, `recipes/matter-page.tsx`, `values/motion.css` |
| 2 | The first page is the most pressing matter, already open | 1 | `recipes/desk-page.tsx` |
| 3 | Functions at the left edge, pages as titles in the head | 1, 2 | `recipes/frame.tsx` |
| 4 | Everything that acts is in the bar at the foot, the answer at its end | 4 | `components/foot.tsx` |
| 5 | A state is a plane with its word | 3 | `components/slab.tsx`, `components/state.tsx`, `values/planes.css` |
| 6 | Rows are grouped by state under a slab with the count and the sum. A state without a thing is a strip | 2, 3 | `components/list.tsx` |
| 7 | A press on a count folds the other groups | 1 | `components/list.tsx` |
| 8 | Rows share the height of the window | 2 | `components/list.css` |
| 9 | Planes touch, without lines, shadows and distances | 3 | `components/plane.tsx`, `values/values.css` |
| 10 | Seven sizes, letters narrower as they grow | 2 | `values/values.css` |
| 11 | One yellow-green for the main action only | 4 | `values/values.css` |
| 12 | A hue says a state or a course of a chart | 3 | `values/values.css`, `components/mark.tsx`, `components/person.tsx` |
| 13 | Round ends for what is pressed, square for the rest | 3 | `components/button.css`, `components/field.css` |
| 14 | Recent time as a silhouette with pieces cut out | 2 | `components/silhouette.tsx` |
| 15 | A form is a matter with blanks | 1 | `recipes/form-page.tsx` |
| 16 | A question rises from the foot, with the safe button under the hand | 4 | `components/dialog.tsx` |
| 17 | `J` and `K` for the next and the last matter | 1 | `components/foot.tsx` |
| 18 | Planes cross, stretch and push | 1, 4 | `lib/move.ts`, `lib/route.ts`, `values/motion.css` |
| 19 | One large sign and one sentence where there is nothing | 2 | `components/empty.tsx`, `recipes/states.tsx` |
| 20 | Archivo, the hue 197, weight 470 for reading | taste, within what sections 5 and 6 ask | `values/fonts.css`, `values/values.css` |
| 21 | The steps of a matter are planes, the present one the widest | 3 | `components/steps.tsx` |
| 22 | A name is never cut in a list | 2 | `components/list.css` |
| 23 | In dark, what is pressed on the plane of a state or over a page is darker than it | 3 | `values/values.css`, `values/planes.css` |
| 24 | The application gives every word, and the language of the page decides order, numbers and marks | taste, within what section 11 asks | `lib/language.ts` |
