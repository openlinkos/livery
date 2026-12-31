# The livery command

It brings a style into a project, says how the parts of it are used, and checks and compares the pages that were built with it. The site serves it as one file without dependencies, `livery.mjs`, which needs Node 22. In a project it is `.livery/livery.mjs`. In a clone of this repository `node cli/bin/livery.js` runs the source, with the styles of the clone, and needs Node 24.

| Command | What it does |
| --- | --- |
| `livery list` | Lists the styles, with one line about each |
| `livery use <style> [--to <folder>]` | Copies the style into the project and prints what to do next. Run it in the folder with the `package.json` of the interface. It finds out by itself whether the project is new, has an interface, or has another style. When the settings of TypeScript are too old for the style, it prints the line that has to change. In a project that has this style already it writes the command and the skills anew and leaves the style, the pages and the record as they are. It then prints how to go on: `livery update` when the site has a newer version of the style, and `livery check` and `livery compare` when a change of style was begun |
| `livery guide [<topic>]` | Prints how a recipe, a component or a value is used, from the copy in the project. `start`, `rules`, `values`, `checks` and `states` are topics too |
| `livery find "<what you need>"` | Finds the part of the style for it, in English or Chinese words |
| `livery check [<address>…] [--again] [--most <number>]` | Reads the source, opens the pages of the running application and measures them. After a change it opens only the pages again on which a changed file has an effect. `--again` opens all of them. `--most all` opens every state |
| `livery look [<address>…] [--dark]` | Puts pages of the application beside the pages of the same kind in the style, and prints the questions to answer about them. Without an address it takes one page of every kind, and shows all of them in the dark as well. It does not judge. When a font of the style did not load, its first sentence says that the pictures show a substitute |
| `livery changes` | Shows what the project has changed in its copy of the style |
| `livery update [<version>]` | Takes the newest command and a newer version of the style over, and keeps what the project has changed in its copy |
| `livery switch <style> [--plan] [--agreed]` | Says what the project does with its interface that the other style cannot do, or does in another way. When nothing would be gone, or with `--agreed`, it copies the style in |
| `livery record` | Writes down what the interface does, before it is changed |
| `livery compare [<address>…] [--again]` | Compares the interface as it is now with the record, and asks about what is not there. After a change it opens only the pages again on which a changed file has an effect. `--again` opens all of them |
| `livery compare --found <id> --why "/address: what you saw there"` | Answers one of these questions, or all questions of a group with the id of the group: it is there in another place |
| `livery compare --drop <id> --why "…"` | The same for what is left out on purpose |
| `livery compare --undo <id>` | Takes an answer back |

`--json` prints what a program can read. A command ends with 0 when all is well, with 1 when it found something and with 2 when it could not do or see something. `livery check <folder>` with the folder of a style in it says what the specification asks for and the style does not have.

Every command says in its last lines what comes next, because an agent reads those even when it does not read the rest.

## livery check

It starts the application, or takes the one at `--url`. It opens the addresses that the source names and those to which links lead, and presses what opens a menu, a dialog, a tab or a fold. It measures each page in light and in dark, at 28 widths from 360 to 1440 pixels and as a phone, under the pointer and with the focus, and with names of sixty letters. `livery guide checks` lists the rules.

In a project that had an interface before, the first line says first whether the change of style is finished. Three things are counted, and all their files stand right below: style sheets that still have rules of the interface before, components of it that are used where the style has a part, and files of the style that are not as they were copied. The interface before is read from Git, from the commit before the one that brought `.livery/lock.json`. Files that still have a text from `replaces` in `.livery/lock.json` count as well. A component counts when it was there before, draws itself, is used, and has a name that says which part it is, such as `Modal` or `StatusPill`. One with another name is not counted, so the number can be too low. What the project keeps on purpose gets a reason under `exceptions` in `.livery/project.json`.

The first line then says what was found and what was looked at. Each finding has the page and the state, the widths, the element, what was measured and what is required, the file and the line when they can be known, how to correct it, and a picture. What could not be opened is listed at the end, and the command then ends with 2.

Sometimes a control is there and the command cannot open it, for example because something lies over it for a pointer. The report then prints an exception with the rule `not-opened`. Somebody opens the control by hand, and adds the exception with what was there to `.livery/project.json`. It holds for every address of that kind of page. A page that did not open has no such exception, because it has to be corrected or named under `skip`.

A file that a page asks for and does not get is an error too: a font of the style, or a style sheet, a script or a font of the project. Without its fonts a page does not look like the style, and all widths are measured in a substitute, so this stands first in the report. The finding names the files and what the requests got: a status such as 404, no answer, or a page in place of the file. Files with the same answer are one finding, however many pages ask for them. A font counts when words on the page need it and it has not loaded, and also when no style sheet of the page declares it. Of other servers only the fonts of the style count. A request that the command itself kept back does not count.

Two runs give the same report. Many pages are open at once, and what is pressed and which page speaks for a finding is decided in a fixed order, not by the page that answers first. Every font is held back until the page was drawn without it, so a page that moves then is always seen to move. A font that the document names in a `preload` counts as there from the start. On Linux letters are measured as on other systems, without fitting them to whole pixels.

A server answers in another order each time. So what a page asks for while it loads is answered one after the other, each when the page has come to rest without it. When a page asked for several things at once, it is loaded a second time with the answers in the other order. A style sheet that a script asks for comes after what the scripts do, so a script that does not wait for its sheet is always seen to draw without it. What a page shows by itself within a second belongs to the page. A timer that is set for a second or longer does not run while the page is measured.

The first run opens every page, and at most about 200 states on them: menus, dialogs, tabs and what else comes after a press. When there are more, the report begins with "Not complete". It says how many states were opened, how many more things are known that were not pressed, and that the number of errors is that of the opened states alone. It names the command that opens all of them, with `--most all`, once more in its last lines. How many states there are in the end is only known after such a run, because one state can lead to others. A run that is not complete never ends with 0: it ends with 1 when it has found an error, and with 2 otherwise. The runs after it open as many states as the one before, until `--most` says something else.

A later `livery check` opens only the pages again on which a file has an effect that has changed since. How this is known stands below, under `livery compare`. What was found on the other pages is kept, and the report says which pages were opened now, for which files, and when the others were opened. A page that could not be opened, or that reported an error of its own, is opened each time. While a font, a style sheet or a script does not come, every page is opened each time. An exception or a page of samples that is written into `.livery/project.json` opens no page again. Any other change in that file opens all of them, and so does another address for `--url`. A build that is older than the source is refused.

As long as a page was not opened since the source has changed, the command does not end with 0, also when nothing is found any more. `livery check --again` opens all pages, and that is the last step. What a control does under the pointer and with the focus is tried on the first page that has it, so only this run sees when it became different on another one. `livery check /orders` opens only this page and its states, whatever has changed. It keeps nothing for the next run and does not say that the whole application is in order.

Every page and state that was looked at is named in `.livery/out/check/opened.txt`. A dialog that is missing there was not reached, and can be described under `states`.

A page that shows samples of the interface side by side has every kind of button on purpose. The project names it with a reason under `samples` in `.livery/project.json`, and the rule for one main action does not count there. `livery guide states` describes it.

It uses the Playwright of the project. The pages in [`test/check`](../test/check) have one planted mistake each, or look like one and have none. A test holds the command to both.

## What reaches the server

`livery check`, `look`, `record`, `compare` and `switch --plan` open an application that runs and press what they find. `record` and `compare` also send its forms. What would change something on the server does not get there:

- Every request is kept back that is not a GET, a HEAD or an OPTIONS. It does not matter who sends it: the page, a form, a worker, a window that the page opens, or a page that is being left.
- No WebSocket is connected, because any message on it can change something. The page has a socket that is open and on which nobody answers. Only the socket over which a server for development says that a file has changed is connected.
- An address that signs somebody out, such as `/logout`, is not opened.

A request that was kept back counts as the answer to a press. Each report ends with what was kept back, after a press and while pages opened.

This is let through:

| What | How it is known |
| --- | --- |
| A question in GraphQL | By its text. A mutation is kept back |
| Another request that only reads, such as a search with POST | The project names it under `reads` in `.livery/project.json`. `livery guide states` describes it |
| Signing in | It is described under `signIn`. In that one window everything is let through, until the page that follows stands still. The server can write a session and a line in its log |
| The flows of a project with data for trying | `"send": true` in `.livery/record/flows.json` |

A GET reaches the server. Some servers change something for a GET, for example when they run a command on another machine to answer it. Nothing in the request shows that, so the command cannot know it. Name such a request under `writes` in `.livery/project.json` before you run a command against data that has to stay as it is. Then it is kept back too. A worker that several pages share, and one that another worker starts from its own address, are not started. The report names them.

## livery switch

The plan compares what the project uses with what each style says about itself in `style.json`. What a project uses comes from two places. The source says which components it takes and with which properties. The running pages say what they offer: whether a list can be ordered, whether rows are in groups, whether a row unfolds. [`content/uses.json`](content/uses.json) holds for each capability of the specification how it is recognised.

It prints what the new style does not have, what it has in another way, where in the project this is used, and at which width. It also prints what the project had changed in its copy of the old style. It lists every page with the recipe that it becomes and with what is on it now: a search, columns, forms, parts and buttons. For an interface that no style of Livery drew, the recipe is a guess from what stands on the page, and the plan names the style sheets and components that have to be gone at the end. When something would be gone it asks one question for the person and ends with 1. Without a browser it reads the source alone, says so, and ends with 2.

## livery record and livery compare

The record has three layers.

| Layer | What it holds | When it is not there afterwards |
| --- | --- | --- |
| Wiring | Where links lead, the fields of every form with their type and whether they are required, and what happens when a form is sent: requests, what is kept in the browser, the page that follows | It is lost, and the command ends with 1 |
| Flows | What people come for, each with a start, steps, and an end that can be checked | It has to be possible. No answer stands in for it |
| Facts and capabilities | Which field of the data can be read on which page at which width, which states have a count, in what order a list can be put | It needs an answer: where it is now, or why it was left out |

A button is known by what happens when it is pressed. Its name may become another. A button can lead somewhere as much as a link does: when a script opens an address in a window of its own or as a file, that address is written down. An address of another server is not opened.

A form is one form wherever it stands: in a dialog, in a part of the page that a button opens, or on a page of its own. `livery compare` says when it stands somewhere else now. A form that could be sent before is lost when no pointer gets to its button any more, because it is cut off, covered or outside of the window.

Two things are not asked for one by one. Several filters of a list at once are there when each of them can be set. The search of a dialog that only leads to pages and commands is no field.

When a flow cannot be done as it was, the report names what leads from its start to its end now, as far as a link does. Put that name into its steps when it stands for the same.

To find out which page shows which field, the command opens a page and keeps the answers that the page gets. Then it opens the page again with the same answers, the same clock and the same random numbers, and with one field changed. What is different now comes from that field. What is different although nothing was changed is left out. Many fields are changed at once, each in another half of the times that the page is opened, so that the work of each can be told apart. What only one width has shown is tried once more by itself. Each field is changed in two ways, and a difference has to come twice. The command finds the data in the answers of a server in JSON, and in modules that a server for development hands out. The data on the server stays as it is.

The report keeps apart whether a value can be read itself or whether something else on the page only follows from it. A page that says "ready" for an account does not show the name of the account. When a text or a number could be read before, and only something that follows from it is left, it is lost. A state can be the same in other words, so there it is "not compared". The same holds for something that only appears when there is more in the data, such as the pages of a long list. What lies under an open dialog belongs to the page that it lies on. Text that only screen readers get counts as a sign, and so does text whose box is too small to be seen.

An interface can count the records of a list itself, and no longer take the number that comes with them. That number is still there. When another number in the same answer is as large, nobody can tell which one is counted, and it is "not compared".

A value can stand in a menu or in a list of options now, where it stood on the page before. When something is missing on a page, `livery compare` opens up to twelve menus and lists of that page and looks there. What it finds is there, and the report says that it is in a menu now.

A field is "not compared" where nobody can tell whether the page shows it. That is so when a part of the page comes and goes by itself, and when the page breaks as soon as the field is changed. Such a field counts neither as there nor as lost.

A page can say a number at some amounts only, such as that of the day before while it is another one than that of today. The data goes on, so the page can say it during the record and not during a comparison. When a number is missing, `livery compare` opens the page with two other amounts. When the page says both, the number is there. It is lost when the page says neither. It is also lost when the record was made with the same numbers, because the interface before has said it with them. A record that an earlier version of the command made does not know its numbers, so there only the first two rules hold.

A page that gets no data is compared by the words of its columns and terms. When some of these words are gone and the same words stand elsewhere on the page, they are "not compared" too.

Some forms show their button only when something was changed. The command fills the form in and looks for the button again. In the new interface it chooses in each form what it chose in the old one, so that both send the same.

An option of a choice can bring fields of its own, such as the number of a card in a form for new items. The command chooses each option of a choice once, and takes the fields and links that come with it for a part of the form. It does so whether the choice is a list, a group of radio buttons or a group of buttons of which one is pressed. The old interface can have one of these and the new one another. An option can also bring one more choice, and the command goes through that too. When 24 options one after the other bring nothing new, they are taken for records, and the rest is left out. It does the same with the choices that filter a list, and writes down the addresses to which they lead. When an option asks for two days, it fills them in, and the address to which that leads counts as well. A choice that several pages have in the same form is gone through once, on the first of these pages.

Sometimes the options of a choice cannot all be chosen, for example because something lies over them, or because the radio buttons stand in no group with a name. A field that is missing in this form is then "not compared", with the reason. `livery record` names such a choice too, because the record lacks the fields behind it.

A form or a field can be there only after another step. When a form lacks a field that it had, `livery compare` presses in it what has opened something in another form, and the buttons that have come with an option. When a missing form is named after an option, such as "Edit Rope", it chooses "Rope" first and presses again what opens something on that page. Two forms can also have become one, with a button for each. The part with the button and most of the fields of the earlier form is compared with that form.

Several buttons on a page can have one name, such as "Edit" beside each part of an account. Up to five of them are pressed, and a step can say which one it means: `{ "press": "Edit", "number": 2 }`. The same works for a field: `{ "fill": "Unit", "number": 2, "with": "Days" }`. In a list the same button stands in every row, and there one is enough. A button that sends a form can also stand below the form.

Of each kind of page two records are opened, and what is pressed on one is not pressed on the other. When `livery compare` misses a form of the record, it presses the same on up to three other pages of that kind, because a record can have a form that another one does not have.

A control can be gone when its page is opened once more. A list can begin with what is open now, and to open other pages can begin something on the server. The command then looks for the control on the other pages of that kind, such as the address with the other tab in it, and at the end on its own page again.

A label can become another one. "Filter by person" and "Person" are one choice when nothing else can be meant, and several boxes can become one field that holds them. The report lists these as differences.

A field is required when the form marks it, when the form asks for it, or when the button stays off without it. A form can also let somebody press its button while something is missing, do nothing and say nothing. When the form did not do that before, the report calls it lost.

A field that was required and has no mark now is lost as well. The report says what the command has seen of it. The form is sent while the field is empty, or it does not go out then, or nobody has tried that. Only the first one shows that the field can be left empty.

Some forms are only sent when something is ticked in a list in them, such as the machines to which a rule applies. The list can be a table with a box in each row, boxes beside each other or below one another, a list of several, or two lists with a button that takes something from one into the other. The command fills in the rest of the form first and presses the button. When nothing goes out, it ticks one entry in one list after the other until the form is sent. The record keeps for each list whether the form went out with nothing ticked in it. A form that needed a tick and goes out without one now is lost. A form that needs one now and did not before is a difference.

In the new interface the command ticks what it ticked in the old one. When that is not there and the form needs a tick, it ticks the first entry. Of the buttons in the form it presses only one between two lists whose name says that it adds or moves something. It cannot tick entries that have no role that says so, such as a row that only takes another colour. When a form is not sent and nothing could be ticked in one of its lists, the command names the list and the reason.

A form that sends more than before has lost nothing. The report lists that as a difference.

A form can have a button that stays switched off without saying what is missing. The command then tries one thing after the other: it ticks an entry in each table or list, ticks a box, writes a simple name, takes another choice than the one that is there, and ticks a box beside the form. When the button still stays off, the form is "not compared", with the reason.

What a form sends while it is filled in is kept apart from what its button sends. Some forms look at a file as soon as it is chosen, and have a button that looks at it again.

One run of `livery record` makes the record and locks it. Without a `flows.json` it drafts flows from at most eight of the forms that it could send, those on the pages with the longest lists first, and keeps the ones that can be done. All forms are compared by themselves as well. It takes no flow that cannot be done in the old interface, and none that reaches its end without its last step. It names them, and the rest of the record is locked all the same. When flows are added later, `livery record` tries only the new ones and puts them into the record. That takes a minute, and the old interface has to be there still.

The record says which interface it is of: the one that the project had, or a style. It also keeps the commit, and how many pages the new style drew at that time. When some pages are drawn with the new style already, no record is made. The command names the commit from which the old interface can be started beside the project. `--begun` makes the record all the same.

Before it locks the record it takes a link, a field and the work of every button that sends a form away, one after the other, and sees whether the comparison notices. What it does not notice stands under "Not in the record", together with what could not be opened. Everything else is recorded, and the command ends with 2. `livery compare` lists the same things as not compared. After that only the steps of a flow may change.

`livery compare` prints one line for each layer, and then what is open. Things with one cause or in one place are a group, and the largest group comes first. These rules make a group:

- fields that have lost the mark of a required field, over all forms
- fields that are missing in one form, and everything of a form that was not found
- fields that took one kind of value and take the same other kind now
- addresses that are not reached any more with what stood after their question mark
- links to one kind of address
- a button that does not send the same any more on several pages
- flows that stop for one reason
- what is missing on one kind of page, and what is missing around the pages
- things with the names of records of one list, when the data does not have these records now
- what could not be compared for one reason

A thing that fits no rule stands by itself. Each of the five largest groups has its number of things, some examples, what to do and the command to run after that. For a form the report names the file and the line in which it is most likely written. It looks for the title and the labels in the files that run on the page, and names none when two files fit as well. The other groups follow with one line each. `.livery/out/open.txt` has everything that is open with its id, and all differences. The last lines say how many groups and single things are open, and which command comes next. The change of style is not finished before each of them is back or has an answer.

An answer with `--found` names the page on which the thing is now, by its address, and says what was seen there. Without the address of a page it is not taken. The command looks the address up among the pages that the last comparison has opened, and then in the source. Any name can stand for that of an object: `/orders/:one`, `/orders/<id>` and `/orders/A-100` are one page. When neither knows the address, the answer is not taken, and the command names pages that begin in the same way. It is taken when the reason also names a page that is there. The answer says what was looked up and what was not. What somebody saw on the page is never looked up.

The first line says that the answer was taken. A thing that has an answer can be answered again, and the new reason takes the place of the old one. This works as well when the last comparison did not ask about it any more. `--undo` takes an answer back, and the thing is open again. What was left out and is not left out after all also goes out of `.livery/dropped.json`. The id of a group corrects and takes back what was answered with it, and leaves the answers that things of the group have of their own.

An answer ends with 2 only when it was not taken, and then nothing was written down. It ends with 1 as long as something is left: things that are open, pages that were not opened since the source has changed, or pictures that are older than the source. It ends with 0 when nothing is left.

A control that could not be opened has an id as well, because nobody knows whether everything behind it is still there. Somebody opens it by hand and answers with `--found`, or with `--drop` when something was left out on purpose. The answer holds for every address of that kind of page. The last lines of the report have the whole command.

"Not compared" stands apart from "still there". At its beginning it says which interface was recorded, which flows have other steps than in the record, which were added, and whether the record was made more than once. At most 3,000 states are opened, and `--most` sets another number. Something is pressed on every page before anything inside of a dialog or a panel is. What is missing on a page where not everything was pressed is "not compared" and not "lost", because it may stand behind what was not pressed. When the steps of a flow do not lead to its end any more, the command goes through the form that sends the same now. When that leads to the end, the flow is done, and the report says by which way. The record also says what each step meant. When several fields have the name of a step now, such as an amount and its unit, the one of the same kind at the same place is taken. When nothing tells which one is meant and the flow does not reach its end, it is "not compared". The report says with which number everything is opened. It also lists what the tests of the project expect now and did not expect before, and says when no pictures were taken with `livery look` since the source changed.

### The data behind the application

Both commands need the same data behind the application. `livery record` says at its end where the data came from. With other data the names in lists and forms are others, and so are the addresses of records.

The record keeps which lists of records the server gave, and how many records each had. Of a record it keeps only the names that can be read in the interface anyway, and a checksum. An address with a token or a password in it is not kept. `livery compare` asks the server for the same lists before it opens the pages. A name is gone when the server gives a list that had it, and no list has it now.

What is missing beside a name that is gone is "not compared" when the interface has the same for a record that is there now:

| What is missing | It is "not compared" when |
| --- | --- |
| A link with the name or the key of the record in its address | There is a link with the same address for a record of now |
| A field, an option or a count whose label is made of values of the record alone | The same form or page has one that is made of the values of a record of now |
| A form with the name of the record in its title | There is a form with the same title for a record of now. When it was the only one of its kind, its fields are compared with those of the form of now |
| A request with the key of the record in its address | The same is sent for a record of now |
| A step, the start or the end of a flow with the name of the record | The interface has the same for a record of now |

When a list is empty now, there is no other record to look for. A name is then taken for gone unless it is a single word, because a single word can be one of the interface itself.

Everything else counts as lost, also when it may have come from the data. When something was not compared for this reason, the report says so before anything else. It names the lists that differ, with examples. It says so as well when a quarter of the lists or more has lost over half of its records. There are two ways to go on:

- Start the application with the data of the record, and compare all pages again with `--again`.
- Keep the data, and answer each group with what is there in place of the records. A flow that names such a record in its steps gets the name of another one. A flow that starts or ends at such a record needs the data of the record.

Some applications write down who signs in and which pages they open. Both commands sign in and open every page many times, so the lists of sessions, visits and events get other records with every run. What was in them first is not on their first page any more after a while. This is not a loss, and nobody has to answer for it:

- `livery record` keeps what the server answered first, and gives it to every page that asks for the same later. Before it goes through the flows, it asks the server for all of it again. A list that has other records then is one that moves. When flows are let through to the server, it asks once more after them.
- What these lists had at first is in `.livery/cache/lists.json`. The record keeps their addresses and a checksum of that file. The file holds data of the application, and `.livery/.gitignore` keeps it out of Git. An answer with a token or a password in it is not kept.
- `livery compare` gives the pages the first records of these lists in place of those that the server has now. Everything else comes from the server. So a column, a link or a field that the new interface does not show for the same records counts as lost, as on any other page.
- An address that is asked for with a time in it, such as the last seven days, counts as the same when the time is as long ago as it was then.

Flows are given these lists too, and not when `flows.json` says `"send": true`, because such a flow has to read what it has written. When the file is not there, for example in another checkout, the pages are given what the server has now. The report names the lists and the file. The same happens when other data is behind the application. A new interface that asks for a list in another way, such as with another number of records, gets it from the server.

A row can also leave a list while a comparison goes on, such as a session that ends after five minutes. What is behind that row could not be opened then. So `livery compare` asks the server for each of the other lists once, and gives that answer to all pages of the same run.

The command asks again only for what came as JSON after a GET request. It does not compare data in files of the source, data that a POST request reads, and data in pages that the server writes. A record that an earlier version of the command made does not say which data was behind it. When something is lost, the report says so.

### How long they take

Both commands load every page many times, so the server decides how long that takes. A server for development can send a page in several hundred files. On a console with 160 pages a complete comparison took 39 minutes with such a server, and 14 and a half with the version that was built. After a change of one file it took 2 and a half minutes and about one. The report says when the server is the reason. This build is fast, and the command still sees which part of the source runs on a page:

```sh
vite build --sourcemap --minify false
```

Serve it with the same data behind it, and name its address with `--url`. When the data stands in modules of the source, the server for development is needed.

Every minute both commands say how much is done and how long the rest of the part takes at this pace. They also say how long the parts after it took the last time.

What was gathered is kept. When `livery compare` runs again after a change, it opens only the kinds of pages on which a changed file has an effect:

| What has changed | Which pages are opened again |
| --- | --- |
| A function or a component | Those on which something of its file ran. The browser counts that for every page and state |
| A value that a file gives to others, such as a list of columns | Those of every file that takes this value, or one that is made of it |
| Rules for single classes in a `.css` file | Those that have an element with one of these classes |
| Anything of which nobody can tell where it has an effect, such as `package.json`, the value of a variable in a sheet, or a file that does something when it is loaded | All |

All pages are also opened when the server writes the pages itself, and when the application was built without source maps or made smaller. A build that is older than the source is named, and nothing is compared with it. When a changed page lacks something now, the other pages are asked whether they show it. The flows are gone through each time. A comparison that is stopped before its end reports nothing, and the one before it stays what the next one begins with.

The report says which pages were opened now, for which files, and when the others were opened. As long as a page was not opened since the source has changed, the command does not end with 0. `livery compare --again` opens all pages, and that is the last step. `livery compare /orders` opens only this page with its states, and names the other pages on which a changed file has an effect.

## When something newer is there

The command and the style are files of the project, so they stay as they are until somebody updates them. `livery check`, `look`, `changes`, `switch`, `record` and `compare` therefore say first when the site has something newer:

```
There is Docket 2.0.2, and this project has 2.0.1. There is also a livery command of 30 December 2026, which is newer than this one.
To take both over, commit and run: node .livery/livery.mjs update. It brings what was added and corrected since, and keeps what this project has changed in src/docket. What is new in Docket: https://livery.openlinkos.com/styles/docket/changes.md
```

These lines go to the error output, beside the report. The report, the output with `--json` and the number with which a command ends are the same with and without them.

To know this, the command fetches `/v/index.json` from the site, a file of about one kilobyte. It sends nothing about the project. When there is no answer within three seconds, it says nothing and goes on. `--no-update-check`, or `LIVERY_NO_UPDATE_CHECK=1` in the environment, turns the question off. An answer to `livery compare` with `--found`, `--drop` or `--undo` does not ask.

| What | How it is compared |
| --- | --- |
| The style | By the version in `.livery/lock.json`. When the number is the same, by the hash of the archive, because a version with `-dev` can change |
| The command | By the time of the last commit that changed something it is made of. The build writes this time into the second line of `livery.mjs`, and the index has it under `changed`. The version cannot tell, because a command with `-dev` changes at the same address |

A command that was downloaded before it had this time never says that there is a newer one, and its `livery update` leaves it in place. In such a project run the two lines from the page of the style once more, for example <https://livery.openlinkos.com/docket.md>. They replace the command and leave the style as it is.

## livery update

When the site has a newer command than the one in the project, that one does the update. It is downloaded, its hash is compared with the index, and it takes the place of `.livery/livery.mjs` together with the three skills. When the style cannot be updated, the command stays as it was too. With `--with`, or when another copy of the command runs, nothing is downloaded, and the copy that runs is put into the project.

The style as it was copied, the copy in the project and the new version are merged file by file.

| The project | The new version | What happens |
| --- | --- | --- |
| has not touched the file | has changed it | It is replaced |
| has changed it | has not | It stays |
| has changed it | has changed it in other lines | Both are brought together |
| has changed it | has changed the same lines | The file stays, and the new one is put beside it with `.new` |
| has deleted it | has it | It stays deleted. When another file needs it, it is put there with `.new` |

The style as it was copied is fetched from the site in the version of the lock file. When the copy came from a version in the making, the command looks for the commit of the project that brought it. The project can be a folder of a larger repository. `--base` names it by hand: a commit, a folder or an archive. `--with` takes the new version from a folder or an archive in the same way.

Afterwards it names classes and values that the project still uses and the new version does not have. It lists the entries of `CHANGES.md` since the old version by the heading that they stand under: corrections, look, structure, new parts.

## Versions and tags

A released version has a tag in Git: `style-<name>-v<version>` for a style, such as `style-ledger-v1.2.0`, and `livery-v<version>` for the command. `releases.json` holds the hash of every released version. The site is built from it and serves each of them at `/v/styles/<name>-<version>.tgz`, so that `livery update` can fetch any earlier one. An archive is made again from its tag and has to have the hash that is written down. A clone without the tags cannot build the site once something was released. Until then a version ends with `-dev`.

## What it writes into a project

| Path | What it holds |
| --- | --- |
| `.livery/livery.mjs` | The command, as it was when it brought the style or when `livery update` ran last |
| `.livery/lock.json` | The style, its version, where it came from, the hash of every file as it was copied, and in `replaces` the texts that only the old interface has. `livery check` counts each place with one of them |
| `.livery/project.json` | Written by the project: how the application starts, states that are hard to reach, exceptions with their reasons. `livery guide states` describes it |
| `.livery/record` | `record.json` is what `livery record` wrote, and is not changed any more. `flows.json` holds the flows, and `answers.json` the answers to `livery compare` |
| `.livery/dropped.json` | What a change of style left out, why, and between which styles. It stays, and the next `livery switch` says which of it can come back |
| `.livery/cache`, `.livery/out` | The style with its example, for reading, what some lists had when the record was made, and pictures and reports. `.livery/.gitignore` keeps both out of Git, and everything else that is not in this table |
| `.claude/skills`, `.agents/skills` | Three skills for agents: to build, to change the style, to judge pages |
| `AGENTS.md` | One section between two marks. `CLAUDE.md` gets the same one when it does not name `AGENTS.md` |

The files in `.livery` hold texts and data of the interface as they are, in whatever language that is. A test of the project that reads every file has to leave the folder out, such as one for the language of texts, for format or for lint. The section in `AGENTS.md` says so.
