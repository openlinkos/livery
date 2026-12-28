# Goals

[中文](GOALS.zh-CN.md)

## Purpose

Agents write your product. You see an interface that you like and give its address to your agent, and the agent builds yours with the complete design system behind it. When you want another one later, you say one more sentence. The agent composes the whole product anew in that style, and then checks item by item whether people can still do what they could do before.

Livery is Agent UI Infra: agent-native UI infrastructure. It consists of a public style specification, official styles made to it, and tools for agents. A style is a complete design system in one folder.

## Who it is for

People and small teams whose products are written by agents. The projects of OpenLinkOS come first.

## Goals

| Goal | What it means |
| --- | --- |
| **G1. Wanted at first sight** | Every style in this repository is a mature and complete design system. Each decision in it follows from the people it is made for, and the reasoning can be written down |
| **G2. Usable** | One sentence is enough for an ordinary model to build an interface with a style |
| **G3. Replaceable** | A whole product changes to another style. Its pages are composed anew in that style, and afterwards what people could do before is checked. A product can also take over a newer version of its style |
| **G4. Possible to make** | An AI or a person who is good at design makes a style from the public specification, and the first three goals hold for it as well |
| **G5. Used by its makers** | The products of OpenLinkOS run on Livery |

## Not doing

- No compatibility with shadcn or with any other existing protocol.
- No variants of a style that differ only in colours, fonts and corners, and no theme generator.
- No promise that the code of the pages stays the same when the style changes.
- Livery calls no model. You bring your own agent.
- No machine gives a style a mark for beauty.

## Version 1.0

Version 1.0 comes when all three of these are facts.

1. The products of OpenLinkOS run on Livery styles every day, and one of them has been changed from one style to another.
2. The styles cover more kinds of product than back-office applications, and at least one style was made by somebody else.
3. A team outside OpenLinkOS has followed the README and uses Livery in its own product.

## When goals conflict

An earlier line goes before a later one.

1. The interface looks good.
2. A change of style loses nothing.
3. An ordinary model can do the work.
4. Styles really differ from each other.
5. The specification stays small.
6. Livery gets more features.

## References

| Part | What we follow |
| --- | --- |
| Changing the style and checking the result | No project that we could follow. We learn from our own products and [trials](trials/README.md) |
| How a style is found and comes into a project | The idea of [shadcn/ui](https://ui.shadcn.com), without its protocol |
| What makes a style complete | The guides to [components](https://carbondesignsystem.com/components/overview/components/) and [charts](https://carbondesignsystem.com/data-visualization/getting-started/) of Carbon, the [scenario patterns](https://primer.style/product/scenario-patterns/) of Primer, one for each action, the [page templates](https://shopify.dev/docs/api/app-home/latest/patterns) of Polaris, and the way Material [writes down its reasoning](https://m3.material.io/styles/color/system/how-the-system-works) |
| How a new style begins | From one concrete thing: a printed piece, an instrument, a timetable, a place where people work. A style that changes only colours and fonts is not accepted |
| How the project moves on | [Beacon](https://github.com/openlinkos/beacon), which publishes its goals and an ordered list of what is left. The list of Livery is in [AGENTS.md](AGENTS.md#what-is-left-in-order) |
