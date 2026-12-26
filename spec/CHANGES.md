# Changes of the specification

## Version 1, 26 December 2026

The first version. Added on the same day: the example of a style shows each component alone under `/parts/<name>`.

Corrected on the same day, when the second style, [Docket](../styles/docket), was measured. These places had assumed something that is true of Ledger only:

- [Vocabulary](vocabulary.md): `on-raised` is what is read on something that lies over the page, and `on-mark` is what is read on the mark of a state. A style may have a dark dialog on a light page, and may say a state with a surface. A style without them lists both under `without`.
- [The schema](style.schema.json): a size in `promises.sizes` may be a pair, for a size that follows the width of the window.
- Check 13: the main action may be tied to a side of the window and not to the title.
- Check 15: a state may be a plane with its word on it, and not a sign beside a word.
- Check 17: what lies behind a bar that stays in the window is measured when it has been scrolled free.

Two checks were made stricter, because Docket had passed all scripts with these faults: grey is looked at in dark as well (9), and a long name is part of checking the width (18). That no words lie on other words was added to the same check, after a page of a project had fallen into itself on a phone and every script had passed.
