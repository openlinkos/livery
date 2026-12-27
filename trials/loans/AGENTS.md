# Loans

The loan desk of a maritime museum: it lends objects to other museums and gets them back. Vite, React 19 and TypeScript, without a server. The data is in `src/data`, the logic in `src/logic`, and the state lives in `src/app/store.ts` while the application runs. "Today" is a fixed day in `src/data/settings.ts`.

## Interface

Changed in the copy of the style, each marked "A change of this project" where it is:

- `Heartbeat` has the tone `away`, for a week in which an object was lent, with the value `--beat-away`.
- `Dialog` with a form begins in its first field, and with a finger on the dialog itself, so that no keyboard comes up over it.
- On a phone the question of a `Confirm` begins at the same edge as its title.

Components of this project, built from the values of the style, in `src/components`: `ObjectPicker` (several of a long list, with the reason why something cannot be had), `Passage` (the course of a loan as steps), `KindMark` and the states of loans and objects.

## Commands

`pnpm dev`, `pnpm build`, `pnpm typecheck`, `pnpm test` for the logic, `pnpm test:e2e` for the behaviour of every screen in a browser.

<!-- livery:begin -->
The interface is built in the Livery style Ledger 1.2.0-dev, in src/ledger.
- Before you change anything that is seen, use the skill `livery-build-ui`.
- To give the project another style, use the skill `livery-switch-style`.
- To judge how a page looks, use the skill `livery-review-ui`.
- Find a component: `node .livery/livery.mjs find "<what you need>"`
- When you are done: `node .livery/livery.mjs check`. It has to end with 0.
<!-- livery:end -->
