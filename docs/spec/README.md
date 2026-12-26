# The specification, version 1

What a component is, how it is used, how it can look, and how one checks that this is so.

| You want to | Read |
| --- | --- |
| Build a page | The page of each component in [`docs/components`](../components), then [layout](layout.md) and [patterns](patterns.md). [The page set](../../pages/README.md) has whole pages to start from. `livery check` finds what does not belong in one |
| Move a product that has its own CSS | [Moving a product](moving-a-product.md) |
| Write a component | [Conventions](conventions.md), then [the checklist](../contributing/component-checklist.md) |
| Write a style | [The style package](style-package.md), then [token roles](tokens.md), then [movement](motion.md) and [speed](performance.md#what-a-style-may-do) |
| Know what can move, and how a style says so | [Movement](motion.md) |
| Know what a component and a style may do in one frame | [Speed](performance.md) |
| Know what "conforms" means | [Conformance](conformance.md) |
| Know what there is, and what it is built on | [The catalogue](catalogue.md) |
| Write the page of a component | [Component pages](component-page.md) |
| Know why something is as it is | [Decisions](decisions.md) |

## Who decides what

| Decided by | What |
| --- | --- |
| The project | What a thing is and what it says: its words, its data, its intent, its condition. How closely things belong together. |
| The component | What it does, what the keyboard does, what assistive technology hears, how it adapts to little room. |
| The style | How everything looks: colour, type, distance, size, shape, depth, movement, icons. |

If a project has to say how something looks, something is missing: a word in a vocabulary, a component, a part. Add it here. Do not add a way around it.

## Documents and data

The specification is data in [`packages/spec`](../../packages/spec): interfaces, vocabularies, token roles, icons, the catalogue. The tables in these documents are written from the data by `pnpm generate`, and `pnpm lint` fails when they differ. The package holds the data as `spec.json` and these documents under `docs/`, so a project has both at the version it has installed.

What a machine can check is a check in the conformance suite, for a component, or in [the checks of whole pages](conformance.md#whole-pages). Where a document and a check differ, the check is right. The rest is in these documents.

## Versions

`specVersion` in the data is the major version. A style says in its manifest which one it was made for.

- **Major**: something that a project or a style may rely on was removed, renamed or changed its meaning, or a check became stricter.
- **Minor**: something was added. A style is still complete, because a component that it does not know takes its look from the token roles and the families. A new token role is not a minor change: every style would lack it.
- **Patch**: something was corrected.
