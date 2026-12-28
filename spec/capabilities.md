# What people can do

This list says what a person can do and read in an application of this kind, page by page. A project that takes a style, or changes from one style to another, finds here what it can count on. The list exists because of [a trial](../trials/loans.md): when an application changed its style, its data and its texts were kept, and what got lost was what one style let people do and the other did not.

How a style answers is its own decision. The number of records in a state can stand on a tab, on the head of a group or in a sentence. It has to be somewhere.

`capabilities.json` holds the same list for programs, and a test compares the two. For every line it also says at which addresses of the example it is tried (`at`), and what the test presses and expects to see (`tested`). Nobody has to read the tests to know what they look for.

## Required and optional

- **Required**: every official style lets people do it. An application of this kind commonly needs it, and a project should not have to change its copy of the style for it.
- **Optional**: a style may leave it out, because it follows from a decision about the composition. A list that stays beside the open record is one way to work, and a record with the whole window is another.

## What a style declares

`capabilities` in `style.json` has one entry for every line of this list:

| Entry | Meaning |
| --- | --- |
| `"has"` | People can do it |
| `{ "stands-in": "…" }` | People get the same result in another way, and the entry says which |
| `{ "has-not": "…" }` | People cannot do it, and the entry says why. Only for what is optional |

```json
"capabilities": {
  "list.sums": "has",
  "list.row-act": { "stands-in": "A row is ticked, and its actions are in the bar at the foot." },
  "list.beside": { "has-not": "The open object takes the whole window, so that its charts have room." }
}
```

`has` and `stands-in` are tested in the same way: `test/capabilities.test.ts` does each thing in the example application of the style and looks at the result. It fails for an entry that says more than the example shows, for a required line with `has-not`, and for a line without an entry.

The test finds buttons and fields by their role and their name. Where two styles differ in the way to a result, such as how a filter is opened, the style describes its way in `example/driver.ts`. The expected results are the same for all styles.

## The list

**Widths** are those of the window in pixels at which a line holds. A line with **keyboard** holds without a pointer.

### Frame

| Name | What a person can do | Widths | Status |
| --- | --- | --- | --- |
| `frame.reach` | Go from any page to any other page. | 1440, 390 | Required |
| `frame.find` | Open a record or a page from anywhere by typing a part of its name. | 1440, 390 | Required |
| `frame.commands` | Begin a task from anywhere by typing its name. | 1440, 390 | Optional |
| `frame.waiting` | See on which page something needs somebody now, and how many things that are. | 1440, 390 | Required |
| `frame.mode` | Choose light, dark or the mode of the system. The choice is still there after a reload. | 1440, 390 | Required |
| `frame.account` | See who is signed in, and sign out. | 1440, 390 | Required |
| `frame.focus` | See at every step where the focus is. | 1440, keyboard | Required |
| `frame.skip` | Go past the navigation to the content of the page. | 1440, keyboard | Required |
| `frame.lost` | Be told that an address leads to no page, and go on from there. | 1440, 390 | Required |

### Overview

| Name | What a person can do | Widths | Status |
| --- | --- | --- | --- |
| `overview.waiting` | See what needs somebody, the most urgent first, and open it. | 1440, 390 | Required |
| `overview.act` | Act on what needs somebody without leaving the overview, and take it back. | 1440, 390 | Optional |
| `overview.figures` | Read the main amounts over a range of time, and choose the range. | 1440, 390 | Required |

### List

| Name | What a person can do | Widths | Status |
| --- | --- | --- | --- |
| `list.open` | Open a record by pressing its row. | 1440, 390 | Required |
| `list.search` | Find records in the list by typing. When there is none, the page says so and brings all of them back. | 1440, 390 | Required |
| `list.states` | Read how many records are in each state, also when a state has none. | 1440, 390 | Required |
| `list.state` | See the records of one state alone, and all records again. | 1440, 390 | Required |
| `list.many-states` | Do the same when there are eight states. | 1440, 390 | Required |
| `list.sums` | Read what the records of each state come to, such as their weight, also while the list is in another order. | 1440, 390 | Required |
| `list.filter` | Narrow the list by another fact than the state, and see that it is narrowed. | 1440, 390 | Required |
| `list.sort` | Put the records in the order of a column, in both directions. | 1440, 390 | Required |
| `list.sort-all` | Put the records of all states in one order, such as by date. | 1440, 390 | Optional |
| `list.tick` | Tick one record, several, and all that are in view. | 1440, 390 | Required |
| `list.act` | Do one thing to all ticked records, and take it back. | 1440, 390 | Required |
| `list.row-act` | Act on one record without opening it. | 1440, 390 | Required |
| `list.kind` | Tell of which kind a record is, by a sign and by a word. | 1440, 390 | Required |
| `list.long-name` | Read a name of 60 characters to its end. | 1440, 390 | Required |
| `list.keys` | Go from record to record with the arrow keys, and open one. | 1440, keyboard | Required |
| `list.address` | Send the list to somebody as it is: its address keeps the search, the state, the filters and the order. | 1440, 390 | Required |
| `list.back` | Come back from a record to the list as it was. | 1440, 390 | Required |
| `list.pages` | Go through a list that the server sends in parts. | 1440, 390 | Required |
| `list.loading` | See that the list is on its way. | 1440, 390 | Required |
| `list.failed` | Be told that the list could not be loaded, and try again. | 1440, 390 | Required |
| `list.empty` | Be told that nothing is there yet, and add the first record. | 1440, 390 | Required |
| `list.group` | See the records of each state together, under the name of the state. | 1440, 390 | Optional |
| `list.beside` | See the list while a record is open. | 1440 | Optional |
| `list.unfold` | Read more about a record without leaving the list. | 1440, 390 | Optional |

### Object

| Name | What a person can do | Widths | Status |
| --- | --- | --- | --- |
| `object.state` | Read how the record stands, and why. | 1440, 390 | Required |
| `object.next` | Go to the next record of the list, and to the one before. | 1440, 390 | Required |
| `object.act` | Change the state of the record, and take it back. | 1440, 390 | Required |
| `object.edit` | Change the facts of the record. | 1440, 390 | Required |
| `object.remove` | Remove the record after a question, and take it back. | 1440, 390 | Required |
| `object.parts` | Read what belongs to the record, such as the people of a flight, and go there. | 1440, 390 | Required |
| `object.parts-sort` | Put a small table of the record in the order of a column. | 1440, 390 | Optional |
| `object.chart` | Read the value of a chart at every moment. | 1440, keyboard | Required |
| `object.course` | See which steps the record has behind it, at which one it stands, and which are to come. | 1440, 390 | Required |
| `object.history` | Read what happened to the record, when, and who did it. | 1440, 390 | Required |
| `object.copy` | Copy the code of the record. | 1440, 390 | Required |
| `object.missing` | Be told that a record is not there, and go back to the list. | 1440, 390 | Required |

### Form

| Name | What a person can do | Widths | Status |
| --- | --- | --- | --- |
| `form.add` | Add a record, and see it. | 1440, 390 | Required |
| `form.keys` | Fill in a form and send it. | 1440, keyboard | Required |
| `form.wrong` | Be told at the field what is wrong with it. The focus is in the first such field. | 1440, 390 | Required |
| `form.leave` | Leave a form with a question first, when something was typed. | 1440, 390 | Required |
| `form.find` | Choose one of many, such as a person, by typing a part of the name. | 1440, 390 | Required |
| `form.day` | Choose a day in a calendar. | 1440, 390 | Required |
| `form.files` | Add a file, and take it away again. | 1440, 390 | Required |

### Settings

| Name | What a person can do | Widths | Status |
| --- | --- | --- | --- |
| `settings.save` | Save changed settings, and see before that they are not saved yet. | 1440, 390 | Required |
| `settings.undo` | Take back changed settings that are not saved. | 1440, 390 | Required |
| `settings.language` | Read the whole interface in another language, also after a reload. | 1440, 390 | Required |

### Sign-in

| Name | What a person can do | Widths | Status |
| --- | --- | --- | --- |
| `sign-in.wrong` | Be told that the address or the password is wrong, and try again. | 1440, 390 | Required |
| `sign-in.enter` | Sign in, and arrive at the first page. | 1440, 390 | Required |

### Public page

| Name | What a person can do | Widths | Status |
| --- | --- | --- | --- |
| `public.read` | Read the page without an account, go to a part of it, and go to the sign-in. | 1440, 390 | Required |
