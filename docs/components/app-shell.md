# AppShell

The frame of a product: sidebar, top bar, page.

## When to use

- Once, around all pages that a person sees after signing in.

## When not to use

| Instead of an app shell for | Use |
| --- | --- |
| Sign-in, setup, an invitation | `Page` with `brand` and `width="narrow"` |
| The pages of the settings beside their menu | `Split` in the page |
| A page that others see, such as a public status page | `Page`. Its visitors do not navigate the product |

## Examples

The frame stays while the pages change: it stands around the project's router.

```tsx
function Product({ page, current }: { page: React.ReactNode; current: string }) {
  return (
    <AppShell
      brand={
        <Link href="/" emphasis="quiet">
          Beacon
        </Link>
      }
      sidebar={
        <NavList
          label="Product"
          current={current}
          items={[
            { id: "services", label: "Services", href: "/services", icon: "monitor" },
            { id: "alerts", label: "Alerts", href: "/alerts", icon: "alert", count: 3 },
          ]}
        />
      }
      actions={
        <>
          <IconButton icon="search" label="Search" emphasis="quiet" />
          <IconButton icon="person" label="Account" emphasis="quiet" href="/account" />
        </>
      }
    >
      {page}
    </AppShell>
  );
}
```

A person who has put the sidebar away finds it so the next time. The project keeps that.

```tsx
<AppShell
  brand="Beacon"
  sidebar={<NavList label="Product" items={[{ id: "home", label: "Home", href: "/" }]} />}
  defaultCollapsed={localStorage.getItem("sidebar") === "collapsed"}
  onCollapsedChange={(collapsed) => {
    localStorage.setItem("sidebar", collapsed ? "collapsed" : "open");
  }}
>
  <Page header={<PageHeader title="Home" />}>Nothing has happened yet.</Page>
</AppShell>
```

A product in which different people use different parts of it has areas. They stand in the top bar, and the sidebar has the pages of the area where the person is. `current` of the areas is the area, `current` of the sidebar the page.

```tsx
<AppShell
  brand={
    <Link href="/" emphasis="quiet">
      Beacon
    </Link>
  }
  areas={
    <NavList
      label="Areas"
      current="access"
      items={[
        { id: "fleet", label: "Fleet", href: "/fleet" },
        { id: "access", label: "Access", href: "/access", count: 2 },
        { id: "people", label: "People", href: "/people", group: "Administration" },
        { id: "billing", label: "Billing", href: "/billing", group: "Administration" },
      ]}
    />
  }
  sidebar={
    <NavList
      label="Access"
      current="requests"
      items={[
        { id: "requests", label: "Requests", href: "/access", count: 2 },
        { id: "grants", label: "Grants", href: "/access/grants" },
        { id: "sessions", label: "Sessions", href: "/access/sessions" },
      ]}
    />
  }
>
  <Page header={<PageHeader title="Requests" />}>Two people are waiting for an answer.</Page>
</AppShell>
```

## Props

<!-- generated: props AppShell -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `children` | content | **required** | The page: one `Page`. |
| `brand` | content | **required** | The name of the product, as a quiet `Link` to its first page. A logo stands in the link and has the name as its text. |
| `areas` | content |  | For a product in which different people use different parts: the `NavList` of these parts, and before it what all of them depend on, such as an `ObjectSwitcher`. It stands in the top bar, and `sidebar` then has the pages of the part where the person is. Below the breakpoint `medium` it opens above the page, before those pages. Leave it out when everybody uses everything. |
| `sidebar` | content |  | The `NavList` of the product, and above it what the whole navigation depends on, such as an `ObjectSwitcher`. With `areas`, the `NavList` of the area where the person is. Below the breakpoint `medium` it opens above the page. Leave it out for a page that needs no navigation, such as a setup, and for an area that is a single page. |
| `actions` | content |  | What is wanted on every page, at the end of the top bar, as `IconButton`s and `Menu`s: search, notifications, the account. |
| `collapsed` | boolean |  | The sidebar is put away in a wide window, so that the page has all the room, when the project keeps this. In a narrow window it has no effect. |
| `defaultCollapsed` | boolean | `false` | The sidebar is put away at the start, when the frame keeps this itself. For a person who left it so the last time. |
| `onCollapsedChange` | `(value: boolean) => void` |  | Called when a person puts the sidebar away or brings it back in a wide window. The project keeps it for the next visit. |

`ref` gives the part `main`, an `HTMLElement`.

<!-- /generated -->

## Content

- `sidebar` has one `NavList`. What the whole navigation depends on stands above it, such as the workspace.
- `actions` has what works on every page: search, notifications, the account, up to four. What concerns one page belongs into its `PageHeader`.
- `areas` is for a product in which different people use different parts: whoever runs the machines never opens the invoices. If everybody uses everything, one `NavList` with groups in the sidebar shows more of it at once, up to about fifteen pages.
- `areas` has one `NavList` with three to eight entries of one word, and without icons. What only a few people administer stands in a `group` at its end. What all areas depend on stands before the list, such as an `ObjectSwitcher` for the workspace.
- The first entry of an area leads to its first page. An area that is a single page has no `sidebar`.
- A page that belongs to no area, such as the profile of the person, leaves out `current` of the areas. None is marked then, and `sidebar` has what belongs to that page, or is left out.
- The label of the `NavList` in `sidebar` is the name of the area, so that a screen reader can tell the two lists apart.

## States

- In a window from 64rem on, the sidebar stands beside the page. The button in the top bar puts it away and brings it back.
- In a narrower window the same button opens the navigation in a drawer above the page. That is not kept, and `onCollapsedChange` is not called.
- A navigation that is longer than the window scrolls by itself and begins at the entry of the current page, in every area anew.
- With `areas`, a narrower window has both lists in the drawer: the areas first, the pages of the current one below them. A link to an area closes the drawer like every other one.
- Areas that do not fit into the bar go behind a button at the end of the row, which says how many things wait there. The current area always stays in the row.
- The areas stand still while the sidebar is put away, comes back, or is not there because an area has none.

## Keyboard

| Key | What it does |
| --- | --- |
| Tab, at the start | Shows the link “Skip to the page” |
| Enter on that link | Puts the focus into the page, past the frame. |
| Enter, Space on the button | Puts the sidebar away or brings it back, or opens the drawer. |
| Tab in the bar | Goes to each area in turn. They are links, as in the sidebar. |
| Tab in the drawer | Stays in the drawer. |
| Escape in the drawer | Closes it. The focus goes back to the button. |

Keys that lead to an area at once, such as G and then F, are the project's: it knows which ones are free. They belong into the `CommandPalette` as well, where they can be found.

After a link in the drawer, the focus is in the page and not on the button, which would lead back into the frame.

## Accessibility

- The top bar, the navigation and the page are landmarks of the kinds banner, navigation and main.
- `ref` is the main part. A project whose router changes the page without loading it gives the focus to that element, so that a screen reader begins to read the new page.
- Areas and pages are two landmarks for navigation with a name each. The entry in the sidebar is marked as the current page, the area as the current one of its list. So there is one current page.
- The button says whether the navigation is open. The drawer is a dialog with a name.
- While the page is printed, only the page itself is there.

## Do and do not

- Do use it once, and change what is in it.
- Do not wait with the frame until the data is there. It shows at once, and the page says that it is loading.
- Do not use `areas` for the pages of one area, for views of the same data or for actions. Those are `Tabs`, a `SegmentedControl` and `actions`.
- Do not put a page without `Page` into it: the distance to the edges comes from there.

```tsx wrong
<AppShell brand="Beacon">
  <PageHeader title="Services" />
  <Section title="Offline">edge-fra</Section>
</AppShell>
```

```tsx
<AppShell brand="Beacon">
  <Page header={<PageHeader title="Services" />}>
    <Section title="Offline">edge-fra</Section>
  </Page>
</AppShell>
```

## For styles

<!-- generated: for-styles AppShell -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="app-shell"]` |  | always | The whole frame. It is at least as high as the window. |
| `skip` | `[data-livery="app-shell.skip"]` | `root` | always | Holds the link that leads past the frame to the page. It is seen while it has the focus. Not seen when it does not have the focus. |
| `bar` | `[data-livery="app-shell.bar"]` | `root` | always | The top bar: the button for the navigation, the name of the product, the areas, the actions. It scrolls away with the page. |
| `menu` | `[data-livery="app-shell.menu"]` | `bar` | `sidebar` is given, or `areas` are and the window is narrower than the breakpoint `medium` | Holds the button for the navigation. In a wide window with `areas` it stands behind the name of the product, and its place is kept while an area has no `sidebar`, so that the areas stand still. |
| `brand` | `[data-livery="app-shell.brand"]` | `bar` | always | Holds the name of the product. |
| `areas` | `[data-livery="app-shell.areas"]` | `bar` | `areas` is given, and the window is at least as wide as the breakpoint `medium` | Holds the areas, and what stands before them. It takes the room that the others leave. |
| `actions` | `[data-livery="app-shell.actions"]` | `bar` | `actions` | Holds the actions. |
| `sidebar` | `[data-livery="app-shell.sidebar"]` | `root` | `sidebar` is given, the window is at least as wide as the breakpoint `medium`, and it was not put away | Holds the navigation beside the page. It stays while the page scrolls, and scrolls by itself when it is longer than the window. |
| `main` | `[data-livery="app-shell.main"]` | `root` | always | Holds the page. |
| `scrim` | `[data-livery="app-shell.scrim"]` | `document` | the drawer is open | Covers the page behind the drawer. Pressing it closes the drawer. |
| `drawer` | `[data-livery="app-shell.drawer"]` | `document` | `sidebar` or `areas` is given, the window is narrower than the breakpoint `medium`, and the button for the navigation was pressed | Holds the navigation above the page. Family `dialog`. |
| `pages` | `[data-livery="app-shell.pages"]` | `drawer` | both `areas` and `sidebar` are given | Holds the pages of the area, below the areas. |
| `close` | `[data-livery="app-shell.close"]` | `drawer` | the drawer is open | Holds the button that closes the drawer. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-collapsed]` | `collapsed` | The sidebar is put away. | free |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `sidebar`, `scrim`, `drawer` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `sidebar`, `scrim`, `drawer` | `data-ending-style` |

Movement: Its frame stands still while the page changes, and the areas while the sidebar comes or goes.

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `AppShell.skip` | Skip to the page | 跳到正文 | The link that leads past the frame. |
| `AppShell.navigation` | Navigation | 导航 | The button that opens the navigation or puts it away, and the name of the drawer. |
| `AppShell.close` | Close the navigation | 关闭导航 | The button in the drawer. |

<!-- /generated -->

- The root is a grid with two columns and two rows. The bar takes the first row, the sidebar and the page the second one.
- For a bar that stays while the page scrolls, make it sticky with the layer `sticky`, and let the sidebar begin below it.
- With `areas`, `menu` stands behind `brand`, and where there is none `areas` keeps its place with a margin. A style with another gap in the bar sets that margin too: the check `still` measures it.
- `areas` takes the room that is left in the bar, and the row in it finds out by itself how many entries fit. A style only says how they look.
- For a sidebar from the top to the bottom of the window, change the areas of the grid. An arrangement for `bar` can leave out the name of the product where the sidebar shows it.
- The width of the sidebar is the role `size.sidebar`.
- Below 64rem the base hides the sidebar and the areas with a media query until the page has come alive. Keep these rules.
