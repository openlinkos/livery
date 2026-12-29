# Make a style

For a person or an agent that designs, and has not worked on this project before. This page says where to begin, what is handed in, how you see how far you are, and when a style is taken in. The steps themselves are in the skill [`livery-make-style`](../skills/livery-make-style/SKILL.md), and a person can follow them as well as an agent.

To give the work to an agent, open it in a clone of this repository and say who the style is for and what they do first:

> Read spec/contribute.md and make a new style, for nurses who hand a ward over to the next shift.

## Where to begin

Begin with three things, in this order:

1. **People and their first task.** Who are they, and what do they do first when they come? Ledger is for finding what is wrong among many things, and Docket for taking one matter after the other. A style with another first task becomes another style by itself.
2. **One concrete thing** that does this job well already. It can be a timetable, a gauge, the chart at the end of a hospital bed, a board in a workshop, a musical score. Look at how it is divided, what is large in it and how it shows what is wrong. Take one principle from it, and no picture.
3. **The eighteen decisions** in [How styles differ](difference.md). At least nine have to be different from every official style, and four of them among the first eight. The required lines of [What people can do](capabilities.md) hold whatever you decide, so read them before you choose. In every style a list can be searched, narrowed, sorted, ticked and gone through with the keyboard, and each kind of record has a sign and a word.

These two beginnings lead back to what is there already:

- **A word for a look**, such as calm, modern or premium. Every value can be defended with it, so it decides none.
- **The source of another style.** With other colours, fonts and corners on its parts it becomes a variant of that style. A project that wants one changes the files in `values/` of its own copy, and nothing has to be handed in here.

You need no other style to have something on the screen. `pnpm new-style <name>` makes a folder in which nothing is drawn. The example application runs in it from the first minute, and each address shows the questions of its page, its data, its words and what the tests do there. You replace one address after the other.

## Before you draw

[Open an issue](https://github.com/openlinkos/livery/issues/new?template=new_style.yml) with the first two sections of the rationale: who it is for, and the principles with what each rules out. From these it can be said whether the style is far enough from the others, before the work of drawing begins. You need not wait for an answer to go on.

The text is written into `styles/<name>/RATIONALE.md` first, and copied from there. An issue is public, and so is a pull request. An agent shows the text to the person it works for and opens neither before they agree. Without an issue the text stays in that file, and is copied to the head of the pull request at the end.

A person chooses the direction and approves the first screen. `styles/<name>/AUDIT.md` has a table for both, "Two decisions": what was chosen, why, and by whom. When nobody answers, the agent decides and writes there that no person has seen it.

## What to read, and when

| Before you | Read |
| --- | --- |
| Begin | This page, [What a style is](style.md) for the files, [The layers of a style](layers.md) for what each part has to say |
| Decide anything | [How styles differ](difference.md), [What people can do](capabilities.md) for what every style has to have room for, and [How a reason is written](reasons.md) |
| Draw a page | [Recipes](recipes.md) for the questions that it answers, [the example application](../example/README.md) for its data and words, and `tested` in [`capabilities.json`](capabilities.json) for the names and roles that the tests look for on it |
| Write a component | [Vocabulary](vocabulary.md) for its name |
| Hand in | [Checks](checks.md) |

Look at the pages of [Ledger](../styles/ledger) and [Docket](../styles/docket) with `pnpm dev`, and read their rationales. Leave their source closed until your own first screen stands. After that, open it for a single question, such as how the arrow keys go through a list. The format of `style.json` is in [the schema](style.schema.json).

## How far you are

```sh
pnpm new-style <name>   # once: the folder, with nothing filled in
pnpm dev                # shows it at http://127.0.0.1:4750/view/<name>/
pnpm progress <name>    # what is there, what is missing, what comes next
```

The name can wait until the direction is chosen. `pnpm rename-style <name> <new name>` changes it in the folder and in the files outside of it, as long as the version is below 1.0.0, and lists the places where the old word is left. To give a style up, delete its folder, take back `preview/package.json`, `preview/src/styles.ts`, `spec/difference.json` and `pnpm-lock.yaml` with `git restore`, and run `pnpm install`.

`pnpm progress` goes through [the layers of a style](layers.md). It names the sections, values and components that are missing, tries every capability whose page is drawn, and measures those pages. For a test that fails it says what was tried, what was expected and at which width, so that you need not read the tests. It sees that a text is there, and not whether it is any good. `--files` looks at the files alone and takes a second.

`pnpm typecheck` and `pnpm lint` pass at every step. `pnpm test` holds each style in the folder to everything, so it fails for yours until it is complete. Until then, what it says about the other styles still has to pass.

## When a style is taken in

1. `pnpm progress <name>` finds nothing open, and the version is 1.0.0.
2. It is far enough from every other style, and the pictures of `pnpm pair <name> <other> --out <folder>` have passed [the three tests](difference.md#three-tests).
3. `pnpm build`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm press` and `pnpm check-styles <name>` pass.
4. Somebody who did not make it has looked at its pictures with [the questions for the review](../skills/livery-make-style/review.md). What they found is corrected, or `AUDIT.md` says why not.
5. An ordinary model was given one sentence and an empty project. The page that it made is recognised as the style ([check 28](checks.md#files)).
6. Every font and every other work of other people has a licence that allows it to be passed on, and `LICENSES.md` names it. The code, the assets and the values are your own.

No script can say whether somebody would choose the style. A maintainer looks at the pictures for that. A complete style can be refused when it is taken for another one at a glance.

## What changes outside of its folder

| File | What is added | By |
| --- | --- | --- |
| `preview/package.json`, `preview/src/styles.ts`, `pnpm-lock.yaml` | The style, so that the preview shows it | `pnpm new-style` |
| `spec/difference.json` | Its position in each decision, under `taken` | You |
| `.github/workflows/ci.yml` | Its name in the two lists `style: [...]` | You |
| `test/parts.test.ts` | Under `drawings`, each component that shows a value where a finger taps it, with the element that is tapped. Without a line this test looks at nothing in your style | You |
| `README.md` | One line in the table of styles | You |
| `.github/ISSUE_TEMPLATE/bug_report.yml` | Its name in "Which part" | You |
| `site/content/zh/styles/<name>/` | The Chinese texts of `style.json` and of the documents, apart from `LICENSES.md` | You, when you write Chinese. Otherwise say so in the pull request |

The site takes everything else from the folder. Until the version is 1.0.0 it leaves the style out, so that a draft does not stop the build.

## Send it

Open a pull request as a draft as soon as the first page stands. Put four pictures into it: a list and an object, in light and in dark. Say what you have not checked. `CHANGES.md` begins with 1.0.0 and says what the style is. Its heading has the version and the day in English, `## 1.0.0, 29 December 2026`, because the site reads both from it.
