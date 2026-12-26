# Breadcrumb

Shows the pages above this one.

## When to use

- On a page that lies at least two levels below an entry of the navigation: a check of a service of a project.
- In the prop `breadcrumb` of the `PageHeader`. It has no other place.

## When not to use

| Instead of a breadcrumb for | Use |
| --- | --- |
| The pages of one object beside each other | `Tabs` with addresses |
| The steps of a setup | `Timeline`, with the steps in the order in which they are done |
| The parts of the product | `NavList` |
| A page that an entry of the navigation leads to | Nothing. The navigation shows it |

## Examples

The page itself is not in it: its title stands right below.

```tsx
<PageHeader
  title="TLS certificate"
  breadcrumb={
    <Breadcrumb
      items={[
        { id: "services", label: "Services", href: "/services" },
        { id: "api-gateway", label: "api-gateway", href: "/services/api-gateway" },
      ]}
    />
  }
/>
```

## Props

<!-- generated: props Breadcrumb -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `items` | list of entries, see below | **required** | The pages above this one, the highest first. The page itself is not among them: its title stands right below. Without any, there is nothing. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Tells the entry apart. |
| `label` | text | **required** | What the page is called, in the same words as its title. |
| `href` | string | **required** | The address of the page. |

`ref` gives the root, an `HTMLElement`.

<!-- /generated -->

## Content

- Every page is called what its title says.
- One to four pages. A deeper product needs another navigation and not a longer path.
- The path follows the addresses, not the way that the person came. The way back is a matter of the browser.

## States

It has none. Without entries there is nothing.

## Keyboard

| Key | What it does |
| --- | --- |
| Tab, Shift Tab | Goes to the next or the previous page. |
| Enter | Leads to the page. |

## Accessibility

- It is a landmark for navigation with a name of its own: “Pages above this one”.
- The pages are a list, so that a screen reader says how many levels there are.
- The separators are not read.

## Do and do not

- Do show all levels, also when they take two lines. A person cannot press what is hidden behind three dots.
- Do not repeat the title of the page at the end.
- Do not use it on the first two levels of the product.

```tsx wrong
<Breadcrumb
  items={[
    { id: "services", label: "Services", href: "/services" },
    { id: "this", label: "api-gateway", href: "#" },
  ]}
/>
```

```tsx
<PageHeader
  title="api-gateway"
  breadcrumb={<Breadcrumb items={[{ id: "services", label: "Services", href: "/services" }]} />}
/>
```

## For styles

<!-- generated: for-styles Breadcrumb -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="breadcrumb"]` |  | always | The whole path. |
| `list` | `[data-livery="breadcrumb.list"]` | `root` | always | Holds the entries, in as many lines as it takes. |
| `entry` | `[data-livery="breadcrumb.entry"]` | `list` | always, one for each entry | Holds the link to one page and what separates it from the next one. |
| `separator` | `[data-livery="breadcrumb.separator"]` | `entry` | there is more than one entry, one for each entry | Stands between two entries. |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `entry`, `separator` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `entry`, `separator` | `data-ending-style` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Breadcrumb.label` | Pages above this one | 上级页面 | The name of the landmark. Spoken, not shown. |

<!-- /generated -->

- The links are the component `Link` with `emphasis="quiet"`. They take the colour of `breadcrumb`.
- For another separator, hide the icon in `breadcrumb.separator` and draw a line or a mark with `::before`. Text from `content` would be read, so give it an empty alternative: `content: "/" / ""`.
