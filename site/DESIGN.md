# The site: design decisions

What livery.openlinkos.com is, how it looks, and why. When something on a page fits no rule here, it goes or the rule is added.

## What it is

**The site of a design system, dressed by that system.** Every page is a Livery project: it wears one style, and the control at the top of each page puts the whole site into the other one. That is the claim of Livery, and the site is the first proof of it.

So the site has no look of its own. It decides what stands where, how large the words for reading are, and what it says. Colour, font, corner, line, shadow, density, icon and movement come from the style.

## Principles

1. **One coat, everywhere.** The document wears the chosen style, not a specimen on it. There is one exception, and it is an address: `/styles/<name>` always wears the style that it is about.
2. **The site does not know what it wears.** No rule of the site names a style, and none has a colour, a font or a radius of its own. A new folder in `styles/` is offered, shown, photographed and documented without a line of code here.
3. **Content is the decoration.** There are no illustrations, no patterns and no large fields of colour. What there is to look at is a running page, a real picture of a real screen, the real output of a command, or a table of values.
4. **Calm where it explains, dense where it shows.** Text has air and one column. A console, a table and a list of tokens are as close as the style makes them.
5. **Words say what one gets done, then how.** A number, a command or a file name stands where an adjective would. See [Words](#words).
6. **Say how it is.** Nothing is published yet, and commands are missing. The site says so where one would otherwise believe something else.

## Layers

| Layer | What is in it |
| --- | --- |
| `livery.tokens`, `livery.components`, `livery.style` | Livery and the style. The site changes nothing in them. |
| `livery.brand` | The mark and its accent, `src/brand`. They belong to Livery the project and stay the same in every style. The accent is on the mark and nowhere else. |
| `livery.project` | Everything of the site. Only token roles, and the sizes below. |

## What the site decides

A console has no page to read, so the roles of the specification end at the title of a page. These are decided here, in `src/frame/frame.css`, and are the same in every style. The weight and the font still come from it.

| What | Value |
| --- | --- |
| Headline of the first page | 36 to 60, line 1.08. Chinese 32 to 54, line 1.24 |
| Headline of a section of it | 26 to 34, line 1.18 |
| Title of a page | 28 to 34 |
| Heading in a text | 20, and 17 for the next level |
| Text for reading | 15 on 1.65. Chinese 15 on 1.8 |
| Lead | 17 on 1.6 |
| Width of the page | 1280, with a margin of 16 to 80 |
| Width of a line of text | 672 |

Chinese is set on purpose: no negative tracking to speak of, more height for each line, line breaks by meaning, no capitals and no italics.

## Skeletons

- **Home**: what one gets done → one page with its code and the one file that names its style, both changing when the style does → `livery check` on a page that is tied to one look → the words of a prop → the finished screens → the styles → how one starts, and how far it is.
- **Get started**: what works today → what to say to an agent → six steps, each with the command or the file and what comes out of it.
- **A page to read**: the pages of its area at the side, the text, what is on this page. In a narrow window the first two stand in the menu, and the last one goes.
- **An example**: its name, a frame with the thing in it, its code below in the same frame.
- **A component**: its first example at work → when to use it and when not → the examples of its document, each running above its code → every state and size → props, wording, states, keys, accessibility → what to do beside what not → what a style can address.
- **A foundation**: what holds, in a sentence or three → the thing itself in the style that one wears → the rules. Where a value matters, it stands beside the specimen.
- **A pattern**: the question → one screen that answers it, running when somebody asks for it → what to do and when → more screens.
- **Examples**: every screen as a picture, by page. The usual state is large, the others stand beside it.
- **A style**: what it is and for whom → real screens → colour in light and dark → type → space → shape → conditions and charts → movement → icons → how one puts it on → every decision with its reason.
- **A screen that fills the window**: the product, and one bar of the site at its foot.

## Movement

What moves shows something: the coat changes, a figure counts, a chart is drawn, a row finds its new place. Nothing moves to decorate.

| Moment | What moves |
| --- | --- |
| Another style | The page in its new coat is laid over the old one from the side where one begins to read, behind a straight edge, in 620 ms. Nothing on it changes its place unless the style has other sizes. |
| Another mode | The two pictures cross in 240 ms. |
| Pointing at a picture that leads somewhere | It comes up by 3 px and its edge gets stronger. |
| Everything else | As the style says it, through Livery's own components. |

Only `transform`, `opacity` and `clip-path` move. Whoever asks the system for less movement gets everything at its place.

## Words

For every sentence of the site, in both languages.

- What the reader can do stands first, then how it works.
- Numbers, commands, file names and what one sees, instead of adjectives.
- No slogans, no rows of three that sound alike, no exclamation marks, no emoji.
- Never: seamless, powerful, robust, leverage, empower, unlock, effortless, cutting-edge, "not just X but Y", "Whether you're …".
- Chinese is written, not translated. Never: 赋能、助力、一站式、全方位、无缝、极致、轻松、让……变得简单、值得一提的是、总的来说.
- An English sentence does not stand on a Chinese page. Names and code stay as they are. The documents of the specification are written in English and have their Chinese in `translations/`. One is there in English only, the decisions, and says so.

`test/words.test.ts` looks for the words that are not allowed.

## What Livery has no word for

Built here on the token roles, because a site to read needs it and a console does not. Every style dresses it without knowing it. Each is a candidate for the specification.

| What | Where |
| --- | --- |
| Large type and type for reading: headline, lead, text | `src/frame/frame.css` |
| The layout of a documentation: areas, text, on this page | `src/parts/Doc.tsx`, `Here.tsx` |
| Text of a document: headings, lists, tables in it | `src/parts/Prose.tsx` |
| An example with its frame and its code | `src/parts/Example.tsx` |
| What to do beside what not | `Rules` in `src/pages/component.tsx` |
| A row of pictures with a name and a line each | `src/parts/PartTiles.tsx` |
| Words to hand to an agent, and the page as text | `src/parts/Ask.tsx`, `PageText.tsx` |
| Code to look at, with its words told apart and lines marked | `src/parts/Source.tsx` |
| The head and the foot of a site | `src/frame/Header.tsx`, `Footer.tsx` |
| A picture that follows light and dark, and leads somewhere | `src/parts/Shot.tsx`, `.tile` |
| Values of a token as a list with a specimen | `Ledger` in `src/style/specimens.tsx` |
| A table of plain text, which wraps | `PlainTable` in `src/foundations/topic.tsx` |
| Something that waits until one is near it | `src/parts/Near.tsx` |
| A menu entry that names what stands behind it in a second line | the family menu in `src/frame/FamilyMenu.tsx` |

## Never

- A colour, a font or a corner that no role gives.
- A rule that names a style.
- Two running consoles on one page.
- A headline that says how good something is.
