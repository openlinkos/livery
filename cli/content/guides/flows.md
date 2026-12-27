# Flows

A flow is one thing that people do from the beginning to its end, such as "return a loan". It is done before the interface changes and again afterwards. The steps may be others then. What it ends with stays.

Write three to ten into `.livery/record/flows.json`, one for each thing that people come for, and at least one on a phone:

```json
[
  {
    "goal": "Return a loan",
    "start": "/loans",
    "steps": ["Snow radar", "Return", { "fill": "Condition", "with": "Good" }, "Return"],
    "end": [
      { "sent": "POST /api/loans/14/return" },
      { "says": "returned" },
      { "address": "/loans/14" }
    ]
  },
  {
    "goal": "Find what is overdue",
    "start": "/",
    "phone": true,
    "steps": ["Overdue"],
    "end": [{ "says": "Snow radar" }, { "not": "Cable drum" }]
  }
]
```

- A **step** is the name of something to press, a field to fill or a key. `livery guide states` describes the forms.
- An **end** is what is true when it has worked. `says` are words that can be seen, `not` are words that cannot, `address` is where one is, `sent` is a request that left the page, `kept` is a key in the storage of the browser whose value has changed.
- Take an end that would not be true without the flow. "The page shows Loans" is true before the first step, and then the command refuses the flow.
- Prefer what was sent or kept, or what can still be seen after the page was loaded again, over a message that goes away.
- A flow may change data. Run it against data for tests.

`livery record` does each flow, says which ends are not reached, and writes the ends down for good when all are. From then on the steps can be changed and the ends cannot. When an end was wrong in the old interface, begin the record anew before you change the interface.
