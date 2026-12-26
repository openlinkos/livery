# Beacon console inventory

What the Beacon console is made of today, counted from the code. It is the reference for what a console needs from Livery.

- Source: `openlinkos/beacon`, `frontend/src`, at `1d81b6b8` (2026-12-24).
- Size: 153 TypeScript files, 36,736 lines (tests left out); 14 style sheets, 2,436 lines.
- Counted with a script over the source.

## Pages

97 routes in five areas.

| Area | Routes | What is there |
| --- | --- | --- |
| Overview | 1 | The home page: figures, activity, first steps |
| Monitoring | 20 | Monitors, alerts and episodes, silences, maintenance, locations, Docker hosts, notifications and rules, self-healing, status pages |
| Access | 31 | Machines, clusters and their objects, databases, sessions and live sessions, terminal, commands, file transfers, jobs and schedules, access rules, SSH access |
| Vault | 17 | Items, collections, sends, emergency access, reports, tools (generator, import, export, domains), settings |
| Platform | 28 | People, groups, tokens, agents, audit log, sign-ins, timeline, changes, settings (general, security, email, storage), account, sign-in, setup, reset, verify, join |

### Kinds of page

Eight kinds cover the console. Each becomes a full-page template.

| Kind | Built from | Where |
| --- | --- | --- |
| List | `PageHeader` + `DataTable` + filters | 38 files use `DataTable`; most routes without a parameter |
| Object | `ObjectPage` with tabs, facts and cards | 15 files; most routes with `:id` or `:name` |
| Form | `Field` rows in a page or a `Dialog` | `/monitors/new`, `/monitors/:id/edit`, 71 dialogs |
| Settings | `SettingsPage`, `SettingsGroup`, `SettingRow` | `/settings/*`, `/vault/settings`, `/account` |
| Sign-in | `AuthLayout` | `/sign-in`, `/setup`, `/reset`, `/verify`, `/join` |
| Dashboard | `StatCard`, `Chart`, `HeartbeatBar` | `/`, a monitor's page |
| Record | Log table with time range, search and pager | `/audit`, `/sign-ins`, `/timeline`, `/commands`, `/changes` |
| Terminal | `Terminal` on the dark screen | `/terminal`, live and replayed sessions |

## Shared components

`src/ui` exports 40 components. Uses are JSX uses outside `src/ui`, then the number of files.

| Component | Uses | Files | Component | Uses | Files |
| --- | --- | --- | --- | --- | --- |
| `Field` | 383 | 42 | `Modal` | 13 | 10 |
| `EmptyState` | 73 | 35 | `StatCard` | 13 | 2 |
| `Dialog` | 71 | 33 | `SecretInput` | 11 | 5 |
| `DataTable` | 70 | 38 | `TimeRange` | 9 | 6 |
| `Who` | 55 | 27 | `NoRecords` | 9 | 6 |
| `Card` | 50 | 18 | `ClearFilters` | 9 | 6 |
| `PageHeader` | 44 | 35 | `Fold` | 8 | 6 |
| `Tag` | 41 | 16 | `Pager` | 6 | 5 |
| `Mark` | 40 | 30 | `Glide` | 6 | 3 |
| `ObjectPage` | 31 | 15 | `SearchRecords` | 5 | 4 |
| `SkeletonRows` | 24 | 19 | `Few` | 5 | 3 |
| `FormProblem` | 22 | 18 | `ExportCSV` | 5 | 3 |
| `Mono` | 20 | 11 | `HeartbeatBar` | 4 | 4 |
| `Menu` | 16 | 13 | `Changed` | 4 | 4 |
| `Moment` | 16 | 12 | `Terminal` | 3 | 3 |
| `Choose` | 16 | 6 | `DurationInput` | 3 | 3 |

Used once or twice: `Counts`, `Tree`, `Tabs`, `Only`, `Filters`, `Roll`, `FieldErrors`, `Chart`. The command palette and the toasts are called rather than written as elements, so they are not in this count.

## Controls without a component

Most controls are plain elements with a class. They are the largest gap between what the console uses and what it has named.

| Element | Uses | Note |
| --- | --- | --- |
| `<button>` | 502 | Classes: `button` 407, `btn-sm` 138, `primary` 114, `danger` 28, icon buttons 53 (three class names for one thing: `icon-button`, `icon-only`, `icon-btn`) |
| `<select>` | 100 | Native |
| `<form>` | 81 | |
| `<input type="checkbox">` | 51 | Native |
| `<textarea>` | 40 | |
| `<input type="radio">` | 31 | Also `segmented-choice`, 17 uses |
| `<input type="number">` | 27 | |
| `<input type="password">` | 24 | Beside `SecretInput`, 11 uses |
| `<input type="search">` | 20 | |
| `<input type="datetime-local">` | 10 | Also `time` 3, `date` 1: no date picker |
| `<input type="file">` | 8 | No drop zone |

## Components that live in one area

393 components are declared inside areas (access 145, monitoring 99, platform 80, vault 60, overview 9). These are used in three or more files and are candidates to become shared:

- **A named section of a form or page**: `Section` (10 files), `SettingsGroup` (8), `SettingRow` (3)
- **A row's name with its mark**: `RowName` (9), `Row` (7), `NamedMark` (3), `TypeMark` (3), `ChannelMark` (3), `Target` (3), `Avatar` (3)
- **A state as a pill**: `StatusPill` (3), `StatePill` (3), `Outcome` (4), beside the class `pill-status` (114 uses)
- **A filter for a table**: `WhoFilter` (6), `TargetFilter` (3)
- **A picker**: `MachinePicker` (3), `GroupPicker` (3)
- **Secrets and codes**: `SecondFactorCode` (4), `ColouredPassword` (4), `Strength` (3), `CopyLine` (3)
- **A check with its label**: `Check` (8)

## Styles

| Sheet | Lines | Classes | Holds |
| --- | --- | --- | --- |
| `styles/tokens.css` | 140 | | The values, and the rules of the look at its head |
| `styles/base.css` | 52 | 18 | Plain elements and words |
| `styles/controls.css` | 105 | 38 | Buttons and fields |
| `styles/frame.css` | 174 | 53 | The bar, the menu, the page |
| `styles/parts.css` | 275 | 111 | What pages are made of |
| `styles/table.css` | 188 | 66 | Lists |
| `styles/overlay.css` | 86 | 38 | Menus, dialogs, toasts |
| `styles/terminal.css` | 80 | 40 | The terminal |
| `styles/motion.css` | 40 | 2 | Movement |
| Five area sheets | 1,296 | 509 | `access`, `monitoring`, `vault`, `platform`, `overview` |

289 class names are defined in the shared sheets and 375 only in an area's sheet: more than half of the console's styling is outside the shared sheets.

## Values

66 custom properties, light and dark.

- **Type**: Geist and Geist Mono, with the system's Chinese face. Two weights. Sizes 12, 13, 13.5, 17, 20, and 24 for a number.
- **Ground and surfaces**: a grey ground (`oklch(0.972 0.0025 264)`), a white sheet on it, and a lifted surface for what opens over the page. Every neutral leans to hue 264.
- **Ink**: five levels from `oklch(0.205 …)` to `oklch(0.545 …)`.
- **Lines**: the ink's tint at 9% and 16%, drawn as a 1px ring (`box-shadow`), not as a border.
- **What acts**: a button that acts is ink (`--fill`); blue is for a link and what is chosen.
- **States**: success, warning, danger and info, each as a word and as a soft ground.
- **Chart series**: six colours, each with a dark value.
- **Radii**: 6, 8, 10 (the rules also name 14).
- **Shadows**: two, for a menu and for a dialog. Nothing else is lifted.
- **Movement**: three easings and one spring.

## What this says about the first system

1. **Start from the kinds of page.** Eight templates cover 97 routes.
2. **Name the controls first.** Button, select, checkbox, radio, text field, textarea and search are used about 800 times as plain elements. They come before anything new.
3. **Merge what was made several times.** Three icon-button classes, three status pills, seven row marks.
4. **Fill what is missing.** A date and time range picker (14 native inputs), a file drop zone (8), a combobox for the pickers.
