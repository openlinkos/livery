# Decision record

One JSON file for each direction, named as its pictures are: `score.json` beside `score-light.png` and `score-dark.png`. `scripts/distance.mjs` reads `decisions`. The rest is for the person who chooses and for whoever goes on with the work.

```json
{
  "name": "Score",
  "character": "Every piece of work is a line in time, and the lines that stop wait for you.",
  "for": "People who follow five to fifteen things at once and come back several times a day.",
  "signature": "The time that one was away runs again in two seconds.",
  "avoided": "Three dark panes with a conversation in the middle.",
  "costs": "A result is seen only after a press.",
  "tries": ["Press the time at which you left", "Hold the hand on the scale at an earlier minute"],
  "references": [
    {
      "source": "The manual of a music program, view of the arrangement",
      "seen": "A grey ground, clips in a colour of their own, place means time",
      "took": "Colour says which thing it is, and place says when",
      "left": "The mixer and the very small text"
    }
  ],
  "decisions": {
    "work": { "position": "follow", "says": "What happened while one was away comes first." }
  }
}
```

- `decisions` has all eighteen names of [How styles differ](../../spec/difference.md). `position` is a key in [`spec/difference.json`](../../spec/difference.json), and `says` is one sentence that a stranger understands.
- Two sentences that mean the same thing get the same position, also when they sound different. The number of differences is worth only as much as this is done honestly.
- `signature` is said without a colour, a font or a radius.
- `costs` names what the direction does badly. Every direction has something here.
- `references` lists also what was refused or could not be read.

After the choice, add:

| Field | What it holds |
| --- | --- |
| `chosen` | The date, and what the other two were |
| `said` | What the person asked for, word for word, with the date. Nothing is summarised |
| `never` | What this style does not do, each with the reason |
| `kept` | What was taken over from the directions that were not chosen |
| `changed` | Each decision that was changed later, with the picture that showed that it was wrong |
