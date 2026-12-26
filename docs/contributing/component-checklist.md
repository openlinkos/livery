# Writing a component

For the person or agent who adds a component. Read [the conventions](../spec/conventions.md) first, then this page to the end, then the files of `TextInput`, of `IconButton` and of `Field`: they are the pattern. If you find yourself doing something in another way, either you or the pattern is wrong. Say which in your report.

## Files

A component is these seven files. `<component>` is its name in small letters with hyphens.

| File | What it holds |
| --- | --- |
| `packages/spec/src/components/<component>/definition.ts` | The interface, as data. Exports the definition, `textInput`, and its props, `TextInputProps`. |
| `packages/conformance/src/components/<component>.ts` | Exports its suite, `textInputSuite`. |
| `packages/livery/src/components/<component>/<Name>.tsx` | The implementation. Exports the component, and functions that the definition names. |
| `packages/livery/css/components/<component>.css` | The plain look, in the layer `livery.components`. |
| `packages/livery/test/components/<component>.browser.test.tsx` | Broken examples for its own checks. |
| `packages/livery/test/examples.browser.test.tsx` | Shows every example of its page. One that does something, with a state, a form or `onConfirm`, is also used here as a person would. |
| `docs/components/<component>.md` | Its page, see [component pages](../spec/component-page.md). |
| `site/src/components/<component>.tsx` | Exports `examples`, for the site. |

**That they are there is all it takes to register a component.** `pnpm build` and `pnpm generate` write the indexes from the folders in `packages/spec/src/components`. The indexes are not committed. All seven files have to exist, or the build fails.

More files for one component stand in its folder.

## What components share

Look here before you write something. When two components need the same thing, move it here instead of writing it twice.

| Folder | What it holds |
| --- | --- |
| `packages/livery/src/foundation` | What every component is made with: `Press`, `Trigger`, `useField`, `useArrange`, `useMessages`, `useControllable`, `HiddenInput`, where the focus goes, the figures and the keys, and what [moves](../spec/motion.md): `KeepsOrder`, `Rolling`, `showChange`, `showOutcome`. `useSteady` gives [many entries the same handler](../spec/performance.md#what-a-component-may-do). |
| `packages/livery/src/lists` | Lists to pick from: how entries are grouped, searched, cut at 100, and what stands there instead of them. `useCommit` says when a search is sent. |
| `packages/livery/src/dates`, `packages/livery/src/charts` | Moments, ranges and the calendar; scales, the cursor, the table behind a chart. |
| `packages/livery/css/shared` | The look that parts of several components have, such as the days of a calendar. |
| `packages/spec/src/shared` | Parts, props and messages that several definitions have. |
| `packages/conformance/src/shared` | Checks that several suites have: controls, choices, overlays, what is spoken, what moves. |
| `packages/livery/test/shared`, `packages/livery/test/flaws.tsx` | Broken examples for these checks, and what helps to write others. |

A component contains other components wherever one fits: `Button`, `IconButton`, `Icon`, `Skeleton`, `Callout`, `EmptyState`, `Time`. It does not draw its own. A part is then a plain element that holds it, or there is no part.

If something in the conventions, the tokens or the general checks is missing or wrong, change it there, with a line in [the decisions](../spec/decisions.md) that says why. Do not work around it in one component.

## Order of work

1. Write the page without the generated tables: when to use, when not, examples as you would like to write them. If it is hard to explain, the interface is wrong.
2. Write the definition. Take names and words from the conventions.
3. Write the suite, then the broken examples.
4. Write the implementation, then the CSS.
5. Write the examples for the site and look at them.

```sh
pnpm build                                          # tests run on what was built
pnpm exec vitest run --project browser text-input   # the suite of one component, and its broken examples
pnpm exec vitest run --project browser style        # what the base has to meet as a style
pnpm generate                                       # fills in the tables of the documents
pnpm dev                                            # the site
```

## Definition of done

Answer each with yes or no. All have to be yes.

**The interface**

1. Can every prop be explained without saying how something looks?
2. Has every prop that also exists elsewhere the name and the kind it has [there](../spec/conventions.md#one-name-for-one-thing)?
3. Is every choice a closed list whose words say what is meant, and does each word differ from the others in its meaning and not only in its look?
4. Would leaving out any prop, part or state make a real page impossible? If not, is it gone?
5. Is what most projects need the default, so that the first example on the page has at most three props?
6. Has everything that a style may want to change a part, and nothing else?
7. Does every description tell an agent when to use the prop, not only what it is?

**Behaviour**

8. Does everything work with the keyboard alone, in the way the ARIA Authoring Practices describe?
9. Does the focus go somewhere sensible when something opens, closes, appears or is removed?
10. Is what changes by itself announced once?
11. Does it work controlled and not controlled?
12. Does it do something sensible with nothing, with one entry, with a thousand, with a very long name?
13. Does it work in a `Field` and outside of one, and is its value sent with a form? (Controls.)
14. Is it readable where whole pages put it: in a cell of a table, in a `Dialog`, beside other things, at 390 pixels, from right to left?
15. Are its own words in `messages`, in English and Chinese, as whole phrases without a plural?
16. Are figures, moments and amounts written for the `locale`?

**The suite**

17. Is every rule on the page that a machine can check, a check?
18. Does every own check have a broken example that differs from the right component in one thing?
19. Do the checks import nothing from `packages/livery`?

**The CSS**

20. Does the sheet contain only this component's parts, only token roles, only logical sides, and no `!important`?
21. Is every choice and every state visible, in light, dark and forced colours, by more than colour where it matters?
22. Does a component of a family only add to the family's look?

**Movement and speed**

23. Does it stand in `movements` in `packages/spec/src/motion.ts`, with every part that can come, go, move, change or be pressed? What does not move and could be expected to has a `note` that says why.
24. Does a list whose entries can change stand in `KeepsOrder`, and a figure that can change in `Rolling`?
25. Does the base have something quiet for each of its moments, and does `pnpm exec vitest run --project browser -t "<Name>/(moments|movement|less|settles)"` pass?
26. Does whatever looks for parts in the page use `stillThere`, so that it does not find what is only leaving?
27. Does it stay within [what a component may do in one frame](../spec/performance.md#what-a-component-may-do)? With a thousand entries, is only what has changed drawn again?

**The page and the site**

28. Could an agent that sees only the page use the component rightly on the first attempt? Give the page to one and try.
29. Does the site show every choice, every state, long words, and Chinese?
30. Have you looked at it in light, dark, comfortable, compact, and in a window of 320 pixels?

**All of it**

31. Do `pnpm build`, `pnpm typecheck`, `pnpm lint` and `pnpm test` pass?
32. Is nothing in it copied from another product: no code, no drawing, no set of values?
33. Does your report name what you were unsure about and what should change in what is shared?
