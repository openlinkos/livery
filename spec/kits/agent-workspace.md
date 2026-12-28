# Kit: agent workspace

Draft. No style is made to it yet, no test reads it, and the specification does not refer to it.

A **kit** says what people do in one genre of application, without saying what it looks like. It holds the tasks, how the areas belong together, the capabilities, the words for states and an example with its data. Styles for the same genre are made to the same kit, so that they can be compared and one can take the place of another.

This kit is for the person who hands work to agents and follows several pieces of it at once. The work can be anything that takes minutes to days and ends in a result somebody has to look at: a booking, a plan, a translation, a comparison.

It is not for a conversation with one agent that has the whole attention of the person, and not for people who look for faults in the runs of agents. The first is about reading along, the second about every single call.

`agent-workspace.json` holds the capabilities and the states for programs. `agent-workspace.example.json` holds the example.

## People and tasks

In order of importance. When two tasks want the same place, the earlier one gets it.

| No. | Who, and when | Task | Done when |
| --- | --- | --- | --- |
| 1 | Somebody who comes back after an hour | Learn how far everything has come, what waits for them, and what can be taken | From the first screen, without scrolling or pressing, they name each piece of work that waits for them, the one that presses most, and each finished result. They need less than ten seconds with eleven pieces of work |
| 2 | The same person, a moment later | Decide what waits | They answer with everything they need in sight, and the agent goes on. They never look the question up in another place |
| 3 | The same person | Judge a result and take it | They have seen the result itself and what the agent was not sure of before they press |
| 4 | Somebody with a new thought | Hand over something new | It is handed over within one press and one sentence, from wherever they are, and they do not wait for it |
| 5 | Somebody who sees an agent go the wrong way | Interrupt it, or tell it something | It stops at once or takes in what was said, and nothing that was made is lost |
| 6 | Somebody who has to account for it | Find out what was done, from what, and what it cost | They find it at the piece of work, in the order in which it happened |

The first task decides the composition of the first screen. The second and the third should not need another one.

## How the areas belong together

These are areas and no pages. A style decides which of them share a page.

- **Everything that was handed over** is the place to which people return. All other areas are reached from it.
- **What waits for the person** is a part of it and comes first in it. It is not a second list beside it: a question that stands apart from its piece of work has to be understood twice.
- **A question** belongs to its piece of work, together with what the agent found out about it and the answers.
- **A result** belongs to its piece of work and is the largest thing in it. It is there while it is being made.
- **The story** of a piece of work, its sources and its cost stand behind the result. People go there with a doubt.
- **The place where one hands over** belongs to no piece of work. It is in reach everywhere.
- **What agents may do alone** belongs to the settings. The question that a limit causes says which limit it is.

## What people can do

Written as in [What people can do](../capabilities.md), with the same meaning of the columns.

### Come back

| Name | What a person can do | Widths | Status |
| --- | --- | --- | --- |
| `back.turn` | See whose turn each piece of work is: one's own, an agent's, somebody else's, or nobody's. | 1440, 390 | Required |
| `back.waiting` | See what waits for oneself without opening anything, the most pressing first, and how long it has waited. | 1440, 390 | Required |
| `back.missed` | See what has happened since one was last here. | 1440, 390 | Required |
| `back.far` | See how far a piece of work has come, as a counted amount or as the step it is at. | 1440, 390 | Required |
| `back.many` | Do all of this with 48 pieces of work, and reach each of them. | 1440, 390 | Required |
| `back.replay` | See the time that one missed again, in order. | 1440, 390 | Optional |

### Hand over

| Name | What a person can do | Widths | Status |
| --- | --- | --- | --- |
| `hand.over` | Hand over a piece of work in one's own words from any place in the application. | 1440, 390 | Required |
| `hand.keys` | Do this without a pointer, and go on with something else. | 1440, keyboard | Required |
| `hand.with` | Give files, records or earlier results along with it. | 1440, 390 | Required |
| `hand.after` | Let a piece of work begin when another one is done, and see what it waits for. | 1440, 390 | Required |
| `hand.order` | See what begins next when more was handed over than runs at once, and change the order. | 1440, 390 | Optional |
| `hand.plan` | Read what an agent means to do before it begins, and change it. | 1440, 390 | Optional |

### Answer

| Name | What a person can do | Widths | Status |
| --- | --- | --- | --- |
| `answer.choose` | Answer a question with one of the answers that are offered, without leaving the page. | 1440, 390 | Required |
| `answer.own` | Answer it in one's own words. | 1440, 390 | Required |
| `answer.follows` | Read before one says yes what will happen, what it costs and what cannot be taken back. | 1440, 390 | Required |
| `answer.until` | See until when an answer is of use, and what happens without one. | 1440, 390 | Required |
| `answer.undo` | Take an answer back as long as nothing has followed from it, and be told when it is too late. | 1440, 390 | Required |
| `answer.known` | Read what the agent found out about the question without looking for it elsewhere. | 1440, 390 | Required |

### Steer

| Name | What a person can do | Widths | Status |
| --- | --- | --- | --- |
| `steer.stop` | Interrupt a piece of work at once. What was made is kept. | 1440, 390 | Required |
| `steer.resume` | Let it go on from where it stopped. | 1440, 390 | Required |
| `steer.redirect` | Tell an agent something while it works, and see that it has taken it in. | 1440, 390 | Required |
| `steer.retry` | Try again after a failure, in the same way or in another. | 1440, 390 | Required |
| `steer.branch` | Try a second way beside the first and keep both. | 1440, 390 | Optional |
| `steer.limits` | Say what agents may do without asking, such as how much they may spend. | 1440, 390 | Required |

### Result

| Name | What a person can do | Widths | Status |
| --- | --- | --- | --- |
| `result.early` | Look at a result while it is being made, and see which part is not there yet. | 1440, 390 | Required |
| `result.take` | Take a finished result, and take that back. | 1440, 390 | Required |
| `result.doubt` | See what the agent was not sure of, at the place where it is. | 1440, 390 | Required |
| `result.sources` | See what a part of a result was made from. | 1440, 390 | Required |
| `result.change` | Ask for a change to one part of a result. The rest stays as it is. | 1440, 390 | Required |
| `result.compare` | See two results for the same piece of work beside each other. | 1440, 390 | Optional |

### Look back

| Name | What a person can do | Widths | Status |
| --- | --- | --- | --- |
| `work.story` | Read what was done, in order and with times, in words that name no tool. | 1440, 390 | Required |
| `work.said` | Read what one has said oneself, in the same order. | 1440, 390 | Required |
| `work.cost` | See what the work of the agent cost, and apart from it what was spent on one's behalf. | 1440, 390 | Required |
| `work.find` | Find an earlier piece of work by a word of its name or of its result. | 1440, 390 | Required |
| `work.away` | Be told outside the application that something waits for oneself. | 1440, 390 | Optional |

### While things change

| Name | What a person can do | Widths | Status |
| --- | --- | --- | --- |
| `live.still` | Read, point and type while news arrives. What one reads or points at stays where it is. | 1440, 390 | Required |
| `live.new` | See that something has changed out of sight, and go there. | 1440, 390 | Required |
| `live.lost` | See that the connection is lost, and how old the page is. | 1440, 390 | Required |
| `live.calm` | Ask for less movement and still learn everything that a movement says. | 1440, 390 | Required |

## States

A state in this genre has to say two things: what is going on, and whose turn it is. The five states of the [vocabulary](../vocabulary.md#states) say how good something is. "Waits for the hotel" and "waits for you" would both be `warning`, and only one of them is a reason to act.

- `you`: The person who looks.
- `agent`: The agent that has the work.
- `others`: Somebody outside, such as a hotel.
- `nobody`: Nobody. It is over, or it begins by itself.

| State | Whose turn | What it says | In the example |
| --- | --- | --- | --- |
| `asks` | `you` | The agent cannot go on without an answer. | Asks you |
| `approval` | `you` | The agent knows what to do and may not do it alone. | Needs your yes |
| `failed` | `you` | The agent has tried and has no other way. | Stuck, your move |
| `ready` | `you` | The result is there and nobody has looked at it. | Ready to take |
| `working` | `agent` | The agent is at work. | Working |
| `outside` | `others` | The agent has asked somebody outside and waits. | Waits for others |
| `queued` | `nobody` | It begins when something else is done. | Starts by itself |
| `stopped` | `nobody` | The person interrupted it. What was made is kept. | Stopped by you |
| `taken` | `nobody` | The person has the result. | Taken |

- The turn has to be seen before the state is read. A style decides how: by a place, a form, a size, an order.
- Four states are the person's turn, and they are not equal. `ready` waits without harm, and the others hold something up.
- A state comes with the time since when. "Asks you" means something else after an hour.
- `failed` says what was tried, and offers a way on. An agent that can go on by itself has not failed.
- There is no state for "thinking". A piece of work says what it is about in words of the matter, such as "Comparing three quotes".
- How far something has come is a count, such as "221 of 340 lines", or the name of the step. A percentage that nobody has counted is a guess and does not appear.

## The example

The tour office of Marram, a dance company of fourteen people. Ines Duarte, the tour manager, hands the preparation of every town to agents: freight, work permits, trains, customs, surtitles, light plans, rooms. All names, places, prices and rules are invented.

It was chosen for four reasons. The results have different forms, such as a table, a plan of lamps, a journey and a poster. Some steps cost real money or cannot be taken back. Some of the waiting is for people outside. And everybody can judge whether an answer is right.

Agents have no names, faces or characters in it. The person deals with the work.

**Fixed moments.** The example is a function of the time: for every minute of 9 March 2027 it says how each piece of work stands. It is 14:20, and the person left at 12:48. Pictures and tests are taken at these moments:

| Moment | Time | Piece of work | What it shows |
| --- | --- | --- | --- |
| `started` | 11:03 | Freight to Lyon | One minute old, with a plan and no result |
| `running` | 13:35 | Freight to Lyon | Three quotes are being compared |
| `waiting` | 14:20 | Freight to Lyon | It wants to pay and has waited for 31 minutes |
| `interrupted` | 12:32 | Posters for Aarhus | Stopped by the person, and what was made is kept |
| `failed` | 13:07 | Train to Ghent | A payment was refused twice, and the seats are held for two hours |
| `done` | 14:20 | Customs list for the set | The result is there, with two estimated values |

**Four volumes**, each a place in the example:

| Volume | Place | Pieces of work |
| --- | --- | --- |
| None | Autumn tour | 0 |
| One | Summer festival | 1, at work |
| Usual | Spring tour | 11: 3 hold something up, 1 is ready, 3 are at work, 1 waits for a hotel, 1 is queued, 1 is stopped, 1 is taken |
| Extreme | Every tour | 48: 7 hold something up, 4 are ready, 8 are at work. One name has 60 characters |

The example goes on while it is shown. A minute of it may pass in five seconds, so that a visitor sees a new question arrive.

## What applies from the specification as it is

Settings, forms, sign-in, the public page, light and dark, the focus and the page for a lost address do not depend on the genre. `core.unchanged` in `agent-workspace.json` names these capabilities. So do the recipes `form`, `settings`, `sign-in`, `public`, `empty`, `no-match`, `loading` and `error`.

`core.replaced` names the capabilities that this kit says in another way, such as `object.history` by `work.story`. The remaining lines of `list` and `object`, such as ticking records or putting them in the order of a column, are not required here. A style that shows earlier work as a list answers for them.

## What the specification cannot hold yet

Version 1 was written for applications that look after many records. A style for this kit could not fill these places truthfully:

| Place | Why it does not fit | What could take its place |
| --- | --- | --- |
| `promises.rows`, check 12 | It asks for a number of rows in view. Work that waits needs more room than work that goes on, and there may be no rows | How many pieces of work are told apart in the first screen at 1440 by 900 and at 390 by 844, with the usual volume |
| `promises.mainAction`, checks 10 and 13 | They look for one main button at the same place on every list. Here the main action is a field in which one writes, and every question has an answer of its own | The field for handing over is in reach at every moment and at the same place of the window. Each question has at most one main answer |
| Check 7 | It looks for what is wrong in a full list | From a picture of the first screen, an agent names what waits for the person, the most pressing piece first, at all volumes |
| Check 19 | It measures what moves from loading to loaded, once | What is read, pointed at or typed in does not move while news arrives |
| Checks 6 and 22 | They take pages that wait for the person | The same while pieces of work change by themselves |
| The five states of the vocabulary | They have no turn | The table above, with the turn as a value of its own |
| The recipes `overview`, `list`, `object` and `single` | They separate the first page, the records and the single record. The first task needs all three at once | A recipe for the place to which people return, one for a question, one for a result while it is made, and one for the story |
| Components | There is none for a question with its answers, for a result that is not finished, for time that has passed, and for the field for handing over | Four names in the vocabulary, once a style has shown that they are right |
| [How styles differ](../difference.md) | `opening`, `density` and `numbers` speak of objects | The same eighteen questions, asked about pieces of work |
| The test of exchanged values | It needs two styles with the same pages | A second style for this kit, or the three directions of the first one |
| The field `example` in `style.json`, `example/driver.ts` and the shared `example/` | There is one example, the station Fulmar | The kit that a style is made to, by its name |

Two checks would be new:

- Pictures are taken at the fixed moments, because a state that lasts four minutes is otherwise never looked at.
- With less movement asked for, everything that a movement says is also there in words or as a form.

## Open questions

- **Teams.** The example has one person. Who may answer a question that is meant for somebody else is not decided.
- **Languages.** The example is in English. Most Chinese typefaces have neither a slant nor several widths. A style that says something with either has to be tried in Chinese before it is finished.
- **Very long work.** Everything in the example happens within a day. Work over weeks needs another scale of time.
- **The tasks have not been tried with people.** The ten seconds of the first task are an assumption.
