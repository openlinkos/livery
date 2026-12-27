# The livery command

It brings a style into a project, says how the parts of it are used, and checks and compares the pages that were built with it. The site serves it as one file without dependencies, `livery.mjs`, which needs Node 22. In a project it is `.livery/livery.mjs`. In a clone of this repository `node cli/bin/livery.js` runs the source, with the styles of the clone, and needs Node 24.

| Command | What it does |
| --- | --- |
| `livery list` | Lists the styles, with one line about each |
| `livery use <style> [--to <folder>]` | Copies the style into the project and prints what to do next. It finds out by itself whether the project is new, has an interface, or has another style. In a project that has this style already it writes the command and the skills anew and leaves the style as it is |
| `livery guide [<topic>]` | Prints how a recipe, a component or a value is used, from the copy in the project. `start`, `rules`, `values`, `checks` and `states` are topics too |
| `livery find "<what you need>"` | Finds the part of the style for it, in English or Chinese words |
| `livery check` | Reads the source, opens the pages of the running application and measures them |
| `livery look [<address>…] [--dark]` | Puts pages of the application beside the pages of the same kind in the style, and prints the questions to answer about them. It does not judge |
| `livery changes` | Shows what the project has changed in its copy of the style |
| `livery inventory --pages <file> --out <file> [--pictures <folder>]` | Counts links, fields, buttons, headings and texts on running pages at 1440 and 390 pixels, and the handlers in the source |
| `livery compare <before> <after>` | Names what the first inventory has and the second has not, and the pages on which it is now |

`--json` prints what a program can read. A command ends with 0 when all is well, with 1 when it found something and with 2 when it could not do or see something. `livery check <folder>` with the folder of a style in it says what the specification asks for and the style does not have.

Not there yet: a command that brings a newer version of a style into a project, and one that records what a form sends before a change of style.

## livery check

It starts the application, or takes the one at `--url`. It opens the addresses that the source names and those to which links lead, and presses what opens a menu, a dialog, a tab or a fold. It measures each page in light and in dark, at 28 widths from 360 to 1440 pixels and as a phone, under the pointer and with the focus, and with names of sixty letters. `livery guide checks` lists the rules.

The first line of the report says what was found and what was looked at. Each finding has the page and the state, the widths, the element, what was measured and what is required, the file and the line when they can be known, how to correct it, and a picture. What could not be opened is listed at the end, and the command then ends with 2.

It uses the Playwright of the project. The pages in [`test/check`](../test/check) have one planted mistake each, or look like one and have none. A test holds the command to both.

## What it writes into a project

| Path | What it holds |
| --- | --- |
| `.livery/livery.mjs` | The command, in the version that brought the style |
| `.livery/lock.json` | The style, its version, where it came from, the hash of every file as it was copied, and in `replaces` the texts that only the old interface has. `livery check` counts each place with one of them |
| `.livery/project.json` | Written by the project: how the application starts, states that are hard to reach, exceptions with their reasons. `livery guide states` describes it |
| `.livery/cache`, `.livery/out` | The style with its example, for reading, and pictures and reports. Neither is kept in Git |
| `.claude/skills`, `.agents/skills` | Three skills for agents: to build, to change the style, to judge pages |
| `AGENTS.md` | One section between two marks. `CLAUDE.md` gets the same one when it does not name `AGENTS.md` |
