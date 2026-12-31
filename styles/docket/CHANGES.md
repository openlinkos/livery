# Changes of Docket

## 2.0.4, 30 December 2026

A project that uses 2.0.3 changes nothing in its pages. On a phone the functions in the row under the foot stand a few pixels further left or right than before.

Corrected:

- On a phone the name of a function is not covered by the function beside it. Each one is as wide as its longest word, and they share the room that is left. Before, all had the same width. With seven functions in a window of 360 pixels that was 51 pixels, and "Monitoring" needs 56.
- The ring of the focus on a button in a field that is wrong, such as the one that shows a password, has the ink of a state. In a dialog in light it was yellow on orange, with 2.2:1. Now it has 6.8:1.

## 2.0.3, 30 December 2026

A project that uses 2.0.2 changes nothing in its pages. Docket looks as before.

Corrected:

- A `Silhouette` goes on saying what a column stands for when the mouse is pressed on it. The words went away with the press and came back only when the mouse moved.

## 2.0.2, 29 December 2026

A project that uses 2.0.1 changes nothing in its pages for them to work. Then give `required` to every `Field` that has to be filled in, and take away what the page did for it itself:

```tsx
// before
<Field label="Name" error={sent && !name.trim() ? "Enter a name." : undefined}>
// now
<Field label="Name" required="Enter a name.">
```

New:

- `Field` takes `required`, the sentence that it says when the form is sent without it. Its control is marked for a screen reader. `FormPage`, `Dialog`, `SettingsPage` and `SignInPage` call `onSubmit` or `onSave` only when every such field is filled in. The first empty one gets the focus. Rule 8 says so.

Until now a page had to do all of this itself, and nothing here said that a field can be marked. When a real product changed its style, a hundred fields lost the mark that a screen reader reads. Some could be sent empty: `required` stood on the `PasswordField`, and the browser does not check a form in a dialog here.

A `DateField` and a `FileField` are buttons, which cannot carry that mark. The form is held for them as well.

## 2.0.1, 28 December 2026

A project that uses 2.0.0 changes nothing in its pages for them to work. Its lists look different on a phone: a column without `phone` was left out there, and is shown now. Look at each `List` at 390 pixels:

- A column without `phone` stands under the name, on a line that begins with its label. Leave it so when the value is nowhere else.
- When the page that the row opens has the value, `phone: "no"` leaves the column out as before.
- A column with `phone: "no"` is still left out. Check that the page that its row opens has the value, and take `phone` away where it has not.

Corrected:

- A `List` loses no value on a phone by itself. In a real product nineteen of them were gone at 390 pixels. Rule 15 says where each column stands there and when it may be left out.
- `Figures` stand in rows by the width of their place and not by that of the window. In a plane of half the page three of them had too little room in windows of up to 1260 pixels, and lay over each other at 1000. A long number takes room from the ones beside it, and where three or two have no room, each has a row of its own. Numbers of more than six letters, such as 1,284,000, get one earlier.
- The answers in the bar at the foot do not cover the place in the list. They did in windows from 761 to about 880 pixels. Those without room beside it take a second row over the main action, as on a phone.
- A long name of a `Person` and the note under it go on in the next line. The name went past the window on a phone and into the next column of a `List`, and the note was cut off. In a narrow window a name in a `List` can take two lines now.
- Two controls in one `Field` are read aloud with their own names, when they have some: `aria-label` of `TextField` and `PasswordField`, `label` of `Select`, `RadioGroup` and `SegmentedControl`. Both had the name of the field. Rule 8 says when to give one.
- In `Lines` whose values stand under the name, the last one begins at the left edge as the others do.

## 2.0.0, 28 December 2026

A project that uses 1.2.2 changes its pages at the places below. A page in English looks as before, apart from the first page and the empty parts under "Look". The console of a real product was redone in Docket, with an interface in Chinese and English and a router of its own. What it lacked is here.

To change in the pages, where the type checker names each place:

- Docket has no words of its own any more. Where a component said something in English when the project gave it nothing, it now asks for the words: `closeLabel` of `Dialog`, `closeLabel` and `label` of `Toasts`, `steps` of `NumberField`, `locale` of `DateField`, for which `react-day-picker/locale` has `enGB`, `enUS` and others.
- `words` of `BulkBar` is a function that writes the whole phrase: `words={(count) => `${count} selected`}` in place of `words="selected"`.
- `Turn` takes `words` in place of `of`: `words={(place, all) => `${place} of ${all}`}`. In the `words` of a `DeskPage` it is `place`, also in place of `of`.
- Set `lang` on `<html>` to the language of the interface. The order of names, the form of numbers and the marks between words follow it. The order of names followed the browser before.

New parts:

- `go` of `connect` can return a promise, as `router.navigate` of React Router and of TanStack Router does. Planes then cross and the focus goes along as with a router that draws at once. `movesItself: true` leaves the movement to the router. When the router stays where it is, nothing moves.
- `Link` takes `target="_blank"`. It leaves an address with its protocol to the browser, and so do `Button` and `BackLink`.
- `List`, `RowName`, `Queue` and the rows of `Lines` take `onOpen` for a thing without an address, such as a rule that is changed in a dialog. The whole row can be pressed, the name is a button, and the arrow keys of a `List` go over it. `to` can give no address for a single row.
- A function of the `Frame` takes `unlisted` when something else leads to it, such as the account.
- `Lines` takes `unfolded` and `onUnfold`, so that the page can keep in its address which lines are unfolded.
- `CommandPalette` takes `onType`, for entries that a server finds.
- Rules 2, 11, 27 and 37, and "Set up", have changed with these parts.

Look:

- An `Empty` inside a `Plane` or a `Band` has the size of a part and not that of a page: 180 pixels, a sentence of 32 pixels, and a sign that is seen whole.
- On the first page a matter without evidence has its words at the left edge. They stood in the right half when it had no facts either. Where no matter has facts or evidence, the plane is as high as its words.

Corrected:

- Names of pages, of tabs and of things in Chinese, Japanese and Korean stay whole and go on in a second line as a whole. They broke between any two signs in a narrow window. Titles that take two lines are divided evenly.
- On a phone four and more answers in the bar at the foot take a second row over the main action. They went past the window.
- On a phone a `List` with ticks and without a column that sorts keeps its head. It was gone, and with it the tick for all rows.
- A dialog without a form closes with one press of `Escape`. When it had been opened with the keyboard, the first press closed only the hint of the close button. A form in a dialog begins in its first field.
- A `Large` or a `Poster` in Chinese counts a sign as two letters, so that it keeps to its plane.
- A screen reader hears the values of a chart with the marks of the language, and the field for files by the name of its action.

## 1.2.2, 27 December 2026

A project that uses 1.2.1 changes nothing in its pages. On a phone the names of the columns look a little different.

Corrected, after `livery check` had begun to measure the ring of the focus and what is under the pointer on every ground, and to look at a page before and after its font comes:

- The ring of the focus on the present function is that of the page, whose plane it has. It was the yellow of the frame, with 1.1:1 in light.
- The rings of the sign at the top of the frame and of the link that skips the functions lie inside of them. They fell on the planes beside, where a part of them could not be seen.
- The rings of a state in `Counts`, of a row in a `Ranking`, of the name on the first page and of a name in the menu of a public page are seen whole. They were cut off, or the next plane covered a part.
- The chosen day of a calendar keeps its plane under the pointer. It had 1.5:1.
- In dark, a button in the field for files or in a row of a list is darker than its ground, and darker still under the pointer. It was lighter, and its word had 4.0:1 under the pointer.
- While a file is held over the field for files, the words in it have the ink of a state.
- On a phone the names of the columns that sort a `List` or `Lines` stand in columns of one width, and a long name goes on in a second line inside its button. They were as wide as their words, so that "Weight" went into another line when Archivo came. The names begin over those of the rows, and the tick stands before them.
- The font that stands in until Archivo has come has its spaces, digits and minus sign as wide as those of Archivo in every width that Docket uses.
- A `Large` of up to eight letters, such as "21 Dec", is one line at every width. Between 768 and 1100 pixels it could be two.

## 1.2.1, 27 December 2026

A project that uses 1.2.0 changes nothing in its pages.

Corrected, after the example had got longer units, names and numbers:

- The head of the open amount in `Courses` goes on in a second line when it has no room for all of it. With `before` the names of the parts were cut off, also at 1440 pixels.
- In a `List` the name of a column that is wider than the column breaks into two lines. It ran into the name beside it.
- On a phone all names of the columns that sort a `List` are seen, on two lines when one is too short. The last ones lay past the edge of the window, and nothing said so.
- The number of a `Poster` and of `PublicFigures` is drawn smaller when it is long, so that all of it is seen. A number of seven digits went past its plane.
- A long unit in `Figures`, `Large`, `Poster` and `PublicFigures` stands under its number and breaks into lines. Words in place of a number, such as "Over a year", break as well.
- The closed planes of `Courses` are never narrower than their number and the longest word of their name.
- The bar of a `Meter` ends at the whole when the amount is larger.
- The font that stands in until Archivo has come has digits as wide as those of Archivo. The unit beside a large number moved by up to 60 pixels when the real digits came.

## 1.2.0, 27 December 2026

A project that uses 1.1.0 changes nothing in its pages.

New parts:

- A line of `Lines` that leads somewhere is opened by a press anywhere in it. With `more` a button before the name unfolds the rest of a line under it.
- A column of a `Silhouette` takes `words`, such as its hour and its amount. They are shown when it is pointed at or tapped, by the new `TooltipOver`.
- `Queue` can do without `to` and `current`, and `to` can give nothing for a single row. Such a row is only read.
- `account` of the `Frame` takes a `label`, the name of its button for a screen reader.
- Rule 38 says what a list without states is grouped by, and rule 16 how a history of weeks is drawn.

Look, in a project that uses 1.1.0:

- `Lines` measures whether its columns have room beside each other. Where they have none, the values stand under the name, each after the name of its column. Four columns of long words went past a phone before.
- The head of a form is the plane of a state, so that its field and its placeholder have the contrast that such a plane gives.

Corrected, after `livery check` had opened every page and every state of the example:

- In dark, text had 3.0:1 to 4.4:1 on the plane of a state and on what lies over a page, when it stood on something that is pressed, filled in or pointed at. What is pressed there is now darker than its plane, and it was lighter before. Red is a little darker in dark and a little lighter in light. `--state-press` and `--state-press-2` are new, and `--on-state-2` and `--text-3` are stronger.
- The count beside the name of another page had 3.1:1. It has the ink of what is read second now.
- What gets the focus from the keyboard stops over the bar at the foot, over the row of functions on a phone, under the bar at the top of a phone and under the head of a group in the queue. It could lie behind them.
- Until Archivo has come, a font of the system stands in for it, scaled to the same width. A name that broke into two lines in the other font moved the whole page before.
- A chart could keep its place as wide as it had been drawn, so that a page scrolled sideways after the window had become narrower.

Corrected, found by hand on a touch screen:

- A tap on a chart or a `Silhouette` shows the value there, until something else is pressed. A finger leaves the drawing with every tap, and the value was gone at once.

Corrected, found in pictures and with a search for words that leave their plane:

- A unit that has no room beside its number stands under it, in `Figures`, in the courses of the desk and in the figures of a public page. The next plane covered the end of it.
- A step of `Steps` is not narrower than its longest word. With many steps the names were cut between 960 and 1160 pixels.
- A matter or a form that has no `Queue` beside it has all of the page. It stood in the column of the list.

## 1.1.0, 27 December 2026

New parts. A project that uses 1.0.0 changes nothing in its pages, but its lists look different where a state has no thing:

- `List` shows every group that it is given. One without a thing is a strip with the count zero. A project that wants it gone leaves the group out. Eight states fit, where six did before.
- A group takes a `sum`, such as the weight of its things. It stands under the count, also when the list is in another order.
- `RowName` takes a `mark` for the kind.
- `Counts` shows a state with the count zero.
- `Steps` shows the way of a matter from its first step to its last. Rule 35 is about it.
- `Lines` takes a `total` as its last line.
- `Frame` takes a `count` for each page of a function, beside the one of the function.
- A fact in the `strip` of a `DeskPage` can lead to an address (`to`).
- A command of the `CommandPalette` can be found by further words (`words`).
- `onSubmit` of a `FormPage` can wait for a server.
- `Missing` is the page for an address that leads to no matter. `Empty` takes `whole`, when its title is that of the page.
- Rules 35 to 37. Rule 11 allows eight states.

Corrected:

- A long name goes on in the next line of a list. It was cut off.
- On a phone a list has the names of its columns, which sort it, and the tick for all rows.
- On a phone the filters could not be reached while the search had something in it. Their button stands before the search now, and stays.
- The word of a radio button and what stands in it can be pressed.
- A dialog on a public page takes the whole width. It left room for a column that such a page does not have.
- A press on the chosen day in the calendar of a `DateField` closes it. It took the day away and left the calendar open.
- Where the browser does not let the page write to the clipboard, `Copy` selects what is to be copied.

## 1.0.0, 26 December 2026

The first version, made to version 1 of the Livery style specification.
