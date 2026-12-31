# States that the command does not reach by itself

`livery check` opens every page that it finds through links and through the addresses in the source, and presses what opens a menu, a dialog, a tab or a fold. What it cannot reach is written into `.livery/project.json`. Each part of it can be left out. The file belongs to the project and to Git.

```json
{
  "start": "npm run dev",
  "signIn": {
    "at": "/sign-in",
    "steps": [{ "fill": "Email", "with": "test@example.com" }, { "fill": "Password", "with": "test" }, "Sign in"]
  },
  "states": [
    { "name": "second step of the order", "at": "/orders/new", "steps": [{ "fill": "Item", "with": "Rope" }, "Next"] },
    { "name": "the menu on a phone", "at": "/", "steps": ["Menu"], "only": "phone" },
    { "name": "nothing there yet", "at": "/orders?demo=empty" }
  ],
  "reads": ["POST /api/search"],
  "writes": ["GET /api/machines/:one/users"],
  "skip": ["/admin/export"],
  "kinds": { "/today": "overview" },
  "exceptions": [
    { "rule": "truncated", "where": ".log-line", "reason": "A line of a log is cut on purpose. The row opens the whole of it." }
  ],
  "samples": [{ "at": "/parts", "reason": "It shows every component beside its code. Nobody works on it." }]
}
```

- **start** is the command that starts the application. Without it the script `dev`, `start`, `serve` or `preview` is run. **url** is the address of an application that runs already.
- **signIn** is done once before everything else. Use an account for tests, never one of a person.
- A **step** is the name of something to press, as a screen reader says it. `{ "press": "Edit", "number": 2 }` is the second one with that name. `{ "fill": "Name", "with": "Rope" }` fills a field and takes a `number` too, and `{ "key": "Escape" }` presses a key.
- `livery look "second step of the order"` takes a state by its name.
- **only** is `phone` or `desktop`, for a state that exists at one of them.
- **reads** names requests that only read although they are sent with POST, such as a search. They reach the server, and every other one is kept back. `POST /api/orders/:one/preview` holds for every order, and `POST /rpc/*` for everything that begins like this. `WebSocket /live` connects a socket and lets through what the page says on it while it opens. Never name a request here that changes something.
- **writes** names requests that change something although they are sent with GET, such as one for which the server runs a command and writes that down. They are kept back. The command cannot find them by itself, so look for them in the source of the server first.
- **skip** leaves out addresses. One that ends with `*` leaves out everything that begins with it.
- **kinds** says which recipe a page is, when `livery look` takes it for another.
- An **exception** has the name of the rule, words that stand in the place, the element or the measurement, and the reason why it is right here. It holds for the places that it names, and not for others with the same cause. It is counted in the first line of the report.
- The rule **not-opened** is for a control that `livery check` could not open. The report prints the exception for it. Open the control by hand, correct what is wrong there, and add the exception with what you saw as the reason. Its `where` has to be the whole one that the report prints.
- **samples** names pages that show parts of the interface side by side, such as a page with every button. The rule for one main action counts the buttons of a whole page, so it does not hold there. Every other rule does. A page on which somebody works is no page of samples.
- An exception and a page of samples need a reason. Without one they do not count, and the report says so.

No command lets a request to the server that changes something there, neither while a page opens nor after a step. The exceptions are signing in, a GET that `writes` does not name, and a flow that may send. It keeps the request back and says so at the end of its report. A state that comes only after such an answer needs an address of its own or data for tests.

## A built version for record, compare and check

`livery record`, `livery compare` and `livery check` load every page many times. A server for development can send one page in several hundred files. On a console with 160 pages a complete comparison took 39 minutes with such a server, and 14 and a half with the built version. So build the project, serve the result with the same data behind it, and give its address with `--url`.

- Build with source maps, and do not minify. With Vite this is `vite build --sourcemap --minify false`. The source maps say which files of the source a page uses, and in minified code nobody can see that. Without this `livery compare` and `livery check` open every page after each change.
- When the type check of the build stops at a file of the new style, do what `livery use` and `livery switch` print before the record: install the packages, and change `lib` in the settings of TypeScript. The old interface stays as it is.
- After a change, build again and run `livery compare` or `livery check` again. It opens only the pages on which a changed file has an effect. When the build is older than the source, it says so and opens nothing more.
- Keep the same data behind the application until the change is done. `livery record` says at its end where the data came from. With other data the names and addresses of records are others. `livery compare` then says so at the beginning of its report, and cannot compare what names them.
- Keep the same address. With another one every page is opened again.
- A first `livery check` opens about 200 states at most. When its first line says "Not complete", run `livery check --most all` in the background before you correct anything. The checks after it open as many.
- Run `livery compare --again` and `livery check --again` before you say that the change is done. They open every page once more.
- When the data stands in files of the source and no server sends it, use the server for development. The commands find such data only there.

## An answer to livery compare

`livery compare` asks about what it does not find any more. Look at it in the new interface first. When it is there in another place or form, say where: `livery compare --found <id> --why "/address: what you saw there"`.

- The address is that of the page where it is now, such as `/orders/:one`. The command looks up whether the application has that page.
- What you saw there it cannot look up. When you did not see the thing, leave it open and say so.
- To correct an answer, give another one with the same id. `livery compare --undo <id>` takes it back, and the thing is open again.
- An answer that was taken says so in its first line. It ends with 1 while something is left, and with 2 only when it was not taken.
