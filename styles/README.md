# Styles

Official style packages, one folder each: `styles/<name>` is `@openlinkos/livery-style-<name>`.

| Style | What it is made for | State |
| --- | --- | --- |
| [Folio](folio) | Consoles full of lists, all day. The first official style, and the one that the site shows to everybody who has chosen nothing | Finished |
| [Nacre](nacre) | Consoles that are open all day and watch something that is alive | Finished |

`pnpm test:styles` runs the conformance suite on them. A style that is still being made may fail it, so `pnpm test` leaves them out; they have to build, and to pass the type checker and the linter.

A style is a complete design system. It decides everything about how things look and nothing about what they are or do: it adds no prop, no part and no behaviour.

To write one, read:

1. [The style package](../docs/spec/style-package.md): its files, its CSS, its manifest, its design decisions.
2. [Token roles](../docs/spec/tokens.md): every decision a style takes, and what each has to meet.
3. "For styles" on the page of each component in [`docs/components`](../docs/components): what there is to select on.
4. [Conformance](../docs/spec/conformance.md): how one knows that it is complete.

The site finds a style by its folder: run `pnpm install` and `pnpm build`, and it is in the control that every page has. A style that is not named in [`site/src/order.ts`](../site/src/order.ts) comes after those that are.

No other file is needed to write a style. If you had to read the code of a component to style it, its page is missing something.

The readme of a style is written for whoever installs it, because npm shows it. How a style stands is here.

## How Folio stands

```sh
node styles/folio/scripts/look.ts --out <folder> --screens machines,alerts --mode dark --width 390
```

It takes pictures of any screen in any mode, width, language, direction and density, and needs what `pnpm build` has made.

- **Tokens**: light and dark, comfortable and compact, with one accent that a brand replaces.
- **Components**: all 78, with their parts, choices and states. `Amount`, `Inline` and `Time` have no rule of their own on purpose: they take everything from the words around them.
- **States of a page**: loading, empty, failed, out of date and not allowed.
- **Movement**: what comes and goes, turns, new order, the sliding ground of what is chosen, rolling digits, lines that are drawn, the answer to a press, and from page to page. With less movement, parts only fade.
- **Fonts**: Latin, symbols and code in the package. What stands in until they arrive has their width.
- **Pages**: the 91 screens of the console were looked at in three sets: 1440 wide, dark; 1024 wide, light, in Chinese and from right to left; 390 wide, light. Compact density and forced colours were looked at on six screens each. The rest is covered only by the checks.

The whole conformance suite passes: 2,963 checks on 26 December 2026. `pnpm --filter @openlinkos/livery-site measure folio`, after `pnpm build`, runs it and keeps the result for the site.

What this style works around, and what it cannot solve, is in [REQUESTS.md](folio/REQUESTS.md).

## How Nacre stands

A line is ticked when it was looked at in both modes, in a wide and in a narrow window.

- [x] Tokens: light, dark, compact; fonts with fallback faces of the same measure; icons
- [x] Frame: AppShell, NavList, Breadcrumb, ObjectSwitcher, Page, PageHeader, Tabs, Section, Grid, ListDetail
- [x] Actions: Button, IconButton, CopyButton, Link, Menu, Shortcut, CommandPalette
- [x] Fields: Field, Form, TextInput, Textarea, NumberInput, DurationInput, SearchInput, SecretInput, OneTimeCodeInput, FileInput, Select, Combobox, DateTimeInput, TimeRangeInput, Checkbox, RadioGroup, Switch, SegmentedControl, SaveBar
- [x] Showing things: Table, FilterBar, BulkBar, Pagination, FactList, Card, Stat, StatusBadge, Tag, Identity, IdentityGroup, Tree, Timeline, Collapsible, Code, CodeBlock, Diff, QrCode, Amount, Time, LogViewer, Terminal
- [x] Charts: LineChart, BarChart, Sparkline, StatusStrip, Meter, Progress
- [x] Answers: Callout, Toasts, Dialog, ConfirmDialog, Drawer, Popover, Tooltip, EmptyState, Skeleton, LiveIndicator
- [x] Movement: the whole of `docs/spec/motion.md`

Stack, Inline, Split and Icon have no sheet. They arrange or draw what is given to them and have nothing of their own to be seen.

The whole conformance suite passes: 2,963 checks on 26 December 2026. What the style works around is in [REQUESTS.md](nacre/REQUESTS.md).
