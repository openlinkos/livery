# Livery

Livery is Agent UI Infra: agent-native UI infrastructure. It consists of a public style specification, official styles made to it, and tools for agents. A style is a complete design system in one folder: reasons, values in light and dark, the source of every component and every page, rules for agents, and checks.

You look at the styles and choose one. Your agent reads the folder and builds your interface with it, or replaces the interface that you have.

## See a style

You need Node 26 and pnpm 12.

```sh
pnpm install
pnpm dev
```

Open <http://127.0.0.1:4750>. It shows one example application, the operations desk of a polar research station, in every style of this repository: at two widths, in light and in dark.

## Styles

| Style | For | Read |
| --- | --- | --- |
| [Ledger](styles/ledger) | People who look after many things at once: machines, experiments, orders, flights | [Reasons](styles/ledger/RATIONALE.md), [rules](styles/ledger/RULES.md), [what the checks found](styles/ledger/AUDIT.md) |
| [Docket](styles/docket) | People who take one matter after another and decide it: requests, cases, faults, clearances | [Reasons](styles/docket/RATIONALE.md), [rules](styles/docket/RULES.md), [what the checks found](styles/docket/AUDIT.md) |

## Give a style to your agent

Tell your agent, in your project:

> Build this project's interface in the Livery style Ledger. Open https://livery.openlinkos.com/ledger.md and do what it says.

The page has two lines to run. They download one file, which needs Node 22 and no packages, and copy the style, the command and three skills for agents into the project.

For a project that has an interface already, the sentence is "Replace the interface of this project with the Livery style Docket", with the page of that style. [Replace the style of a project](spec/replace.md) has the agent count links, fields and handlers before and after the change, and write down where each one that has moved is now. [A style replaced in a small application, and back](trials/loans.md) shows what that came to with 3,700 lines: 82 minutes of an agent for one way, 63 for the way back, and all 97 tests passed both times.

## What is where

| Folder | What it holds |
| --- | --- |
| [`spec`](spec) | The style specification |
| [`styles`](styles) | The official styles |
| [`example`](example) | Content and data of the example application, which every style composes in its own way |
| [`preview`](preview) | The page that shows the example, and the scripts that take its pictures and measure it |
| [`site`](site) | The site, [livery.openlinkos.com](https://livery.openlinkos.com) |
| [`cli`](cli) | The `livery` command |
| [`trials`](trials) | What happened when a style was replaced in an application |
| [`test`](test) | The tests |

To change something here, read [CONTRIBUTING.md](CONTRIBUTING.md). To make a style, read [Contribute a style](spec/contribute.md).

## Licence

[MIT](LICENSE). Each style names the licences of its fonts, as [Ledger does](styles/ledger/LICENSES.md).
