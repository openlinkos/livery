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
- A **step** is the name of something to press, as a screen reader says it. `{ "press": "Edit", "number": 2 }` is the second one with that name. `{ "fill": "Name", "with": "Rope" }` fills a field, and `{ "key": "Escape" }` presses a key.
- `livery look "second step of the order"` takes a state by its name.
- **only** is `phone` or `desktop`, for a state that exists at one of them.
- **skip** leaves out addresses. One that ends with `*` leaves out everything that begins with it.
- **kinds** says which recipe a page is, when `livery look` takes it for another.
- An **exception** has the name of the rule, words that stand in the place, the element or the measurement, and the reason why it is right here. It holds for the places that it names, and not for others with the same cause. It is counted in the first line of the report.
- **samples** names pages that show parts of the interface side by side, such as a page with every button. The rule for one main action counts the buttons of a whole page, so it does not hold there. Every other rule does. A page on which somebody works is no page of samples.
- An exception and a page of samples need a reason. Without one they do not count, and the report says so.

After a step, nothing is sent to a server that would change something there. A state that comes only after the server has answered needs an address of its own or data for tests.
