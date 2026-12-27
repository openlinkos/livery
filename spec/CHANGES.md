# Changes of the specification

## Version 1, 26 December 2026

The first version. Added on the same day: the example of a style shows each component alone under `/parts/<name>`.

Added on 27 December 2026:

- [What people can do](capabilities.md) lists what a person can do on each kind of page, and which of it every official style lets people do. `style.json` declares it in `capabilities`. The field may be left out by a style that is not in this repository, so that every valid style stays valid.
- Checks 29 and 30: each line of that list is done in the example, and everything that can be pressed there does something.
- [Vocabulary](vocabulary.md): `turn` goes to the next object of a list and to the one before, and `steps` shows the way of an object from its first step to its last.
- [Replace a style](replace.md) compares the capabilities of the two styles before the first page is changed.
- [Use a style](use.md) and [Replace a style](replace.md) are for the person who gives the work to an agent. The steps of the agent are in the skills that come into the project with the style.
- [Checks](checks.md) begins with what `livery check` measures and what `livery look` shows. The numbers are the same. Checks 5, 9, 15, 16, 22, 23 and 26 are for a style alone now, because no command looks at them in a project.

Corrected on 26 December 2026, when the second style, [Docket](../styles/docket), was measured. These places had assumed something that is true of Ledger only:

- [Vocabulary](vocabulary.md): `on-raised` is what is read on something that lies over the page, and `on-mark` is what is read on the mark of a state. A style may have a dark dialog on a light page, and may say a state with a surface. A style without them lists both under `without`.
- [The schema](style.schema.json): a size in `promises.sizes` may be a pair, for a size that follows the width of the window.
- Check 13: the main action may be tied to a side of the window and not to the title.
- Check 15: a state may be a plane with its word on it, and not a sign beside a word.
- Check 17: what lies behind a bar that stays in the window is measured when it has been scrolled free.

Two checks were made stricter, because Docket had passed all scripts with these faults: grey is looked at in dark as well (9), and a long name is part of checking the width (18).

Corrected after an application had been built with Ledger, given Docket, and given Ledger again. It is the application of [the trials](../trials/loans.md):

- [Replace a style](replace.md) was written anew. It begins with a count at two widths and with pictures, asks for the changes that the project had made in its copy, has a table for the components besides the one for the pages, and says what a script does not see.
- [Use a style](use.md) says what a project has to bring itself, and in which order to begin.
- Check 18: no words lie on other words, no button on another, and no words are cut off without a sign of it. It is looked at in four widths. A page of the project had fallen into itself on a phone, a sum had lost its last sign at 768 pixels, and every script had passed.
