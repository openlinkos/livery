# Link

Leads to another page or another place.

## When to use

- The name of an object, wherever it appears: in a table, in a list of facts, in a sentence.
- A document, another product, a place further down on the page.

## When not to use

| Instead of a link for | Use |
| --- | --- |
| Doing something | `Button` |
| The action of a page that happens to be a page of its own, such as “New machine” | `Button` with `href` |
| The parts of a product, or of its settings | `NavList` |
| Views of the same thing | `Tabs` |

## Examples

In a sentence it looks like a link. In a table or a list, where every line starts with one, it is quiet.

```tsx
<Link href="/machines/api-gateway" emphasis="quiet">api-gateway</Link>
```

```tsx
<Link href="https://example.com/docs" external>Read how backups work</Link>
```

## Props

<!-- generated: props Link -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `children` | content | **required** | Where it leads. It has to make sense without the sentence around it. |
| `href` | string | **required** | The address. |
| `emphasis` | `"normal"` \| `"quiet"` | `"normal"` | `quiet` is for places where everything is a link, such as the names in a table. In a sentence a link is always `normal`.<br>`normal`: It is one of a few things on the page that a person looks for.<br>`quiet`: It is repeated, or stands beside something more important. |
| `external` | boolean | `false` | It leaves the product: opens in a new tab, and says so. |

`ref` gives the root, an `HTMLAnchorElement`.

<!-- /generated -->

## Content

- The name of the place, or what a person finds there: “Read how backups work”. Never “here” or “more” alone: screen readers list links without the text around them.
- In a sentence, link the few words that name the place, not the whole sentence.

## States

None that a project sets. A link to something that a person may not see is left out, or shown as plain text.

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the link. |
| Enter | Follows it. |

## Accessibility

- An external link says at the end of its name that it opens a new tab. The words come from the component.
- In running text keep `emphasis="normal"`: a link that differs from the text only when pointed at is not found.

## Do and do not

- Do write addresses within the product without the host: `/machines`. They go through the router that `LiveryProvider` was given.
- Do use `external` for other sites, and for pages that a person needs beside this one.
- Do not put a button or another link into it.

```tsx wrong
<Link href="#" onPress={restart}>Restart</Link>
```

```tsx
<Button onPress={restart}>Restart</Button>
```

## For styles

<!-- generated: for-styles Link -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="link"]` |  | always | The link itself. Acts by in a line. |
| `mark` | `[data-livery="link.mark"]` | `root` | `external` | Shows that it leaves the product. |

| On | Choice |
| --- | --- |
| `root` | `[data-emphasis="normal"]` `[data-emphasis="quiet"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-external]` | `external` | It leaves the product. | free |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [hover](../spec/motion.md#moments) | `root` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `root` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `root` | `:focus-visible` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Link.newTab` | (opens in a new tab) | （在新标签页打开） | Spoken after the words of an external link. |

<!-- /generated -->

- The words themselves are text in the root. In running text the root is part of the line: give it no padding and no box.
