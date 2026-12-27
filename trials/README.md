# Trials

A trial shows whether one sentence and the page of a style are enough for an agent. It gets a fresh copy of an application and nothing else, and afterwards a script measures what it made.

[Loans](loans.md) describes the application, the tasks and the runs so far. [`runs`](runs) has every measurement of every run.

## Begin a run

You need what [CONTRIBUTING.md](../CONTRIBUTING.md) names, and the Chromium of Playwright.

```sh
pnpm install
pnpm --filter ./cli run build
node trials/run.ts prepare redo ../loans-1 --style docket
```

The folder is outside of this clone, because an agent that finds this repository finds the answers in it. `prepare` puts the application there with one commit, installs its packages, notes when and how the run began in `../loans-1.trial.json`, and prints the sentence.

| Task | The agent gets | Command |
| --- | --- | --- |
| `build` | Loans without its interface: the data, the logic with its tests, and what people do there | `prepare build <folder> --style <style>` |
| `redo` | Loans in the style Ledger | `prepare redo <folder> --style docket` |
| `redo`, the way back | The result of an earlier run | `prepare redo <folder> --style ledger --from <folder of that run>` |
| `add` | Loans in the style Ledger | `prepare add <folder>` |

The sentence names the page of the style on the site. To try a page or a command that is not published yet, serve the site from your clone and name it with `--site http://127.0.0.1:<port>`.

## Run the agent

Nothing here starts an agent by itself. The application runs on port 4173. When several runs go on at the same time on one machine, give each session another one in the variable `PORT`.

1. Start an agent in the folder, in a session that knows nothing of Livery: no memory, no other folders, no skills of your own.
2. Take an ordinary model of the middle tier. The strongest one finds its way through instructions that are not good enough.
3. Say the sentence and nothing else. When it asks a question, answer as the owner of the application would, and write the question and the answer into `--note`.
4. Note how long it took and how many tools it called. Save what it wrote at the end in a file.
5. Do it at least three times with the same sentence. One run says little, because the runs of one model can differ a lot.

## Score it

```sh
node trials/run.ts score ../loans-1 --model "<model>" --minutes 36 --calls 81 --report answer.md
node trials/run.ts table
```

`score` works in copies and leaves the folder as it is. It takes about ten minutes, most of them for opening pages. It writes `runs/<day>-<task>-<style>-<number>.json`. `table` writes the tables in [`runs`](runs) and in [Loans](loans.md) anew from these files. Commit both.

| Measured | How |
| --- | --- |
| Usable | The packages install, the types are right, it builds, and all tests pass, those of the logic and those in the browser |
| Tests | Which files were changed, and which expectations read differently now |
| Style | `livery check`, with the number of errors by rule, and how many of them lie in files of the style that nobody touched |
| Loss, for `redo` and `add` | `livery compare` between the start and the end, by its three layers. The flows are those of [`flows.json`](flows.json) and not those that the agent wrote down. When an agent has built another way to the same end, add its steps there |
| Old style | What only the style before had and is still there |
| Copy of the style | Files and lines that the agent changed in it |
| Own report, for `redo` and `add` | Of what `livery compare` misses, how much the agent named in its answer or wrote down in the project |

The last one compares words, and an agent may use others. Read the answer, and name with `--named <id>` what it says and the script did not see.

## Change the application

[`loans`](loans) is a project of its own, with its own packages. `pnpm install` in this repository does not touch it. It is in the style Ledger, as `livery use` and `livery update` have left it. The `livery` command itself is not in the repository, and `prepare` puts the one of your clone into every copy.

After a change, prepare a copy and run its checks there: `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `node .livery/livery.mjs check`.

`livery check` finds two errors in the application as it is, both in Ledger 1.3.0. They belong into the style and are not corrected here, so a run of `add` begins with them:

- `truncated`: on the overview from 680 to 1080 pixels, the unit "thousand €" of a figure is cut off by 2 pixels.
- `overlap`: on a phone, the buttons that order the loans and the objects lie over each other. Three of them cannot be pressed, so the command could not look at what they open.
