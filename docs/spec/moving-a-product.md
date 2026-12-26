# Moving a product

How a product that has CSS of its own changes over, page by page.

For a product with React 19 and Vite, `livery init` does the first section and the first step of the second. It changes the CSS in its own files, writes the file that names the style, and leaves out what it cannot read, such as Sass, with a word about it. `livery init --dry-run` shows every line before.

## First: put the old CSS into a layer

Nearly every product begins with `* { margin: 0; padding: 0 }`, outside every cascade layer. CSS outside the layers wins over all that is in one, whatever its selectors are. Livery and every style are in layers, so this one line takes the room out of every button, field and card.

Livery keeps a layer for the old CSS, `livery.legacy`. The sheet that loads it says so:

```css
@import "@openlinkos/livery/layers.css";
@import "old.css" layer(livery.legacy);
```

- **The old pages keep their look,** because this layer comes after the reset of Livery. Only what the old CSS says nothing about is new: a `button` without a rule of its own has the font of the page and no ground.
- **The components keep theirs,** because the layer comes before them, and because what they draw begins with the look that the browser gives it.
- The first line has to be there. The first mention of a layer decides its place.
- The CSS of libraries goes there too, and the resets that a build tool brings.
- Do not use a layer of your own that comes before `livery`, such as `@layer legacy, livery`. The reset of Livery would then win over the old pages, and their buttons would lose their padding.
- `!important` turns the order of the layers round: in the old CSS it wins over every component. Take it away where it meets one.

In development, `LiveryProvider` looks once whether anything wins over the layers of Livery, and says in the console which property of which element.

Do not answer a component that looks wrong with a rule outside the layers or with `!important`. The next one will look wrong too.

## Then: page by page

1. Load `base.css` and a style, and put `LiveryProvider` around the product. The page itself has the ground, the font and the colour of the style from now on. An old page that needs the old ones gives them to an element of its own.
2. Take one page and write it anew with components. Old controls and new ones do not belong on one page: their heights and distances differ.
3. Run `livery check` on what is finished. It finds elements, class names and values that do not belong there.
4. When the last page is done, delete `old.css` and the line that imports it.

## What often goes wrong

| What one sees | Why | What helps |
| --- | --- | --- |
| Buttons without room, cards without a distance to their edge | A reset outside the layers | The first section |
| All links in the old colour | `a { color: … }` outside the layers | The same |
| A dialog under an old header | The old header has a `z-index` of 100 or more | Lower it. [The constants](tokens.md) say what is above what |
| Words inside a component in the old look | A rule for bare `span` or `div`. A few elements inside a component have no name | Give the old rule a class |
