---
name: livery-review-ui
description: Judge how pages of a project with a Livery style look, and find what a measurement cannot find - weak emphasis, empty or crowded parts, a page that is not recognised as the style. Use it after pages were built or changed, or when asked whether the interface looks good. 检查用 Livery 风格做的页面好不好看、像不像这套风格、哪里空或挤时使用。
---

# Review the interface of this project

`livery` below stands for `node .livery/livery.mjs`, run in the root of the project.

A program finds what can be measured: contrast, words that are cut off or lie on each other, targets that are too small, a focus that is not seen. Run `livery check` first and correct what it finds. This review is about what is left.

## Rules

1. **Look at the pictures.** Do not judge from the source.
2. **Open one picture at a time.**
3. **Answer each question with yes, no or cannot tell.** A "no" names the picture and the place in it. Without a place it does not count.
4. **Do not look for cut-off words or low contrast in the pictures.** That is measured, and an eye is often wrong about it.
5. **Try to disprove each "no"** before you pass it on: open the page, measure it, or look at the source. Only what remains is a finding.
6. **When you wrote the pages yourself, let another agent do the review.** Give it this skill and the folder of pictures, and not your opinion.

## Steps

1. Run `livery look`. It takes one page of each kind and puts it beside the page of the same kind in the example of the style, at the same width. The pictures are in `.livery/out/look/`. Under the name of each picture it prints the questions for it. `dark-1.png` and those after it show the same pages in the dark, four in one picture: open these too. `livery look /address /another` takes these pages, and `--dark` shows them in the dark beside the style.
2. See whether it took each page for the right recipe. It says at the end how to correct it.
3. Go through the pictures in the printed order and answer the questions. The words over each picture say which is the project and which is the style.
4. Run `livery look` with the addresses of the pages that are left, and answer three questions about all of them: Is the main action in the same place on every list? Does the same thing have the same name everywhere? Which page is the weakest, and what makes it so?
5. Check the findings as rule 5 says.
6. When something was changed because of a finding, run `livery look` again and open the pictures of what was changed.

The two pages have other contents, so the words, the numbers and the amount of rows say nothing. Compare the composition: what stands where, what is loud and what is quiet, how close things stand, what a state looks like.

## Things that are often wrong

- The first thing one sees is a decoration and not what needs somebody.
- A list has the look of the style, and the pages behind it do not.
- Cards inside cards, or an icon before every title, where the style has neither.
- A chart or a row of figures that answers no question.
- A page with little content that stands lost in a large window.
- States that are only told by a colour.
- The phone: the main action is below the first screen, or the name of a thing takes one line for each word.

## What to write

For each finding: the picture and the place, what is wrong for the person who uses the page, and the part of the style that does it better, with its name from `livery find`. At most ten, the worst first. Then the answers "cannot tell", with what would settle them. When nothing is left, say so and name the pages that you looked at.

A finding that is a decision of the project and not a mistake goes to the person who asked, as a question.
