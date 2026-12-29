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

- **start** is the command that starts the application. Without it the script `dev`, `start`, `serve` or `preview` is run. **url** is the address of an application that runs already. `livery record` and `livery compare` take less time with a built version than with a server for development: give them its address with `--url`. The skill `livery-switch-style` says how to build it.
- **signIn** is done once before everything else. Use an account for tests, never one of a person.
- A **step** is the name of something to press, as a screen reader says it. `{ "press": "Edit", "number": 2 }` is the second one with that name. `{ "fill": "Name", "with": "Rope" }` fills a field and takes a `number` too, and `{ "key": "Escape" }` presses a key.
- `livery look "second step of the order"` takes a state by its name.
- **only** is `phone` or `desktop`, for a state that exists at one of them.
- **reads** names requests that only read although they are sent with POST, such as a search. They reach the server, and every other one is kept back. `POST /api/orders/:one/preview` holds for every order, and `POST /rpc/*` for everything that begins like this. `WebSocket /live` connects a socket and lets through what the page says on it while it opens. Never name a request here that changes something.
- **writes** names requests that change something although they are sent with GET, such as one for which the server runs a command and writes that down. They are kept back. The command cannot find them by itself, so look for them in the source of the server first.
- **skip** leaves out addresses. One that ends with `*` leaves out everything that begins with it.
- **kinds** says which recipe a page is, when `livery look` takes it for another.
- An **exception** has the name of the rule, words that stand in the place, the element or the measurement, and the reason why it is right here. It holds for the places that it names, and not for others with the same cause. It is counted in the first line of the report.
- **samples** names pages that show parts of the interface side by side, such as a page with every button. The rule for one main action counts the buttons of a whole page, so it does not hold there. Every other rule does. A page on which somebody works is no page of samples.
- An exception and a page of samples need a reason. Without one they do not count, and the report says so.

No command lets a request to the server that changes something there, neither while a page opens nor after a step. The exceptions are signing in, a GET that `writes` does not name, and a flow that may send. It keeps the request back and says so at the end of its report. A state that comes only after such an answer needs an address of its own or data for tests.
