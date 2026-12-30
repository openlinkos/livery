# Use a style in a new project

You start a project, or have one with data and logic and no interface, and want its pages built in a style. An agent does the work. This page says what you tell it, what then stands in your project, and what you decide.

## What you tell your agent

Open the agent in the project and name the page of the style:

> Use https://livery.openlinkos.com/ledger.md to build this project's interface.

A style decides how pages look and behave. It does not know what your pages are for. When the project does not say it yet, write it into `AGENTS.md` first: who works with the application, and what they come for, most frequent first.

The page has two lines that the agent runs, and they need Node 22. The official styles are written for React. In another framework the agent writes the parts anew from the source and the rules, which is more work.

## What then stands in your project

| Path | What it holds |
| --- | --- |
| `src/<style>` | The copy of the style: its rules, values, components and pages. It belongs to the project |
| `.livery` | The `livery` command, and a file that names the style and its version |
| `.claude/skills`, `.agents/skills` | Three skills: to build, to change the style, and to judge how a page looks |
| `AGENTS.md` | The lines below. Every later agent reads them, also one that you ask for a small change |

```markdown
The interface is built in the Livery style <Style> <version>, in src/<style>.
- Before you change anything that is seen, use the skill `livery-build-ui`.
- To give the project another style, use the skill `livery-switch-style`.
- To judge how a page looks, use the skill `livery-review-ui`.
- Find a component: `node .livery/livery.mjs find "<what you need>"`
- When you are done: `node .livery/livery.mjs check`. It has to end with 0.
```

The steps of the work are in [`livery-build-ui`](../skills/livery-build-ui/SKILL.md). [The command](../cli/README.md) says what each part of it does.

## What you decide

- **The texts, the data, the addresses and the permissions.** The style brings none of them. Its rationale describes the voice in which its texts are written.
- **What the project needs and the style does not do.** The agent changes the value or the component in the copy, so that every page follows, and writes beside it what the project needed. `livery changes` lists these places.
- **When a newer version comes in.** `livery check` and the commands for a change of style say when there is one. `livery update` takes it over and keeps what the project has changed.

## When it is complete

`livery check` ends with 0. It opens every page that it can reach and measures it, from the width of a phone to that of a desk, in light and in dark. For this the project has Playwright installed. [Checks](checks.md) says what it measures.

`livery look` then puts the pages beside those of the style, and the agent answers the questions about them. Look at these pictures yourself: they are in `.livery/out`.
