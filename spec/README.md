# Livery style specification, version 1

Livery is Agent UI Infra: agent-native UI infrastructure. It consists of this specification, official styles made to it, and tools for agents.

A **style** is a complete design system in one folder. It holds the reasons for the design, the values, the source of the components, the source of the pages, the rules for agents and the checks. A person chooses a style by looking at it. The person's agent reads the folder and builds with it, or replaces the interface of an existing project with it.

This specification says what the folder holds, what the things in it are called, and when the work with it is done. MUST and MUST NOT are requirements. Everything else is explanation.

## What to read

| You want to | Read |
| --- | --- |
| Build a new project in a style | [Use a style](use.md) |
| Give an existing project another style | [Replace a style](replace.md) |
| Know what a style contains | [What a style is](style.md), then [Vocabulary](vocabulary.md) and [Recipes](recipes.md) |
| Know what people can do in every style | [What people can do](capabilities.md) |
| Make a style | [Make a style](contribute.md). It says what to read before each step |
| Know what each part of a style has to say | [The layers of a style](layers.md) and [How a reason is written](reasons.md) |

`style.schema.json` is the schema of the file `style.json`, which every style has. `capabilities.json` is the list of what people can do, for programs, with how each line is tested. `difference.json` says where a style can stand in each of the eighteen decisions, and where each style stands.

## What it is made for

Changing code has become cheap: an agent restyles a large project in one session. A design that holds together has not. The specification follows from this:

1. A style decides everything that is seen and felt, down to where the main action stands and how a page moves. It is free to differ from every other style in all of it.
2. The agent changes the code of the project as much as the style needs. No interface between project and style is kept stable for its own sake.
3. Data, addresses, behaviour and texts belong to the project. A change of style loses none of them, and this is shown by counting.
4. A style says why. An agent that meets a case the style does not cover decides it from the reasons.

The specification prescribes React and CSS for official styles, so that their source can be used as it is. An agent that works in another framework reads the same folder and writes the parts anew from the source, the recipes and the rules.

## Versions

The specification has a whole number as its version, and `style.json` names the one a style was made to. A new version comes when a style that was valid would no longer be. Additions that leave every style valid are listed in [Changes](CHANGES.md).
