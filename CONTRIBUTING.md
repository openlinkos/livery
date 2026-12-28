# Contributing

[GOALS.md](GOALS.md) says where Livery is going. [AGENTS.md](AGENTS.md) says [what comes next](AGENTS.md#what-is-left-in-order), and has the commands and the rules, for people and for agents. Name the goal that a change serves before you plan it. When it serves none, leave it for later.

Everyone who takes part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Report something

Use the [issue forms](https://github.com/openlinkos/livery/issues/new/choose). Describe a mistake with made-up names and values, never with the data of a real product. A picture with the width and the mode helps most.

Report vulnerabilities as [SECURITY.md](SECURITY.md) describes, and not as an issue.

## Change something

| You want to | Start with |
| --- | --- |
| Correct a style | Its `RATIONALE.md`: the look may have a reason. Then the value, the component or the recipe |
| Make a style | [Contribute a style](spec/contribute.md). Open an issue first with the first two sections of its rationale |
| Change the specification | An issue that shows which style or which project it stands in the way of |
| Correct the site | [site/README.md](site/README.md), which says where each text comes from |
| Change the command | `cli/src`, and a test in `test/cli.test.ts` |

A pull request has one purpose, says which goal it serves, shows pictures of what it changes in light and in dark, and says what was not checked.

By contributing you agree that your work is licensed under the [MIT licence](LICENSE).
