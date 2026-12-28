---
name: livery-make-style
description: Make a new official Livery style in this repository, step by step from "who is it for" to a pull request, with a command that says how far it is. Use it when asked for a new style, a new look for Livery, or to go on with a style that is half done. 在 Livery 仓库里从“给谁用”开始做一套新的官方样式，或者接着做没做完的样式时使用。
---

# Make a style

These are the steps. [Make a style](../../spec/contribute.md) says where to begin, what is handed in and when a style is taken in. Read it first.

For work in the Livery repository itself. A project that only uses a style needs the other skills.

`pnpm progress <name>` says at any time what is open, and in which of these steps it is done. Run it at the end of every step. When you go on with a style that somebody else began, run it first.

**A person decides twice**: which direction, after step 3, and whether the first screen is right, after step 4. Decide everything else yourself, write it down and go on. When there is nobody to ask, decide these two as well: write into the record what you chose, why, and that no person has seen it. Then go on.

## 1. Begin the folder

```sh
pnpm install
pnpm exec playwright install chromium
pnpm new-style <name>
pnpm dev
```

The name is one plain word in small letters, and not the name of a product. Open `http://127.0.0.1:4750/view/<name>/`. Every address shows what its page is made from. [`example/README.md`](../../example/README.md) lists the addresses, the data and the actions.

## 2. People and principles

1. Write who it is for, in which place and how often, and their tasks in an order. Mark each fact as observed, reported or assumed.
2. Look at three to six concrete things that do the first task well: printed matter, instruments, boards and forms of a trade. They give more than products of the same kind. Take one thing from each, and write down what you took and what you left. Take no code, no assets and no exact values. A page whose `robots.txt` refuses is not read.
3. Write three to five principles, each with what it rules out.
4. Fill in `summary`, `for`, `notFor` and `signature` in `style.json`.
5. Open the issue that [Make a style](../../spec/contribute.md#before-you-draw) asks for.

The example is the research station Fulmar in every style. Your style is for other people, and it has to serve their first task with the data of the station: experiments that stop, flights that wait, stock that runs out. A kind of application that the station cannot show, such as writing, needs a kit first. `spec/kits/` holds the draft of one, and no test reads it. Open an issue for that instead of going on.

## 3. Directions

1. Write what would come out if nobody thought, with the list in [overused.md](overused.md), and give it up.
2. Find three different answers to the first task, before any colour. For people who hand work to agents three were: when it happened, said in words, and the thing itself.
3. Give each a record: [decision-record.md](decision-record.md). It has a position for each of the eighteen decisions, from [`spec/difference.json`](../../spec/difference.json), or a new one that you add there.
4. Build the first screen of each outside of the repository: the list `/experiments` with its frame, in light and dark, at 1440 and 390 pixels. Take the data from the running example, and try it with no record, with one, with the usual eighteen and with two hundred.
5. Compare them with each other and with the official styles:

```sh
node skills/livery-make-style/scripts/first-screen.mjs <address> --name <direction> --out <folder>
node skills/livery-make-style/scripts/first-screen.mjs http://127.0.0.1:4750/view/ledger/experiments --name ledger --out <folder>
node skills/livery-make-style/scripts/first-screen.mjs http://127.0.0.1:4750/view/docket/experiments --name docket --out <folder>
node skills/livery-make-style/scripts/distance.mjs <folder>
```

6. Open `thumbnails.png`. When two are confused at a glance or in grey, replace one.

**Stop. A person chooses one**, from the three side by side, with what each costs and with the one that you would take. "A, with the colours of C" is a choice. "None" leads back to the second point.

Then write the answers to the eighteen decisions into `style.json`, their positions into `spec/difference.json`, and "Page composition" into the rationale, without a word about colour. Put what the person said into the record, word for word, with what the style never does and what was given up.

## 4. The first screen

1. Fill `values/` for this one screen. A value needs a reason that rules something out, or the word taste: [How a reason is written](../../spec/reasons.md).
2. Draw the frame around all addresses, and `/experiments` in it. Write the recipe and the components for it in your own folder, and take the behaviour that is hard to get right from Base UI.
3. Fill `promises` in `style.json`, and change `example/driver.ts` where your list does not work as it supposes.
4. `pnpm progress <name>` now tries what people do on this page. Finish this screen before you begin another.
5. Take its pictures with `pnpm pictures --style <name> --screen experiments --out <folder>`, and give them with [review.md](review.md) to another agent, without your opinion. Correct what remains after you have tried to disprove it.

**Stop. A person approves the first screen.** What they ask for goes into the record, word for word.

## 5. All pages

One address after the other, each with the components and values that it needs:

1. An object, `/experiments/<id>`, and the form that adds one.
2. The other lists and objects, the short forms, the overview, the weather.
3. Nothing there, nothing found, loading, failed, and an address that does not exist.
4. Settings, sign-in, the public page.

For each page:

- Answer the questions of its recipe, first in the page and then in the rationale.
- Write the section of the rationale that you have just decided, while you still know why.
- Enter in `style.json` what is there: `components`, `recipes`, and `capabilities` with `has`, `stands-in` or `has-not`. A name that your style does not need goes under `without`, with what to use instead.
- Write above each component when it is used, and what is used instead when it does not fit.
- Look at it beside the first screen, at both widths, in light and in dark, and run `pnpm progress <name>`.

## 6. The page of parts

`/parts` shows every component in its states, each in an element with `data-part="<name>"`. `/parts/<name>` shows one alone, and what lies over a page is open there. The site and the tests take the components from these addresses.

## 7. Something new

Build one page that neither the example nor the specification has, from the parts alone, and do not keep it. When it needs a new value, the style lacks a decision: make it in the style.

## 8. Rules, and what is left of the reasons

Write `RULES.md` from mistakes that were made. A rule says what goes wrong without it and shows a wrong and a right example. Leave out what a capable model does anyway. Then write "Accessibility commitments", "Known weaknesses and rejected alternatives" and "Decision index".

## 9. Measure

Go through [Checks](../../spec/checks.md) and write each result into `AUDIT.md`, with who found it. `pnpm progress`, `pnpm audit-styles`, `pnpm press` and `pnpm check-styles <name>` answer those that a script can judge. See each script fail once on a fault that you put in.

Take twenty values at random and follow each to its reason. A reason that you make up now does not count.

## 10. Other eyes

1. A new agent sees only pictures and answers [review.md](review.md). It changes nothing. The result is one of: take the pictures again, do it over, correct, pass.
2. `pnpm pair <name> <other> --out <folder>` takes the pictures for the tests of [How styles differ](../../spec/difference.md#three-tests).
3. An ordinary model gets one plain sentence and an empty project, once with the style and once without. The page has to be recognised as the style and has to be better than the other. Whoever compares does not know which is which.

When the style is confused with another one, or when the page of the ordinary model is no better with it, it is not handed in. Write down why. The record stays useful.

## 11. Hand in

1. `pnpm pictures --style <name> --examples` writes the pictures that go with the style.
2. Set the version to 1.0.0 in `style.json` and `package.json`, and write `CHANGES.md`.
3. Change the files outside of the folder that [Make a style](../../spec/contribute.md#what-changes-outside-of-its-folder) lists.
4. Open the pull request, with a list and an object in light and in dark, and with what you have not checked.
