# PageHeader

Head of a page: title, one line of facts, state, actions.

## When to use

- Once on every page of the product, in the prop `header` of the `Page`.

## When not to use

| Instead of a page header for | Use |
| --- | --- |
| The title of a part of a page | `Section` |
| The name of the product and the account | `AppShell` |
| The title above a dialog or a drawer | Their own `title` |
| More than one line about the object | `FactList` on the page |

## Examples

A list. The line of facts says what the list sums up to.

```tsx
<PageHeader
  title="Machines"
  description="12 machines, 3 of them offline"
  actions={<Button intent="primary" icon="add" href="/machines/new">Add a machine</Button>}
/>
```

An object with a condition, a page above it and pages of its own.

```tsx
<PageHeader
  title="api-gateway"
  icon="monitor"
  status="warning"
  statusLabel="Slow"
  description="https://api.example.com, every 1 min"
  breadcrumb={<Breadcrumb items={[{ id: "services", label: "Services", href: "/services" }]} />}
  actions={
    <>
      <IconButton icon="edit" label="Edit api-gateway" />
      <Button icon="pause">Pause</Button>
    </>
  }
  tabs={
    <Tabs
      label="api-gateway"
      value="checks"
      items={[
        { id: "overview", label: "Overview", href: "/services/api-gateway" },
        { id: "checks", label: "Checks", href: "/services/api-gateway/checks", count: 4 },
      ]}
    />
  }
/>
```

## Props

<!-- generated: props PageHeader -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `title` | text | **required** | What the page is about, as a noun: “Machines”, or the name of the object: “api-gateway”. It is the main heading. |
| `description` | content |  | One line of facts about what is on the page: how many, how much, since when. Text, with a `Link` where a fact has a page, or a `FactList`. Not an explanation of what the page is for. |
| `icon` | [icon name](../spec/conventions.md#icons) |  | What kind of thing the page is about. For the page of one object, not for a list. |
| `statusLabel` | text |  | The condition of the object in a word: “Up”, “Paused”. Left out, the page has no condition. |
| `status` | `"neutral"` \| `"info"` \| `"success"` \| `"warning"` \| `"danger"` | `"neutral"` | In what condition the object is. Shown together with `statusLabel` only.<br>`neutral`: Nothing to judge: off, paused, unknown, not started.<br>`info`: Under way, or worth knowing. Nothing has to be done.<br>`success`: As it should be: up, passed, finished.<br>`warning`: It works, and somebody should look at it before it stops working.<br>`danger`: It is broken, failed or refused. |
| `breadcrumb` | content |  | A `Breadcrumb` with the pages above this one. Leave it out on a page that the navigation leads to. |
| `actions` | content |  | What can be done with the whole page or the object: up to three `Button`s, the main one last, before them an `IconButton` or a `Menu` for the rest. What holds for the whole page stands before these: a `LiveIndicator`, a period. |
| `tabs` | content |  | `Tabs` whose entries have addresses, when the object has several pages. The page below shows the current one. |

`ref` gives the root, an `HTMLElement`.

<!-- /generated -->

## Content

- The title is a noun, or the name of the object as its owner wrote it. No “Welcome”, no “Manage your machines”.
- The main action is the last one in `actions`, at the outer end of the line.
- The line of facts has figures of this moment. Leave it out before writing what the page is for.
- The word for the condition is the one that the lists use for the same object.

## States

- While the object is loading, the title is what the page knows already: the name from the list, or the identifier from the address. The page does not jump when the rest arrives.
- An object that cannot be found has no head of its own. The page shows an `EmptyState`.

## Keyboard

It does not take the focus itself. Tab goes through the path, the actions and the tabs.

## Accessibility

- The title is the heading of level 1 and the only one on the page. The titles of `Section` and `Card` are one level below.
- The condition stands beside the heading and not in it, so that the heading is only the name.
- The condition is a mark with a shape of its own and a word. The colour comes on top.
- Set the title of the document to the same words: that is what a screen reader says first on a new page.

## Do and do not

- Do put what concerns the whole page into `actions`, and what concerns a part of it into that part.
- Do not give more than one primary button.
- Do not write a sentence that explains the page.

```tsx wrong
<PageHeader
  title="Welcome to your machines!"
  description="On this page you can view and manage all of your machines."
/>
```

```tsx
<PageHeader title="Machines" description="12 machines, 3 of them offline" />
```

## For styles

<!-- generated: for-styles PageHeader -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="page-header"]` |  | always | The whole head. |
| `breadcrumb` | `[data-livery="page-header.breadcrumb"]` | `root` | `breadcrumb` | Holds the pages above this one. |
| `head` | `[data-livery="page-header.head"]` | `root` | always | Holds the icon, the words and, at the end, the actions. |
| `icon` | `[data-livery="page-header.icon"]` | `head` | `icon` | Holds the icon. |
| `words` | `[data-livery="page-header.words"]` | `head` | always | Holds the title and what stands beside and under it. |
| `title` | `[data-livery="page-header.title"]` | `words` | always | The main heading. |
| `badge` | `[data-livery="page-header.badge"]` | `words` | `statusLabel` | Says in what condition the object is, in a mark and a word. |
| `description` | `[data-livery="page-header.description"]` | `words` | `description` | Holds the line of facts. |
| `actions` | `[data-livery="page-header.actions"]` | `head` | `actions` | Holds the actions. |
| `tabs` | `[data-livery="page-header.tabs"]` | `root` | `tabs` | Holds the tabs. |

| On | Choice |
| --- | --- |
| `root` | `[data-status="neutral"]` `[data-status="info"]` `[data-status="success"]` `[data-status="warning"]` `[data-status="danger"]` |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `badge`, `description` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `actions`, `tabs` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `badge`, `description` | `data-ending-style` |

Movement: The title is the part that the next page takes over.

<!-- /generated -->

- `page-header.badge` only places the `StatusBadge`. Its look belongs to that component.
- Tabs that sit on a line under the whole head: the line is the edge of the root, and `page-header.tabs` overlaps it.
