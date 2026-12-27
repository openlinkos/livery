# Loans

The loan desk of a maritime museum: it lends objects to other museums and gets them back. Vite, React 19 and TypeScript, without a server. The data is in `src/data`, the logic in `src/logic`, and the state lives in `src/app/store.ts` while the application runs. "Today" is a fixed day in `src/data/settings.ts`.

## What people do here

Six people of the museum use it all day, at a desk and on a phone in the store.

- **See what needs somebody**: loans that are late, requests that wait for an answer, readings outside the limits, and what leaves or comes back in the next two weeks. With them stand how many objects and loans are out, for what sum, and how that went over the last 26 weeks.
- **Find a loan** by its exhibition, its borrower or its number, by its state, and by who handles it, and put the loans in an order.
- **Read a loan**: borrower and contact, period, objects with their value, climate at the borrower week by week, condition reports, and what happened when.
- **Move a loan on**: approve, record packing, departure, arrival and return, or cancel it. Hand it over to a colleague. Approve or hand over several at once. Take each of these back.
- **Enter a loan**, with the rules in `src/logic/draft.ts`. An object that is not free in the period says why. What was typed is not lost by accident.
- **Write a condition report** on an object of a loan.
- **Look after the objects**: where each one is, when it is back, how often it was lent, what it bears, and which loans it had.
- **Keep the couriers** who travel with the objects: add and remove them.
- **Change the settings**: the terms of a loan, the climate for a new one, and the reminders.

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
