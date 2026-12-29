---
name: livery-make-style
description: Make a new official Livery style in this repository, step by step from "who is it for" to a pull request, with a command that says how far it is. Use it when asked for a new style, or to go on with one that is half done. 在 Livery 仓库里从“给谁用”开始做一套新的官方样式，或者接着做没做完的样式时使用。
---

# Make a style

The steps, for work in the Livery repository. Read [Make a style](../../spec/contribute.md) first.

`pnpm progress <name>` says what is open and in which of these steps it is done. Run it at the end of every step, and first when you go on with a style that somebody else began.

**A person decides twice**: which direction, after step 3, and whether the first screen is right, after step 4. Decide everything else yourself and write it into the rationale. When nobody answers, as in a task given once, decide these two as well and go on. The table at the head of `styles/<name>/AUDIT.md` holds both: what was chosen, why, and that no person has seen it. Only what is public waits: open no issue and no pull request before they agree.

## 1. Begin the folder

```sh
pnpm install
pnpm exec playwright install chromium
pnpm new-style <name>
pnpm dev
```

Any word will do for now: `pnpm rename-style <name> <new>` changes it. `pnpm dev` shows at every address what its page is made from.

## 2. People and principles

1. Write who it is for and their tasks in order into `RATIONALE.md`, each fact marked as observed, reported or assumed.
2. Look at three to six real things that do the first task well: printed matter, instruments, boards, forms. Write down what you took and what you left. Take no code, assets or exact values.
3. Write three to five principles below it, each with what it rules out. These two sections are [the issue](../../spec/contribute.md#before-you-draw). Without one they stay there.
4. Fill in `summary`, `for`, `notFor` and `signature` in `style.json`.

Every style shows the same research station. Yours serves its own people with the data of the station. An application that it cannot show, such as one for writing, needs a kit first (`spec/kits/`, a draft). Open an issue for that and stop.

## 3. Directions

1. Read [What people can do](../../spec/capabilities.md): every direction has room for the required lines. Write what would come out if nobody thought, with [overused.md](overused.md), and give it up.
2. Find three different answers to the first task, before any colour, and write a [decision record](decision-record.md) for each.
3. Build the first screen of each outside of the repository, and [compare them](decision-record.md#compare) with each other and with the official styles.

**Stop. A person chooses one** of the three. Say what each costs and which you would take.

Then give the style its name, one plain word, not that of a product, and write the eighteen `decisions` into `style.json`, their positions under `taken` in `spec/difference.json`, and "Page composition" into the rationale, without a word about colour.

## 4. The first screen

1. Fill `values/` for this one screen. [A reason](../../spec/reasons.md) rules something out, or the value is marked as taste.
2. Draw the frame around all addresses, and `/experiments` in it, from components and a recipe in your own folder. Take behaviour that is hard to get right from Base UI.
3. Fill in `promises`. Change `example/driver.ts` where your list works in another way than it supposes.
4. Take `pnpm pictures --style <name> --screen experiments --out <folder>`, and give them with [review.md](review.md) to another agent.

**Stop. A person approves the first screen.** What they ask for goes into the record, word for word.

## 5. All pages

An object first, then the form that adds one, the other lists and objects, the overview, the weather. Then nothing there, nothing found, loading, failed and lost. Then settings, sign-in and the public page.

For each: answer the questions of its [recipe](../../spec/recipes.md), write the section of the rationale while you still know why, and enter what is there now in `style.json`, under `components`, `recipes` and `capabilities`. A comment above each component says when it is used and what is used instead. Look at the page beside the first screen, at both widths, in light and in dark.

## 6. The page of parts

`/parts` shows every component in its states, each in an element with `data-part="<name>"`. `/parts/<name>` shows one alone, and what lies over a page is open there. One table there can be ticked, and one row opens a dialog.

## 7. Something new

Build a page that neither the example nor the specification has, from the parts alone. Do not keep it. When it needs a new value, the style lacks a decision: make it there.

## 8. Rules, and what is left of the reasons

Write `RULES.md` from mistakes that were made: what goes wrong without the rule, a wrong and a right example. "Set up" says what a project does first. Then the last three sections of the rationale.

## 9. Measure

Write the result of every [check](../../spec/checks.md) into `AUDIT.md`, with who found it. See each script fail once on a fault you put in. Follow twenty values at random to their reasons. A reason that you make up now does not count.

## 10. Other eyes

1. A new agent sees only pictures and answers [review.md](review.md).
2. `pnpm pair <name> <other> --out <folder>` takes the pictures for [the three tests](../../spec/difference.md#three-tests).
3. An ordinary model gets one plain sentence and an empty project, once with the style and once without.

A style that is confused with another, or whose page is no better than the one without it, is not handed in. Write down why.

## 11. Hand in

`pnpm pictures --style <name> --examples` writes the pictures of the style. Set the version to 1.0.0 in `style.json` and `package.json`, write `CHANGES.md` (`## 1.0.0, 29 December 2026`), change [the files outside of the folder](../../spec/contribute.md#what-changes-outside-of-its-folder), and open the pull request.
