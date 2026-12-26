# Terminal

A terminal, live or replayed.

## When to use

- A shell on a machine or in a container.
- The console of a program that draws its own screen, such as an editor or an installer.
- A recording of what happened in a terminal, to show how something is done or to see what went wrong.

## When not to use

| Instead of a terminal for | Use |
| --- | --- |
| Lines of a log | `LogViewer`: each line has a time and a source, and lines can be left out |
| A command to copy | `CodeBlock` with `kind="command"` |
| The output of a job that has ended, without colours and movement | `CodeBlock` |

## Examples

A shell. The machine has to know the size, and learns it as soon as the connection is there. The socket is kept from that moment on, because one that still connects takes nothing.

```tsx
import { Terminal } from "@openlinkos/livery";
import { useRef } from "react";

export function Shell({ address }: { address: string }) {
  const socket = useRef<WebSocket>(null);
  return (
    <Terminal
      key={address}
      label="Shell on web-01"
      output={(write, size) => {
        const opened = new WebSocket(address);
        opened.binaryType = "arraybuffer";
        opened.onopen = () => {
          opened.send(JSON.stringify(size()));
          socket.current = opened;
        };
        opened.onmessage = ({ data }) => write(new Uint8Array(data));
        return () => opened.close();
      }}
      onInput={(data) => socket.current?.send(data)}
      onResize={(size) => socket.current?.send(JSON.stringify(size))}
    />
  );
}
```

A console that people only look at, after the connection was lost.

```tsx
<Terminal
  label="Console of db-primary"
  output={(write) => {
    write("[ 0.000000] Booting\r\n");
  }}
  readOnly
  error="The machine closed the connection at 02:14."
  onRetry={() => {}}
/>
```

The shell of a colleague, which others watch. It has the size of the window of that person, and `write` takes each new size in its turn. `ref` gives the element with `focus()` and `paste()`, for a button that runs a command of the runbook.

```tsx
import { Button, Stack, Terminal, type TerminalElement, type TerminalSize } from "@openlinkos/livery";
import { useRef } from "react";

interface SharedShellProps {
  size: TerminalSize;
  onOutput: (give: (data: string | TerminalSize) => void) => () => void;
  onInput: (data: string) => void;
}

export function SharedShell({ size, onOutput, onInput }: SharedShellProps) {
  const terminal = useRef<TerminalElement>(null);
  const check = () => {
    terminal.current?.paste("systemctl status postgresql");
    terminal.current?.focus();
  };
  return (
    <Stack>
      <Terminal
        ref={terminal}
        label="Shell of Mei on db-primary"
        fixedSize={size}
        output={(write) => onOutput(write)}
        onInput={onInput}
      />
      <Button onPress={check}>Check the database</Button>
    </Stack>
  );
}
```

A recording, as the text of an asciicast file. It is not started by itself. It begins at the command that somebody was looking for, and nobody waits longer than two seconds for something to happen.

```tsx
export function Replay({ file, from }: { file: string; from: number }) {
  return (
    <Terminal
      label="Session of Ines on db-primary"
      recording={file}
      defaultPosition={from}
      idleLimit={2}
      moments={[
        { id: "1", position: 4.2, label: "df -h /var/lib/postgresql" },
        { id: "2", position: 61.8, label: "sudo systemctl restart postgresql" },
      ]}
    />
  );
}
```

The same as data, with another size after a while.

```tsx
<Terminal
  label="Starting the services on web-01"
  recording={{
    columns: 80,
    rows: 24,
    events: [
      [0, "$ "],
      [1.2, "docker compose up --detach\r\n"],
      [2.5, { columns: 120, rows: 30 }],
      [3.8, "\u001B[32m✔\u001B[0m Container web-api-1  Started\r\n"],
    ],
  }}
/>
```

How a person wants terminals to be belongs to that person, as the density does. It is given once, to `LiveryProvider`, and every terminal of the product follows. What is left out is left to the style.

```tsx
import { LiveryProvider, type TerminalSettings } from "@openlinkos/livery";

export function Appearance({ mine, children }: { mine: TerminalSettings; children: React.ReactNode }) {
  return (
    <LiveryProvider terminal={{ textSize: 15, palette: "soft-dark", ...mine }}>
      {children}
    </LiveryProvider>
  );
}
```

## Props

<!-- generated: props Terminal -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | What it is connected to: “Shell on web-01”. It is spoken, not shown. |
| `output` | `(write: (data: string \| Uint8Array \| { readonly columns: number; readonly rows: number }) => Promise<void>, size: () => { readonly columns: number; readonly rows: number }) => (() => void) \| Promise<unknown> \| void` |  | For a live terminal: called once, when it is ready. Give what the program writes to `write`, as it comes, and return a function that stops that, also from an `async` function. `size` gives the size at that moment: tell it to the program as soon as the connection is there. The promise is kept when the data is drawn: wait for it when a program writes faster than that. In a terminal with a `fixedSize`, `write` takes the next one as well, in its turn. |
| `onInput` | `(value: string) => void` |  | For a live terminal: called with what a person types or pastes, as the program expects it. Required unless `readOnly`. |
| `onResize` | `(value: { readonly columns: number; readonly rows: number }) => void` |  | For a live terminal: called with the size when it is ready, before `output`, and whenever it changes. Tell the program, or its lines break at the wrong places. Not with `fixedSize`: then nobody has to be told. |
| `fixedSize` | `{ … }`, see below |  | For a live terminal that has the size of somebody else, such as a session that a colleague shares. Its letters get smaller until the lines fit, as in a recording. Left out, it has as many columns and rows as there is room for. |
| `readOnly` | boolean | `false` | For a live terminal: people can read, scroll and copy, and never type. |
| `busy` | boolean | `false` | For a live terminal: the connection is on its way. Nobody can type until it is there. |
| `error` | text |  | For a live terminal: why there is no connection, or no more. What was written stays, and nobody can type. |
| `onRetry` | `() => void` |  | For a live terminal: called when a person wants to connect again. |
| `recording` | `string \| { readonly columns: number; readonly rows: number; readonly events: readonly (readonly [seconds: number, data: string \| { readonly columns: number; readonly rows: number }])[] }` |  | What was written to a terminal before, to be replayed: the text of an asciicast file, version 2 or 3, or the same as data. The data are its size, and with the seconds since the start each piece of output and each size that it had later. |
| `position` | number |  | For a recording: where one is in it, in seconds since its start, when the project keeps it. Another one leads there, whether it is being played or not. |
| `defaultPosition` | number |  | For a recording: where it begins, such as at the command that an address names, when the component keeps it. Left out, at the start. |
| `onPositionChange` | `(value: number) => void` |  | For a recording: called with where one is, in seconds since its start: when a person goes elsewhere, and a few times in a second while it is played. |
| `moments` | list of entries, see below |  | For a recording: the places worth going to, in their order, such as the commands that were given. The one that is being played is marked. Picking one plays from there. Left out, the marks that an asciicast file has, with their time where they have no words. |
| `idleLimit` | number |  | For a recording: the longest time in seconds that nothing happens while it is played, such as `2`. What took longer is played faster, and the times that people read stay the real ones. Left out, what the file says, and otherwise all of it. |

`fixedSize` is made of:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `columns` | number | **required** | How many letters are in a line. |
| `rows` | number | **required** | How many lines are on the screen. |

Each entry of `moments`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Unique in the list. |
| `position` | number | **required** | Where it is in the recording, in seconds since its start. |
| `label` | text | **required** | What a person looks for: the command as it was given. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

`output` is called once for each terminal, whatever a later render gives. To connect it to something else, give the terminal another `key`. When a connection is made anew to the same thing, go on writing with the same `write`: what is there stays.

`onResize` is called once before `output`, when there is no connection yet. Send `size()` when the connection opens, and later sizes from `onResize`.

`position` and `onPositionChange` are for a project that shows where one is somewhere else as well, such as in a list of the commands or in the address. Without that, `defaultPosition` is enough. Every position counts the seconds of the recording, whatever `idleLimit` makes of them while it is played.

What a person can choose, in `terminal` of `LiveryProvider`:

| Setting | Values | Left out |
| --- | --- | --- |
| `textSize` | 10 to 24, in pixels | The size of `text.code` |
| `font` | `system`: that of the computer. `legible`: one whose letters cannot be taken for each other. `narrow`: one with more letters in a line | The font of the style |
| `palette` | `dark`, `light`, `soft-dark`, `soft-light`, `contrast`. They stay as they are when the page gets light or dark | The colours of the style |
| `copyOnSelect` | `true`: what is selected is copied at once, and the right button pastes | `false` |

The words say what a person gets and not how it looks: every style has its own font and its own colours for each of them. A project keeps the settings where it keeps the density, and offers them on the page about the person's account. No terminal takes them as a prop.

## Content

- `label` says what the terminal is connected to, not that it is a terminal: “Shell on web-01”.
- `error` says what happened, and when: “The machine closed the connection at 02:14.”
- The `label` of a moment is the command as it was given, without the prompt.
- Programs end a line with `\r\n`. Text from elsewhere that ends its lines with `\n` alone has to be changed first, or each line starts where the last one ended.

## States

| State | What people see |
| --- | --- |
| Starting | An empty screen. The code of the terminal is loaded when the first one is shown. |
| `busy` | “Connecting” above the screen. Nobody can type yet. |
| `error` | What is wrong above the screen, and with `onRetry` a button to connect again. What was written stays and can be copied. Nobody can type. |
| `readOnly` | No hint about leaving, because the tab key does it. |
| `fixedSize` | The columns and rows of somebody else. The letters get smaller until the lines fit, down to 10 pixels, and then the lines can be moved sideways. A recording is shown in the same way. |
| Too narrow | The lines of a terminal without `fixedSize` are broken by the program, which is told the new size. |
| Finding | The line under the screen has a field, how often the words were found and which one is marked. It begins with the newest, and Enter goes further back. What is written meanwhile is searched as well. The screen keeps its size. |
| A recording that cannot be read | Why, above the screen. |

The last 5000 lines that have left the screen are kept, and are searched.

A live terminal and a recording open links, those that a program has marked and every address in plain text that begins with `http://` or `https://`. Nothing has to be set for it.

## Keyboard

In a live terminal the program gets every key but these.

| Key | What it does |
| --- | --- |
| Escape, then Tab | Leaves the terminal. The program gets the Escape, and not the Tab. |
| Ctrl Shift C | Copies what is selected. On a Mac, Command C. |
| Ctrl Shift V | Pastes. On a Mac, Command V. |
| Shift Page Up, Shift Page Down | Moves through the lines that have left the screen. |
| Ctrl Shift F | Finds words. On a Mac, Command F. |

When nobody can type, the keys move through the lines.

| Key | What it does |
| --- | --- |
| Tab | Leaves the terminal. |
| Up, Down, Page Up, Page Down, Home, End | Moves through the lines. |
| Ctrl A, Ctrl C | Selects everything, copies what is selected. |
| Ctrl F | Finds words. |
| Space | Plays a recording and stops it. |
| Left, Right | Goes five seconds back or on in a recording. |
| Shift Left, Shift Right | Moves sideways along lines that are too long. |

While one finds something:

| Key | What it does |
| --- | --- |
| Enter, Shift Enter | Goes to the place before, which is older, and to the next. |
| Escape | Ends it, and gives the focus back to the terminal. |

On the bar of a recording:

| Key | What it does |
| --- | --- |
| Left, Right | Goes five seconds back or on. |
| Page Up, Page Down | Goes to the moment before and to the next. |
| Home, End | Goes to the start and to the end. |

## Accessibility

- The terminal is a text field with the name in `label`. Its description says how to leave it.
- The lines are in the page a second time, as a list with one entry for each line on the screen. Screen readers can go through it. New lines are read out when nothing else is being said.
- A recording is not read out while it plays. Its lines can be read at any place.
- When a program chooses a colour that cannot be read on the ground, a lighter one is used: at least 4.5:1.
- A link opens in a new window. Its address is shown under the pointer, because the text can say something else. The keyboard does not reach links. Where people need them, show them outside the terminal as well.
- How often the words were found is read out. The marks are only for the eye.
- The marks of the moments on the bar are only for the eye as well. The list beside it has all of them, with their times.
- Offer `palette="contrast"` and `textSize` to every person who works in terminals. The mode of the page does not change what a terminal looks like.

## Do and do not

- Do say with `busy` and `error` how the connection is. An empty black field says nothing.
- Do wait for the promise of `write` when a program writes a lot. Otherwise the page falls behind.
- Do not write what people typed: the program does that, and hides passwords.
- Do give the text of an asciicast file as it is. It has the sizes, the marks and the limit for idle time in it.
- Do not give every key of a recording as a moment. The commands are what people look for.
- Do not show several terminals that nobody looks at. Each takes a place on the graphics card, and a browser has about sixteen. The rest are drawn more slowly.

A line about the connection in the terminal looks like something that the machine wrote, and stays there:

```tsx wrong
<Terminal
  label="Terminal"
  output={(write) => {
    write("Connecting...");
  }}
  onInput={() => {}}
/>
```

```tsx
<Terminal
  label="Shell on web-01"
  output={(write) => {
    write("web-01 $ ");
  }}
  onInput={() => {}}
  busy
/>
```

## For styles

<!-- generated: for-styles Terminal -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="terminal"]` |  | always | The terminal with what belongs to it. |
| `problem` | `[data-livery="terminal.problem"]` | `root` | `error` | Holds the `Callout` that says why there is no connection, or that a recording cannot be read. |
| `notice` | `[data-livery="terminal.notice"]` | `root` | `busy` | Says that the connection is on its way. |
| `screen` | `[data-livery="terminal.screen"]` | `root` | always | The ground that the terminal is drawn on. Its font is the one of the terminal. It shows the focus of what is typed. Acts by keyboard and pointer. |
| `input` | `[data-livery="terminal.input"]` | `screen` | always, once the terminal has started | Takes what is typed. Nobody sees it. |
| `slider` | `[data-livery="terminal.slider"]` | `screen` | always, once the terminal has started | Shows where one is in the lines that have scrolled out, and moves there. Not seen when nothing has scrolled out, or the pointer is elsewhere. |
| `match` | `[data-livery="terminal.match"]` | `screen` | a person finds something, one for each entry | Lies over words that a person is looking for. The letters are drawn under it, so they have to be read through it. |
| `tools` | `[data-livery="terminal.tools"]` | `root` | it is a live terminal, or a person is finding something | The line under the screen. In a live terminal it is always there and always as high, because its height is taken from the screen. |
| `hint` | `[data-livery="terminal.hint"]` | `tools` | no `readOnly` and no `recording` | Says how to get out of the terminal with the keyboard. Not seen when a person is finding something, in the same place. |
| `find` | `[data-livery="terminal.find"]` | `tools` | a person has asked for it | Holds the `SearchInput` for the words that a person looks for. |
| `found` | `[data-livery="terminal.found"]` | `tools` | a person is looking for some words | Says how often the words were found, and which of the places is marked. The buttons to the one before and to the next stand beside it. |
| `player` | `[data-livery="terminal.player"]` | `root` | `recording` | The controls of a recording. |
| `bar` | `[data-livery="terminal.bar"]` | `player` | `recording` | The length of the recording, with its moments on it. |
| `seek` | `[data-livery="terminal.seek"]` | `bar` | `recording` | Goes to another place in the recording. Acts by keyboard and pointer. |
| `moment` | `[data-livery="terminal.moment"]` | `bar` | the recording has `moments`, or marks in its file, one for each entry | Marks the place of one of the `moments`. Some that stand too close are left out. |
| `time` | `[data-livery="terminal.time"]` | `player` | `recording` | Says where one is in the recording, and how long it is. |
| `moments` | `[data-livery="terminal.moments"]` | `player` | the recording has `moments`, or marks in its file | Holds the `Combobox` that says which of the `moments` is being played, and leads to another. |

| Drawn by the base | What it is |
| --- | --- |
| `[data-livery="terminal.match"][data-highlighted]::after` | The ring around the place where one is. It comes from the one where one was before. |
| `[data-livery="terminal.match"][data-selecting]::after` | The same ring, on its way from the place before. |
| `[data-livery="terminal.tools"]::before` | Keeps the buttons at the end when nothing is said at the start. |
| `[data-livery="terminal.moment"][data-current]::after` | The mark of the moment that is being played. It comes from the one before. |
| `[data-livery="terminal.moment"][data-selecting]::after` | The same mark, on its way from the moment before. |

| On | Choice |
| --- | --- |
| `root` | `[data-palette="dark"]` `[data-palette="light"]` `[data-palette="soft-dark"]` `[data-palette="soft-light"]` `[data-palette="contrast"]` |
| `root` | `[data-font="system"]` `[data-font="legible"]` `[data-font="narrow"]` |
| `screen` | `[data-fit="lines"]` `[data-fit="letters"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-busy]` | `busy` | The connection is on its way. | by `notice` |
| `root` | `[data-readonly]` | `readOnly` | Nobody can type. | by `hint` |
| `match` | `[data-highlighted]` | a person finds something | It is the one that was found last. | clear |
| `moment` | `[data-current]` | the recording is at that moment or after it, and before the next | It is being played. | clear |

| On | Value | What it says |
| --- | --- | --- |
| `root` | `--livery-text-size` | How large a person wants the letters of terminals, from 10 to 24 pixels, as `rem`. Not there when it is left to the style. |
| `moment` | `--livery-share` | How much of the recording is before the moment, from 0 to 1. |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `problem`, `notice`, `hint`, `find`, `found` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `problem`, `notice`, `hint`, `find`, `found` | `data-ending-style` |
| [select](../spec/motion.md#moments) | `match`, `moment` | `data-selecting`, with the place and the size of the other one as for `resize` |
| [load](../spec/motion.md#moments) | `root` | `data-busy`, or the part that says so |

Movement: What a program writes is drawn by the terminal, and nothing is added to it. Words that are found are marked at once. Only the mark of the one that a person is at goes from one to the next.

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Terminal.connecting` | Connecting | 正在连接 | The connection is on its way. |
| `Terminal.leave` | Press Escape, then Tab to leave the terminal. | 按 Escape 再按 Tab 离开终端。 | How to leave with the keyboard, because the program gets the tab key. |
| `Terminal.tooMuch` | Too much output to read out. The lines of the terminal can be read one by one. | 输出过多，无法朗读。可以逐行阅读终端内容。 | Said when more is written than can be read out. |
| `Terminal.notLoaded` | The terminal could not be loaded. Reload the page. | 终端加载失败，请刷新页面。 | Shown when the code of the terminal could not be loaded. |
| `Terminal.unreadable` | This recording cannot be read. It is not an asciicast file of version 2 or 3. | 无法读取这段录制：它不是第 2 版或第 3 版的 asciicast 文件。 | Shown when the text of a recording is not an asciicast file. |
| `Terminal.find` | Find in the terminal | 在终端中查找 | The button that begins to find something, and the name of its field. |
| `Terminal.endFind` | Stop finding | 结束查找 | The button that ends finding. |
| `Terminal.found` | {current} of {count} | 第 {current} 处，共 {count} 处 | Which of the places that were found is marked. |
| `Terminal.noMatch` | Nothing found | 未找到 | The words are not there. |
| `Terminal.previous` | Previous match | 上一个匹配 | The button to the place found before. |
| `Terminal.next` | Next match | 下一个匹配 | The button to the place found next. |
| `Terminal.play` | Play | 播放 | The button that starts a recording. |
| `Terminal.pause` | Pause | 暂停 | The button that stops a recording. |
| `Terminal.position` | Position | 位置 | Name of the control that goes to another place. |
| `Terminal.time` | {at} of {length} | {at}，共 {length} | Where one is in the recording. |
| `Terminal.speed` | Speed | 速度 | Name of the control that says how fast a recording is played. |
| `Terminal.times` | {speed}× | {speed}× | One of the speeds: how many times as fast as it was. |
| `Terminal.goTo` | Go to… | 跳转到… | Name of the control that leads to one of the moments. It stands there before the first of them. |

<!-- /generated -->

- The letters are drawn on a canvas, or with elements where the browser has no WebGL. Both take their colours from `color.terminal`, and their font from the part `screen`: its family, size, weight and line height. Set these there, and the columns are counted again.
- What a person has chosen stands on `root`, as `data-palette`, `data-font` and `--livery-text-size`. The values come from the tokens: [the style package](../spec/style-package.md#what-a-person-chooses-for-terminals) says how. A rule for `screen` that names a family or a size of its own takes the choice away.
- `match` lies over letters that are drawn already, so they are seen through it. Keep it translucent enough for 4.5:1, and tell `[data-highlighted]` with a line. `::after` has the ring of it in the base, and `::after` of the current `moment` its mark: both go to the next one with `data-selecting`.
- `tools` keeps one height, whatever is in it. It is taken from the screen, and a program is told of every change.
- The room for the letters is the part `screen` without its padding. Give it a height. With `[data-fit="lines"]` it cannot be as high as its lines, because the number of lines follows from the height. With `[data-fit="letters"]` the number is given, and it is as high as they are.
- `input` lies outside the screen and takes no style. Show the focus on `screen`, with `:has(:focus-visible)`.
- `slider` is placed and sized by the terminal. Its colour and its corners are free.
- Everything works under the policy `style-src 'self'`.
