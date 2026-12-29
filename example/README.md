# The example application

Fulmar runs an invented research station in Antarctica. Every style of this repository draws it. Its data, its words and its addresses are here, and nothing in this folder says how anything looks.

A style imports all of it from `@openlinkos/livery-example` and changes none of it, because every style shows the same. What your people need and the station does not name, such as what has changed since the last watch, is worked out in your own `example/` from what is there, such as the times. When that is not enough, propose the new data in the issue about your style. The data is held in memory, so a reload begins again. The time is always 14 November 2026, 10:24 UTC: use `now`, and not the clock of the computer.

`pnpm new-style <name>` makes a style in which no page is drawn yet. It shows the questions, the data, the words and the tests of every address below. [Make a style](../spec/contribute.md) says how to go on from there.

## Pages

| Address | Recipe | The data | More about one of them | What can be done | Words |
| --- | --- | --- | --- | --- | --- |
| `/` | `overview` | `useToHandle`, `useWaiting`, `coursesOf`, `useExperiments`, `useFlights`, `useStock`, `useParties`, `conditions` | `hoursOf`, `lastsOf` | `orderStock`, `setExperiments`, `callParties` | `text.overview` |
| `/experiments` | `list` | `useExperiments`, `fields` | `hoursOf`, `completeOf`, `personOf` | `setExperiments`, `removeExperiments`, `exportReadings` | `text.experiments` |
| `/experiments/<id>` | `object` | `useExperiments` | `hoursOf`, `daysOf`, `completeOf`, `measureOf`, `seriesOf`, `ranges`, `instrumentsOf`, `notesOf`, `personOf` | `setExperiments`, `removeExperiments` | `text.experiments` |
| `/experiments/new`, `/experiments/<id>/edit` | `form` | `usePeople`, `fields` | | `addExperiment`, `editExperiment` | `text.form` |
| `/samples` | `empty`, then `list` | `useSamples` | `useExperiments` | `removeSample` | `text.samples` |
| `/flights` | `list` | `useFlights` | `windowOf`, `personOf` | `setFlight` | `text.flights` |
| `/flights/<id>` | `object` | `useFlights` | `windowOf`, `cargoOf`, `usePapers`, `personOf` | `setFlight`, `addPapers` | `text.flights` |
| `/weather` | `single` | `conditions`, `weather`, `windowOf` | | | `text.weather` |
| `/stock` | `list` | `useStock` | `stockStateOf`, `lastsOf`, `orderOf` | `orderStock` | `text.stock` |
| `/stock/<id>` | `object` | `useStock` | `stockStateOf`, `lastsOf`, `orderOf` | `orderStock` | `text.stock` |
| `/orders` | `list` | `useOrders`, `orderCourse` | `personOf` | `moveOrders` | `text.orders` |
| `/orders/<id>` | `object` | `useOrders`, `orderCourse` | `personOf` | `moveOrders` | `text.orders` |
| `/team`, `/team/<id>` | `list`, `object` | `usePeople` | `useExperiments` | | `text.team` |
| `/field-parties`, `/field-parties/<id>` | `list`, `object` | `useParties` | `personOf` | `callParties`, `bringBack` | `text.parties` |
| `/samples/new`, `/flights/new`, `/flights/<id>/edit`, `/stock/new`, `/stock/<id>/edit`, `/orders/new`, `/orders/<id>/edit`, `/team/new`, `/team/<id>/edit`, `/field-parties/new`, `/field-parties/<id>/edit` | `form` | `useFormAt` | `personOf` | The form saves itself | `text.forms` |
| `/settings` | `settings` | `useSettings` | | `saveStation` | `text.settings` |
| `/settings/notices` | `settings` | `useSettings` | | `saveNotices` | `text.settings` |
| `/sign-in` | `sign-in` | `brand` | | `signIn` | `text.signIn` |
| `/about` | `public` | `conditions`, `daylight`, `useExperiments`, `usePeople`, `useFlights`, `brand` | `personOf` | | `text.public` |
| Any other address | `empty` | | | | `text.missing` |

- `areas` and `pages` hold the navigation, and `pageAt` says to which page an address belongs. `useWaiting` says how many urgent things there are on each page.
- `screens` lists twenty addresses that the preview, the pictures and the checks go through.
- `text.account`, `text.palette` and `text.frame` hold the words of the frame, and `text` itself those that every page uses, such as `text.cancel`.
- What can be done is in `actions`. An action that can be taken back returns the function that takes it back.
- `format` writes numbers and times.

## Addresses

`useAddress` gives the present address, `go` leads to another one, and `href` makes the address that a link has. Put a link in the page as `<a href={href(to)}>`, and call `go(to)` when it is pressed without a key held down.

Call `onHistory((change) => change())` once, when the application is first drawn. Until then the page does not follow the Back and Forward of the browser. A style that shows a step as a movement starts it there and calls `change` inside it. The `example/app.tsx` of a new style has the plain form.

A list keeps in its address what was chosen in it. `setQuery` changes that, and `useQueryOf` reads it. The preview and the tests use these names:

| In the address | It means |
| --- | --- |
| `?q=weather` | The search |
| `?by=name`, `?by=-name` | The order, up and down. `orderIn` and `setOrder` read and write it |
| `?show=loading`, `?show=failed` | `/experiments` as it is while its data comes, and as it is when the data does not come |

The style chooses the other names, such as the one of a filter.

## Forms

`useFormAt` gives a short form as data: its questions, what is wrong with an answer, and what happens when it is saved. A style draws these with its own fields. The form of an experiment is longer, and each style composes it from `text.form`: name, code, field, place, lead, interval, first day, when a gap is reported, whether the lead is called, notes and files.

## What the tests hold on to

The tests find things as a person with a screen reader does: by their role and their name. The names are the words in `text`, so place them as they are written there. `tested` in [`spec/capabilities.json`](../spec/capabilities.json) says for each capability at which address it is tried, what is pressed and what has to come of it.
