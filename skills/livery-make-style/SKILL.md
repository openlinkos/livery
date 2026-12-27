---
name: livery-make-style
description: Make a new official Livery style in this repository, from one sentence such as "a style for podcast apps" to a published folder under styles/. Stops for a person exactly twice - to choose one of three directions, and to approve the first screen. 在 Livery 仓库里从一句话做出一套新的官方样式时使用，只在选方向和批准首屏时停下来问人。
---

# Make a style

For work in the Livery repository itself. A project that only uses a style needs the other skills.

A person decides twice: which direction, and whether the first screen is right. Everything else you decide, write down and go on. Do not ask in between, and do not go past one of the two points without an answer.

Steps 1 to 3 were followed once as they stand here. The later ones come from how Ledger and Docket were made and have not been followed in this form.

## 1. Subject

Write one line of character and one line about who it is for. Look in `spec/kits/` for the genre. When there is no kit, write it first: the tasks in order, each with a test of "done", what people can do, the words for states, and an example with data for four volumes (none, one, usual, extreme) and for fixed moments. Take an example in which things have different forms and something is at stake.

## 2. References

Three to six for each direction. Measure them in a browser: fonts, sizes, colours, a picture. Take one thing from each, and write what was taken and what was left. No code, no assets, no exact values. A page whose `robots.txt` refuses is not read, and the record says so. Look outside the genre: printed matter, instruments and tools of a trade give more than products of the same kind.

## 3. Three directions

1. Write what would come out if nobody thought, with the list in [overused.md](overused.md), and give it up.
2. Find three different answers to the first task, before any colour. For the agent workspace they were: when it happened, said in words, and the thing itself.
3. Give each a record: [decision-record.md](decision-record.md). Choose a position for each of the eighteen decisions from [positions.json](positions.json), or add one.
4. Build the three first screens for real, outside the repository, on one engine with the data of the kit: light and dark, 1440 and 390 pixels, with movement, and everything that can be pressed answers. Choose fonts by looking at the words of the kit set in them.
5. Look at all four volumes. The extreme one breaks first.
6. Run `node skills/livery-make-style/scripts/first-screen.mjs <address> --name <name> --out <folder>` for each, then `node skills/livery-make-style/scripts/distance.mjs <folder>` with the pictures of the official styles beside them. Open `thumbnails.png`. When two are confused at a glance or in grey, replace one.
7. Put the three on one page, usable side by side and alone in the window, with what each costs. Say which one you would take, and why, in two sentences. Test the built page and not the development server: a build has already dropped a font without a message.

**Stop. A person chooses one.** An answer such as "A, with the colours of C" is a choice. "None" leads back to the second point.

## 4. Record

Complete the record of the chosen direction: what the person said, word for word, what the style never does, and what was given up from the other two. Every later page is held against it.

## 5. First screen

Finish this one screen and no other. Then give the pictures and [review.md](review.md) to another agent, without your opinion. Correct what remains after you have tried to disprove it.

**Stop. A person approves the first screen.** What they ask for goes into the record, word for word.

## 6. All pages

First the other areas of the kit, then settings, forms and sign-in, then the page of parts. Hold each beside the first screen. Every page exists at four volumes. `spec/contribute.md` names the files and `spec/recipes.md` the questions.

## 7. Something new

Build one page that neither the kit nor the specification has, from the parts alone. When it needs a new value, the style lacks a decision: make it in the style.

## 8. Rules

Write `RULES.md` from mistakes that were made. A rule says what goes wrong without it and shows one right and one wrong example. Leave out what a capable model does anyway.

## 9. Measure

Go through `spec/checks.md` and write `AUDIT.md`. See each script fail once on a fault that you put in. A number that cannot tell two styles from two pages of one style proves nothing: leave it out.

## 10. Other eyes

A new agent sees only pictures and answers [review.md](review.md). It changes nothing. The result is one of: take the pictures again, do it over, correct, pass.

## 11. An ordinary model

A smaller model gets one plain sentence and an empty project, once with the style and once without. The page has to be recognised as the style and has to be better than the other. A person or another agent compares pictures without knowing which is which.

## 12. Publish

Take the pictures from the code, write `CHANGES.md`, and open a pull request with a list and an object in light and dark.

## When a style is not published

When it is confused with another style in the thumbnails, or when the page of the ordinary model is no better with it. Write down why. The record stays useful.
