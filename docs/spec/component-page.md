# Component pages

Every component has a page in [`docs/components`](../components), written for an agent that has never seen the component and will not look at its code. What a page does not say will be guessed.

The page has these headings, in this order, and no others. A test checks them.

| Heading | What stands there |
| --- | --- |
| The name | One sentence: the `summary` of the definition, word for word. |
| **When to use** | Two to four cases, by what a person wants to do. |
| **When not to use** | A table: instead of this component for that, use the other one. Every component that could be confused with it. |
| **Examples** | The most common case first. Real words, real data, no `foo`. Every example is type checked. Each has a sentence that says what to notice. |
| **Props** | Written from the definition. Nothing is added by hand. If something has to be explained, the description in the definition is not good enough. |
| **Content** | How to word labels, titles, messages; how long; which icons. With examples of right and wrong words. |
| **States** | What the project does to bring each state about, and when. Including empty, loading and failed, for what shows data. |
| **Keyboard** | A table of keys, or one sentence that it does not take the focus. |
| **Accessibility** | What the component does by itself, and what is left to the project. |
| **Do and do not** | Three to six rules that people break, then one wrong example and the right one for the same thing. |
| **For styles** | Written from the definition: parts, choices, states, messages. What the base draws with `::before` and `::after` comes from the comments in its CSS. Below it, by hand, what a style has to know and cannot see there. |

## How to write

- Short sentences, plain words, present tense. No praise, no "simply", no "powerful".
- Say what to do before what not to do, and the reason when it is not obvious.
- One thing is said in one place. What holds for all components is in [the conventions](conventions.md), and the page does not repeat it.
- Write a rule so that one can tell whether it was followed: "at most three", not "not too many".
- Example data is invented: machines, keys, deployments. The host is `example.com`.

## Examples in documents

A block marked `tsx` is given to the type checker. It is either elements, or a function. It leaves out the imports, and names handlers without declaring them. It uses only components that exist.

A block marked `tsx wrong` shows what not to write, and one marked `tsx template` has blanks to fill in. Neither is checked.
