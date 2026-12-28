# The layers of a style

A complete style answers eight kinds of questions. This page says for each of them what is handed in, when it is enough, and where to see it in the two official styles. [What a style is](style.md) says into which file each part goes.

`pnpm progress <name>` goes through the same eight layers and says for each what is there and what is missing. The capabilities that are named here are lines of [What people can do](capabilities.md), and each belongs to one layer.

## People and principles

**The question.** Who works with this, what do they do first, and what does the style give up for them?

**Handed in.** The sections "Who it is for", "Principles", "Known weaknesses and rejected alternatives" and "Decision index" of `RATIONALE.md`. In `style.json`: `summary`, `for`, `notFor`, `signature` and the eighteen `decisions`. In [`difference.json`](difference.json): the position of the style in each decision.

**Enough when**

- The tasks stand in an order, and the first one is a different one from that of every official style.
- Each fact about people is marked as observed, reported or assumed.
- There are three to five principles in an order, and each names something that another good style does and this one does not.
- The style is far enough from every other one, as [How styles differ](difference.md) counts it.

**See it.** [Ledger's reasons](../styles/ledger/RATIONALE.md) begin with finding what is wrong among many, and [Docket's](../styles/docket/RATIONALE.md) with taking one matter and deciding it. Their first principles contradict each other. Both rest on assumptions and say so: nobody was interviewed or watched for them.

## Foundations

**The question.** Which colours, letters, distances, corners, movements and signs are there, and what is each for?

**Handed in.** `values/` and `fonts/`. The sections "Type", "Colour", "Space and density", "Shape, elevation and material", "Icons and imagery" and "Motion". In `style.json`: `values`, `promises` and `fonts`.

**Enough when**

- Every name of the [vocabulary](vocabulary.md#values) has a value, or stands under `without` with what takes its place.
- Every colour has been chosen for light and for dark. Dark is not light turned round.
- The rationale says what each size, hue, distance and movement is for, and which reason it has. [How a reason is written](reasons.md) shows the form.
- The pages show no other sizes, weights and corners than those in `promises`, and as many rows as it says.

**See it.** `values/values.css` and sections 5 to 10 of both rationales. Docket's section 6 shows what a state is when it is a surface, and Ledger's what it is when it is a dot.

## Components

**The question.** Which parts are pages made of, and when is each the right one?

**Handed in.** `components/`, and `components` and `own` in `style.json`. The page `/parts` of the example, and `/parts/<name>` for each part.

**Enough when**

- Every name of the [vocabulary](vocabulary.md) has a component, or stands under `without` with what to use instead.
- Each has all of its states: at rest, under the pointer, pressed, with the focus, chosen, disabled, busy, wrong, empty.
- A comment above the export says when it is used, and what is used instead when it does not fit. `livery guide <name>` prints it, and an agent in a project reads nothing else before it chooses.
- A rule in `RULES.md` names it when an agent uses it wrongly without one.

**See it.** `/parts` of both styles, and [`select.tsx`](../styles/ledger/components/select.tsx) for the comment: "One of a list that is known by heart. For a longer list, or one of people, there is Combobox."

**The official styles today.** Both have all 53 components. When to use one is said briefly. In Ledger 38 of the 53 have a comment above the export, in Docket 41, and most of these say what the part is. Only a few name what to use instead. The rules of Ledger name ten of the components, those of Docket fifteen.

## Flows

**The question.** What happens from the first press to the result, for each thing that people do?

**Handed in.** The section "Interaction" of `RATIONALE.md`, with a sentence or more for each action in the table. The pages that do it.

**Enough when** each action says where it begins, what is seen at once, what says that it is done, how it is taken back, and what happens when it fails.

| Action | What has to be answered | Tried by |
| --- | --- | --- |
| Create | Where does it begin, on which surface, what is filled in already, and where is one afterwards? | `form.add`, `form.find`, `form.day`, `form.files` |
| Edit | On the same form as creating, or in place? When is it saved, and how does one see that it is not saved yet? | `object.edit`, `settings.save`, `settings.undo` |
| Remove | Is it done and taken back, or asked about first? Where does one land? | `object.remove` |
| Act on one or on many | Where do the actions of a row stand, and those for several? What happens to a row that no longer fits the list? | `overview.act`, `list.tick`, `list.act`, `list.row-act`, `object.act` |
| Filter and sort | What says that a list is narrowed, and what brings all of it back? | `list.state`, `list.many-states`, `list.filter`, `list.sort`, `list.sort-all`, `object.parts-sort` |
| Search | In the list, and over everything? What is there before the first letter? | `list.search`, `frame.find`, `frame.commands` |
| Empty | What will be here, and what puts the first one here? | `list.empty` |
| Loading | What is known already and stays in sight? | `list.loading` |
| Wrong | What failed, what is still true, and what can be done now? How is this told apart from empty? | `list.failed`, `form.wrong`, `form.leave`, `frame.lost`, `object.missing` |
| Sign in | What is said when it fails, without saying which part was wrong? | `sign-in.enter`, `sign-in.wrong` |

**See it.** The example application of both styles does every line of the table that the style has. Create and remove an experiment in each of them: Ledger opens a dialog over the list, and Docket a page.

**The official styles today.** The flows are built and tested, and not written down as flows. "Interaction" is a list of eight points in Ledger and eleven in Docket. It covers taking back, asking first, checking a form and the keys. How something is created from the first press to the last stands in no document. It has to be read from the pages.

## Pages

**The question.** What stands where on each kind of page, and what does that make harder?

**Handed in.** `recipes/`, and `recipes` in `style.json`. The section "Page composition", which speaks of no colour. The example application with all of its addresses.

**Enough when**

- Every question in [Recipes](recipes.md) has an answer in the rationale and in the page.
- Every address of [the example](../example/README.md#pages) is drawn, at 1440 and at 390 pixels, in light and in dark.
- Each page works with nothing in it, with one thing, with the usual number and with far too many, and with a name of sixty characters.
- These capabilities are there or have a reason: `frame.reach`, `frame.waiting`, `frame.mode`, `frame.account`, `overview.waiting`, `list.open`, `list.states`, `list.sums`, `list.kind`, `list.long-name`, `list.address`, `list.back`, `list.pages`, `list.group`, `list.beside`, `list.unfold`, `object.state`, `object.next`, `object.parts`, `object.course`, `object.history`, `object.copy`, `public.read`.

**See it.** Section 3 of both rationales. An object takes the place of its list in Ledger. In Docket the list draws together beside it.

## Content and words

**The question.** How does the interface speak, and how are names, numbers, times and errors written?

**Handed in.** The section "Words" of `RATIONALE.md`, and the rules in `RULES.md` that are about words.

**Enough when** a person who writes a text for a project in this style finds an answer for each of these: a title, a button, a question before something is lost, an error, an empty page, a message that something was done, a state, a number with its unit, a time, a missing value, a name that is too long. The style itself brings no words. Whoever uses it gives every one of them, also those that are only read aloud, so that an interface can be in any language: `settings.language`.

**See it.** Section 11 of both rationales. The words of the example come from `example/` and are the same in every style.

**The official styles today.** This layer is short. Each has about ninety words on it. They settle titles, buttons, errors, missing values and units, with an example or two. How a question is asked, and what becomes of a long name, stands in other sections. How a time or a message is written stands in none.

## Accessibility

**The question.** What is kept for everybody, whatever the page?

**Handed in.** The section "Accessibility commitments", with numbers, and with a reason for every exception.

**Enough when**

- Text has a contrast of 4.5:1 on every ground, also under the pointer, and everything that is pressed is large enough. `pnpm audit-styles` measures both.
- Everything can be done with the keyboard, and the focus is always seen: `frame.focus`, `frame.skip`, `list.keys`, `form.keys`.
- A state is said in a word, and not by its colour alone.
- Nothing is lost for a person who asked for less movement or for more contrast, or who has set the page to 200 per cent.

**See it.** Section 12 of both rationales. Both name edges of fields that have less contrast than WCAG asks, and say what makes a field known without its edge.

## Charts

**The question.** What is each form of chart for, how is a value read from it, and which colours may it have?

**Handed in.** `line-chart` and `bar-chart` of the vocabulary, the values `data-1` to `data-6`, and what the style has of its own for data. The reasons stand under "Colour" and "Interaction".

**Enough when**

- The style says which chart is for a value, which for an amount and which for a state over time, and what is not drawn as a chart.
- Courses can be told apart without colour.
- A value can be read with the pointer, with a finger and with the keyboard: `object.chart`.
- What is missing in the data is seen as missing, and not as zero.
- A number of the overview leads to how it came about: `overview.figures`.

**See it.** `/parts/line-chart` and `/parts/bar-chart`. For a state over time Ledger has a row of bars of one height, `heartbeat`, and Docket one solid shape, `silhouette`. Rule 13 of Ledger and rule 16 of Docket keep these apart from charts of amounts.

**The official styles today.** The charts are built and tested in both. The rules for them are spread over "Colour", "Interaction" and "Motion", and no section brings them together. How an axis is chosen and how many courses a chart bears is written nowhere.
