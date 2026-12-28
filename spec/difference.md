# How styles differ

A new style is worth making when a person chooses it for another reason than its colours. This page says what makes the difference and how it is tested.

## Eighteen decisions

A style answers each question in one sentence, under `decisions` in `style.json`. The first eight decide what an application is like, the next seven how it looks, the last three how it feels.

| Name | The question |
| --- | --- |
| `work` | Which task comes first, and for whom? |
| `shell` | Where is the navigation, and how loud is it? |
| `main-action` | Where does the main action stand? |
| `containment` | What holds the content: one sheet, cards, panes, windows? |
| `opening` | How does an object open? |
| `numbers` | What does a number do: report, filter, lead on? |
| `state` | How is a state shown? |
| `density` | How many objects are in view? |
| `hierarchy` | What makes one thing more important than another: size, weight, lightness, room, depth? |
| `type` | Which families, and how far apart are the sizes? |
| `hue` | What does a hue say? |
| `action-colour` | What makes the main action stand out? |
| `separation` | What divides surfaces: line, tone, shadow, distance? |
| `shape` | By what rule are corners round? |
| `icons` | What do icons and pictures name? |
| `motion` | What does movement explain? |
| `touch` | How does something answer a press? |
| `voice` | How does the interface speak? |

## What two official styles must differ in

1. They begin from another first task. The rest follows from it.
2. `hierarchy` and `separation` are both different.
3. At least nine of the eighteen are different, and at least four of these are among the first eight.
4. At least one principle of the one contradicts a principle of the other.
5. Each has a signature that the other does not have, said without colour, font or radius.

Different values alone make a variant of a style, and a project can make that for itself by changing the files in `values/`.

[`difference.json`](difference.json) names for each decision the places where a style can stand, and where every official style stands. A new style adds its own places there. `node skills/livery-make-style/scripts/distance.mjs` counts how many decisions differ, and `pnpm progress <name>` counts them as well.

## Three tests

| Test | How it is done | Passed when |
| --- | --- | --- |
| Values exchanged | The new style's colours, fonts and corners are put on the other style's pages and shown beside the real new style | At least nine of ten viewers name the real one |
| Without colour and text | Both styles in grey, each text replaced by a bar, the same data | The same |
| In words | Each style is described without colour, font or radius | The two descriptions share no sentence |

The viewers may be people or a vision model that sees each pair in another order. `pnpm pair <new> <other> --out <folder>` takes the pictures of the first two tests, for every screen of the example and in one mode at a time.
