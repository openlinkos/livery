# What a style is

## The folder

```
<style>/
  style.json        What the style is, and where each part of it is
  RATIONALE.md      The reasons for its decisions
  RULES.md          What an agent does and does not do in it
  CHANGES.md        What changed in each version, and what a project does about it
  AUDIT.md          What the checks found, with the date
  LICENSES.md       Fonts and other work of other people
  package.json      The libraries of the components, in exact versions
  style.css         The one file that a project imports
  values/           Every value, as CSS custom properties, and how they are set on plain elements
  components/       The source of the components
  recipes/          The source of the pages
  lib/              What components and recipes share, such as the movement between pages
  fonts/            The font files
  example/          The example application of this repository, composed in this style
```

[The layers of a style](layers.md) says what each part has to say and when it is enough. `pnpm new-style <name>` makes the folder with nothing filled in.

A style MUST have all of these files. `lib/`, `fonts/` and `LICENSES.md` MAY be empty when there is nothing to put in them, and `LICENSES.md` then says so.

## style.json

It is what a program reads and what an agent opens first. [The schema](style.schema.json) describes every field. Five fields carry most of the meaning:

- `decisions` answers the eighteen questions of [How styles differ](difference.md), one sentence each.
- `values`, `components` and `recipes` map the names of the [vocabulary](vocabulary.md) to the names and files of the style. With two such maps an agent knows which part takes the place of which.
- `own` lists what only this style has, and says what it is for.
- `capabilities` says for each line of [What people can do](capabilities.md) whether people can do it in this style, or in which other way they get the same result. An official style has an entry for every line, and none is missing that is required.
- `promises` holds numbers that the style commits to, such as the sizes of text and the rows in view. The checks hold it to them.

## Values

1. Every colour, size and weight of text, tracking, corner, shadow, duration and curve MUST be a custom property in `values/`, and MUST NOT be written anywhere else.
2. Every colour MUST have a light and a dark value. The system decides which one is seen until the person chooses.
3. A value is named for its job, such as `--text` or `--line`, and not for how it looks. A comment says the job when the name cannot. A group of values begins with a comment in the form `/* ---- name: what it holds */`, and any other comment belongs to the value below it. The site shows both.
4. A distance is a value when several parts have to agree on it, such as the height of a row or the edge of a page. Every other distance is written where it is used.
5. A style MUST NOT declare a value that nothing uses.

## Components

1. The source is part of the style, and its look is the style's own. A project gets a copy and owns it.
2. Behaviour that is hard to get right comes from a library: focus, keyboard, position, dismissal. A style MUST NOT write these by hand when its library has them.
3. A component takes what it shows and what happens, in the words of the vocabulary. It takes no colour, no size and no class for its inside.
4. Every state is designed: at rest, under the pointer, pressed, with the focus, chosen, disabled, busy, wrong, empty.
5. Styles MUST NOT be written into the page while it runs. The CSS is in files, in cascade layers, so that a rule of the project wins without being more specific.
6. A style has every component of the vocabulary, or names it under `without` and says what to use instead. It MAY have components of its own.
7. A style MUST NOT import anything from outside of its folder but the libraries under `dependencies` in its `package.json`. A project gets a copy of the folder without `example/`, so whatever comes from there is missing in it. Words and records come to a component as properties. What the whole style needs from the application, such as the way to another address, comes through a file in `lib/` that the project connects once. `pnpm new-style` puts a `lib/app.ts` there for this.

## Recipes

A recipe is a page as source: a component that takes the content of a page and decides its composition. [Recipes](recipes.md) lists those that a style MUST have and the questions that each one answers.

A project composes its pages from the recipes. Where a page of the project fits no recipe, the agent composes it from the components, following the rationale.

## The example

`example/` composes every screen of the example application from the recipes. It answers two addresses more, from which the site takes its live examples:

- `/parts` shows every component under `components` and `own` in `style.json`, each in its states.
- `/parts/<name>` shows one of them alone, under the name that it has in `style.json`. What lies over a page, such as a dialog, is open there.

The tests open `/parts/table` and need two things in it. One table can be ticked, with a box in its head for all rows. And one row, not the first, has a name that is a button and not a link: it opens a dialog with the same name, and a click on any words of the row does the same.

The words and the data of these examples are those of the example application.

Everything in the example that looks as if it could be pressed does something real with the data in memory. What cannot work in an example is left out of it.

`example/driver.ts` tells the tests how to use the example where styles differ, such as how a filter is opened. `test/driver.ts` says what it contains.

## The rationale

`RATIONALE.md` has these fourteen sections, in this order:

| Section | It says |
| --- | --- |
| Who it is for | People, setting, tasks in their order, who should choose another style. Each fact is marked as observed, reported or assumed |
| Principles | Three to five in their order. Each says what it causes and what it rules out |
| Page composition | Frame and recipes without colour: what stands where, and what each page makes harder |
| Interaction | What a press does, how something is chosen, when a question is asked, the keyboard |
| Type | Families, sizes and weights, and what each is for |
| Colour | What a hue may say, how light and dark differ |
| Space and density | Heights, distances, how much is in view |
| Shape, elevation and material | Corners, lines, shadows, what may lie over what |
| Icons and imagery | What they name and where there are none |
| Motion | Each movement and what it explains |
| Words | How the interface speaks |
| Accessibility commitments | What is kept, with numbers, and every exception with its reason |
| Known weaknesses and rejected alternatives | What the style does badly, what was tried or considered, what would reopen a decision |
| Decision index | One line for each decision, with the principle it follows from and where it is in the source |

`pnpm progress` finds two things by their form. A fact about people has `(observed)`, `(reported)` or `(assumed)` after it. A principle is a paragraph that begins with `**1. The principle.**` and has "Rules out" in it.

State the decision, then the reason, then what was given up. A reason ends at a principle, and a principle at a fact about the people or their work. A decision of taste is allowed and is marked as taste. [How a reason is written](reasons.md) shows the difference with two examples.

## Rules

`RULES.md` is what an agent keeps at hand while it works. It has four parts:

1. **Signature.** One sentence without colour words that says how the style is recognised.
2. **Set up.** What a project does once before its first page: what it imports and connects, how the font is loaded so that the words do not change after the first page is drawn, and what is left to the project. `livery guide start` prints it.
3. **Rules.** Numbered, each with MUST or MUST NOT, its reason, and a wrong and a right example where the wrong one is likely.
4. **Avoid.** What an agent tends to add and the style does not have.

Rules are numbered for good. A rule that is dropped leaves its number unused, so that a reference to a rule stays true.

## Versions

A style has a version of three numbers. The first changes when a project has to change its pages, the second when parts are added, the third when something is corrected. `CHANGES.md` says for each version what a project does about it, under a heading with the version and the day: `## 1.0.0, 29 December 2026`. A build of the site stops at a heading of another form and names it.
