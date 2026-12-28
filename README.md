# Livery

Livery is Agent UI Infra: agent-native UI infrastructure. It consists of a public style specification, official styles made to it, and tools for agents. A style is a complete design system in one folder: reasons, values in light and dark, the source of every component and every page, rules for agents, and checks.

You look at the styles and choose one. Your agent reads the folder and builds your interface with it, or replaces the interface that you have.

## See a style

You need Node 26 and pnpm 12. `npm install --global pnpm@12` installs pnpm.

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

> Use https://livery.openlinkos.com/ledger.md to build this project's interface.

The page has two lines for the agent to run. They download one file, which needs Node 22 and no packages, and copy the style, the command and three skills for agents into the project.

When the project has an interface already, say this:

> Use https://livery.openlinkos.com/docket.md to redo this project's interface.

The agent composes every page anew. Before that it records what the interface does, and afterwards it compares the result with the record. [Replace the style of a project](spec/replace.md) says what you are asked and when the work is complete. [Trials](trials/loans.md) lists what agents made of this sentence in one application.

## Make a style

When no style here suits the work that you know, make one. It can join this repository. [Make a style](spec/contribute.md) says where to begin and what a complete style is. An agent that designs can do it in a clone of this repository:

> Read spec/contribute.md and make a new style, for nurses who hand a ward over to the next shift.

## What is where

| Folder | What it holds |
| --- | --- |
| [`spec`](spec) | The style specification |
| [`styles`](styles) | The official styles |
| [`example`](example) | Content and data of the example application, which every style composes in its own way |
| [`preview`](preview) | The page that shows the example, and the scripts that take its pictures and measure it |
| [`site`](site) | The site, [livery.openlinkos.com](https://livery.openlinkos.com) |
| [`cli`](cli) | The `livery` command |
| [`skills`](skills) | What an agent follows step by step: to build in a style, to change a style, to look an interface over, and to make a style |
| [`trials`](trials) | An application, tasks for agents, a script that measures what they made of it, and every result |
| [`test`](test) | The tests |

[Goals](GOALS.md) ([中文](GOALS.zh-CN.md)) says what Livery is for, what it does not do and what version 1.0 is. [What is left, in order](AGENTS.md#what-is-left-in-order) says what comes next.

To change something here, read [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

[MIT](LICENSE). Each style names the licences of its fonts, as [Ledger does](styles/ledger/LICENSES.md).
