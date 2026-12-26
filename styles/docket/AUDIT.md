# Docket: what the checks found

Version 1.0.0, 26 December 2026, with the example application. The numbers are those of [Checks](https://github.com/openlinkos/livery/blob/main/spec/checks.md). "Script" means `pnpm test` or `pnpm audit-styles`. "Agent" means the agent that made the style, looking at pictures. "Another agent" means a vision model that saw only the pictures and was not told which style is which. No person has judged anything yet.

## Reasons

| No. | Result | By |
| --- | --- | --- |
| 1 | Twenty values and placements were drawn at random. Nine had no design in them, such as `display: flex`. Five led to a reason. Three did not (the thickness of a chart line, the underline of a link, the height of the public picture), and the rationale was completed. Two are taste, both distances. One was a mistake: the link that skips the navigation had the colour of the main action, against principle 4. It was corrected. | Script drew, agent |
| 2 | Not done | |
| 3 | Two pages broke a rule. A chart without a single value was an empty plane, and now says "No readings yet" in large words. A message covered the bar at the foot on a phone, and now stands above it. | Agent |
| 4 | Passed against Ledger 1.0.0. See the next section | Script, another agent |

## Difference from Ledger

| Test | Result |
| --- | --- |
| Values exchanged | 10 of 10 pairs. The pages of Ledger in the colours, the font and the corners of Docket beside the real Docket, in both modes. Each pair in a random order, with one picture of Docket as the pattern |
| Without colour and text | 10 of 10 pairs. Both styles in grey, with bars for text |
| In words | Two agents described one style each, without colour, font or radius. The descriptions share no sentence. The word "dense" stands in both, for the rows of a list |

[Values exchanged](audit/values.jpg) shows Ledger with the values of Docket on the left and Docket on the right. [Without colour and text](audit/blocks.jpg) shows Ledger on the left and Docket on the right. `pnpm pair docket ledger --out <folder>` takes all of them again.

One vision model named all twenty pairs, and the pattern showed it what to look for. That is easier than what a person does who has seen a style once.

## Tasks

| No. | Result | By |
| --- | --- | --- |
| 5 | Take in a matter, decide it, take the next: the first page has the most pressing one open, its answer is at the end of the foot, and the next is one press away. See what waits: the column beside it. Compare many: a press on the head of a column. No step failed. An order across all groups is not possible, as section 13 of the rationale says | Agent |
| 6 | An experiment is found, opened, decided, followed by the next one and left with the keyboard, and the focus returns to its row | Script |
| 7 | Named first from a picture 1000 pixels wide: the seismometer array, because of the plane of its group, and then the two with gaps. The same agent could not tell what the depth of a cut in a silhouette means, and took "90%" beside a stopped experiment for a good sign at first | Another agent |

## What is seen

| No. | Result | By |
| --- | --- | --- |
| 8 | With the desk, a list, a matter and a dark list blurred by 8 pixels, the planes of what is wrong, the main action and the title are found first, in this order | Agent |
| 9 | Failed at first: in grey, the planes of "wrong" and "soon" had the same tone in dark, and the first and third course of a chart in both modes. Their lightness was changed. Now passed in grey, where each state has its word too, and with simulated blindness to red and to green | Agent |
| 10 | Passed on 80 pictures of 20 screens | Script |
| 11 | Passed. Sizes 13, 15, 20, 32, 40, 56, the name of a matter at 44 to 87, and one word that fills a plane at 68 to 274; weights 470, 650, 780; corners 22 | Script |
| 12 | 13 rows, as promised | Script |
| 13 | The same place on every list at 1440 pixels, 20 from the right edge of the window and in the bar at the foot | Script |

## What is measured

| No. | Result | By |
| --- | --- | --- |
| 14 | Lowest 4.90:1 in light and 4.86:1 in dark for the pairs that the script knows. Computed for every pair of values that can meet, the lowest is 4.6:1. By APCA, text that is read has at least Lc 57 in light and Lc 71 in dark | Script |
| 15 | Lowest 3.5:1 in light and 4.5:1 in dark. The planes of "soon" and "well" have 1.6:1 to 1.7:1 against the page in light, with their word on them. The rationale gives the reason | Script |
| 16 | Nothing found on 80 pictures of 20 screens | Script |
| 17 | Passed | Script |
| 18 | Failed at first between the two widths. At 768 pixels a list fell apart when its groups were folded, and at 1280 the names of the two parts of a chart were cut. On a phone the way to the next flight lay under the button of the menu, which no check saw until buttons were looked at too. Now passed at 390, 768, 1280 and 1440 pixels and at 200 per cent. A name of 61 characters breaks into two lines at 1440 and into three at 390 on its page, and is cut off in a list | Script, agent |
| 19 | Nothing moves | Script |
| 20 | 1.2:1 in light and 1.4:1 in dark, with the reason in section 12 of the rationale. When the system asks for more contrast, a line of ink goes around each field | Agent |

## Movement

| No. | Result | By |
| --- | --- | --- |
| 21 | None is longer than 900 ms, apart from what repeats while something goes on. Each has its line in the table of the rationale | Script, agent |
| 22 | A second press during the movement of a page is followed | Script |
| 23 | Nothing moves and nothing is missing | Script |

## Files

| No. | Result | By |
| --- | --- | --- |
| 24 | Nothing found | Script |
| 26 | Read through once | Agent |
| 27 | Passed without an exception | Script |
| 28 | A small application of bridge inspections was built with two lists and one matter. It looks as it should at both widths and in both modes, and `livery check` finds nothing. The agent that built it corrected two things in the style: the height of a short list, and the edge of names on a phone. Both corrections are in the style now. An application of eight pages was then given Docket in place of Ledger, and [its report](https://github.com/openlinkos/livery/blob/main/trials/loans.md) names what was lost and what had to be corrected | Another agent |

## Not checked

- With a screen reader, in Safari and in Firefox. All checks ran in Chromium.
- On a real phone. The pictures at 390 pixels come from Chromium with a touch screen.
- Whether the large planes tire somebody who has them open all day.
- With more than a few hundred rows.
- In a language that is written from right to left, and in Chinese beyond single names.
