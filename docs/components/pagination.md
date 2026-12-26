# Pagination

Says where in a long list one is and leads on: pages, or more of the same.

## When to use

- Under a `Table` or a list that a server hands out in pieces.
- Pages, when people go back to a place, or want to know how far there is to go.
- More of the same, when the newest entries matter and the rest is rarely read, or when the server does not know how many there are.

## When not to use

| Instead of pagination for | Use |
| --- | --- |
| Up to some thousands of rows that are there already | `Table` alone. It draws only what is in view. |
| Lines of a log | `LogViewer`, which fetches earlier lines itself |
| Parts of one page | `Tabs` |

## Examples

Pages that the project keeps.

```tsx
import { Pagination } from "@openlinkos/livery";
import { useState } from "react";

export function SignInPages({ total }: { total: number }) {
  const [page, setPage] = useState(1);
  return (
    <Pagination
      label="Pages of sign-ins"
      count={total}
      pageSize={50}
      page={page}
      onPageChange={setPage}
    />
  );
}
```

Pages with an address each. They can be opened in a new tab and shared, and the button Back of the browser works.

```tsx
<Pagination
  label="Pages of invoices"
  count={1204}
  pageSize={50}
  page={3}
  pageHref={(page) => `/invoices?page=${page}`}
/>
```

More of the same, for a server that only knows whether there is more.

```tsx
interface EventsProps {
  events: readonly { id: string }[];
  hasMore: boolean;
  fetching: boolean;
  fetchMore: () => void;
}

function MoreEvents({ events, hasMore, fetching, fetchMore }: EventsProps) {
  return (
    <Pagination
      label="More events"
      shown={events.length}
      onLoadMore={hasMore ? fetchMore : undefined}
      busy={fetching}
    />
  );
}
```

## Props

<!-- generated: props Pagination -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | What it leads through: “Pages of sign-ins”. It is spoken, not shown. |
| `count` | number |  | How many entries there are, with the filters that are set. Pages need it. For more of the same, leave it out when nobody knows. |
| `pageSize` | number |  | For pages: how many entries stand on one. |
| `page` | number |  | For pages: the one that is shown, when the project keeps it. The first is 1. |
| `defaultPage` | number |  | For pages: the one at the start, when the component keeps it. It is 1 if left out. |
| `onPageChange` | `(value: number) => void` |  | For pages: called with the page that a person wants to see. |
| `pageHref` | `(page: number) => string` |  | For pages: the address of each. They are then links, and `page` comes from the address. `onPageChange` is not called. |
| `shown` | number |  | For more of the same: how many entries the list has now. |
| `onLoadMore` | `() => void` |  | For more of the same: called when a person wants the next entries under those that are there. Leave it out when there are no more. |
| `busy` | boolean | `false` | For more of the same: the next entries are on their way. |

`ref` gives the root, an `HTMLElement`.

<!-- /generated -->

Give `count` and `pageSize` for pages, or `shown` for more of the same. The types let nobody mix the two.

## Content

- `label` says what the pages are of. A page can have more than one list.
- The component says the range itself. Do not repeat it in the title of the list.

## States

- With one page there are no buttons, only the range.
- On the first and the last page the button that leads no further is disabled.
- A `page` that is not there any more, because filters leave fewer, shows as the last one.
- `busy` belongs to more of the same. For pages, set `busy` on the `Table`: its rows stay until the next ones are there.
- In a narrow place the numbers go, and the range with the previous and the next page stay.

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Goes to the next button. |
| Enter | Goes to the page, or fetches more. |
| Space | The same, on buttons without an address. |

## Accessibility

- Pages are a landmark with a name. More of the same is a group with a name.
- The range is a status, so a new page is announced in a few words.
- The focus stays on the button that was pressed. When that one leads no further, the focus goes to the range, which says why.

## Do and do not

- Do put it under the list, not above.
- Do go back to the first page when a filter or the sort changes.
- Do keep the page in the address when people may want to come back to it.
- Do not fetch more because someone scrolled. What stands under the list could never be reached.
- Do not use pages for rows that change every second: an entry would be on two of them.

A list that nobody knows the length of has no pages:

```tsx wrong
<Pagination label="Pages of events" count={99999} pageSize={50} />
```

```tsx
<Pagination label="More events" shown={50} onLoadMore={() => console.log("fetch")} />
```

## For styles

<!-- generated: for-styles Pagination -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="pagination"]` |  | always | The line under the list. |
| `range` | `[data-livery="pagination.range"]` | `root` | always | Says what is shown of how many. |
| `pages` | `[data-livery="pagination.pages"]` | `root` | there is more than one page | The numbers of the pages, between the buttons to the previous and the next one. Not seen when there is little room, where the words say on which page one is. |
| `page` | `[data-livery="pagination.page"]` | `pages` | there is more than one page, one for each entry | Holds the button of one page. |
| `gap` | `[data-livery="pagination.gap"]` | `pages` | there are more than seven pages, one for each entry | Stands for pages that are left out. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `page` | `[data-current]` | `page` is its number | It is the page that is shown. | clear |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `page`, `gap` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `page`, `gap` | `data-ending-style` |
| [select](../spec/motion.md#moments) | `page` | `data-selecting`, with the place and the size of the other one as for `resize` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Pagination.range` | {from}–{to} of {count} | 第 {from}–{to} 项，共 {count} 项 | Which entries of how many are shown. |
| `Pagination.nothing` | No entries | 没有条目 | There are no entries. |
| `Pagination.previous` | Previous page | 上一页 | The button to the page before. |
| `Pagination.next` | Next page | 下一页 | The button to the page after. |
| `Pagination.page` | Page {page} | 第 {page} 页 | Name of the button of a page. |
| `Pagination.someShown` | {shown} of {count} shown | 已显示 {shown} 项，共 {count} 项 | How many entries are there already. |
| `Pagination.shown` | {shown} shown | 已显示 {shown} 项 | How many entries are there already, when nobody knows how many there are. |
| `Pagination.allShown` | All {shown} shown | 已显示全部 {shown} 项 | There are no more. |
| `Pagination.more` | Show more | 显示更多 | The button that fetches the next entries. |

<!-- /generated -->

- The buttons are `Button`s and `IconButton`s. The look of the current page is on `page`, behind a quiet button.
- The numbers are left out by the width of the component, not of the window.
- There are never more than seven entries in `pages`, so they fit into 40rem at the size of a control.
