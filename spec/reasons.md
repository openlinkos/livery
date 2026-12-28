# How a reason is written

Every value of a style has a reason that somebody else can check. This page shows what such a reason consists of, and how to tell it from a sentence that only sounds like one.

## The five parts

1. **A problem that can be seen.** It is on a page, at a place, with a picture. "The words on a pressed button cannot be read on the amber plane in dark" is one. "It should feel calmer" is none.
2. **What must not be broken.** Two to four conditions that come from people, from a principle of the style or from a rule such as WCAG.
3. **Arithmetic.** Each condition becomes a number, and the numbers leave a range.
4. **What stays free.** Within the range every value is right. Say so, and say by what you choose: by what is there already, by eye, by taste.
5. **The value.** It comes last.

In `RATIONALE.md` the order is turned round, because a reader looks for the decision: the decision first, then the reason, then what was given up. Three sentences are often enough. The arithmetic stays in it.

## From a condition to a number

| The condition | What is calculated |
| --- | --- |
| Text can be read | The contrast with the ground that is really under it, with every layer between them, in both modes |
| As many things as the first task needs are in view | The height of the window, less what stands above the first row, divided by the height of a row |
| Two lines belong together | The distance from line to line inside a part, against the distance to the next part |
| It can be hit | The size of what is pressed with the room around it, on a touch screen as well |
| The longest name fits | The width of sixty characters in this font and size, against the width of the column |
| Two things are told apart at a glance | The ratio of their sizes, or the difference of their lightness in grey |
| Nobody waits for it | How often a day it is seen, times how long it takes |

## One that rules values out

From [Docket](../styles/docket/RATIONALE.md), section 6. The numbers can be calculated again from `values/values.css`.

- **Seen.** In Docket a state is the plane that a thing stands on. In dark these planes have a middle lightness, with white words on them. A button on such a plane has a ground of its own. On the surfaces of a page in dark that ground is a little lighter than what is around it. On the plane of a state the words on it became hard to read that way.
- **Not to be broken.** The word on a button has 4.5:1 at least. A pressed button looks different from one at rest. White words stay white, because each state has one ink.
- **Arithmetic.** White on the amber plane has 5.0:1. A ground that is lighter by 13 per cent leaves 4.0:1, and a second layer under the pointer 3.3:1. No ground that is lighter and can still be seen is left. A ground that is darker by 24 per cent has 7.3:1, and with the second layer 10.0:1.
- **Free.** Every darker ground passes. How much darker is settled by eye, on the plane where the difference is smallest.
- **The value.** `--state-press` in dark is a dark ink at 24 per cent, and `--state-press-2` one at 26.

The reason rules out a whole direction. Whoever wants a lighter ground there has to give up the contrast or the white ink.

## One that rules out a part

From [Ledger](../styles/ledger/RATIONALE.md), section 7: "A row is 46 pixels high with two lines of text. At 1440 by 900 that shows 14 objects under the counts. 40 pixels would show 16 and leave the two lines of one row as far apart as those of two rows."

The first row begins at 237 pixels, so 663 are left. The two lines of a row are 20 pixels apart.

| Height of a row | Rows in view | From the second line to the next row |
| --- | --- | --- |
| 40 | 16 | 20, as much as inside a row |
| 44 | 15 | 24 |
| 46 | 14 | 26 |
| 48 | 13 | 28 |

The reason rules out 40 and everything below it. It does not rule out 44, which shows one row more. So "above 40" is reasoned, and the last pixels are a choice by eye.

## One that rules out nothing

"The corners are 8 pixels round, which looks modern and friendly." Six and ten pixels look modern and friendly too, and so do the corners of any other style. The sentence describes the wish and not the way to the value.

## The test

Put another value into the sentence, one that a good style could have. When the sentence is still true, it is no reason for the value.

Then there are three ways to go on:

- **Look for the condition that you had in mind.** Often there is one, such as a neighbour that the corner has to fit.
- **Write down the range**, when the reason carries so far and no further.
- **Mark it as taste.** That is allowed, and it helps the next person: a value that is taste may be changed without reading the rest. Ledger writes "Large numbers have 450, because 500 looks heavy at that size (taste)", "A darker amber looks brown (taste)", and in its decision index "Geist, 13.5 pixels: taste, within what section 5 asks".

[Checks](checks.md#reasons) draws twenty values at random and allows three that are marked as taste. A reason that was made up afterwards counts as none.
