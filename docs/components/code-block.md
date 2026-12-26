# CodeBlock

Shows a command or a file to read and copy.

## When to use

- A person is to run a command or to put a text into a file: installing an agent, a configuration, an answer of an API.
- The text is short enough to be read. A file of some hundred lines is fine, it scrolls within the block.

## When not to use

| Instead of a code block for | Use |
| --- | --- |
| A name or a value within a sentence | `Code` |
| A key that must not be seen by everyone | `SecretInput` |
| Lines that keep coming, or thousands of them | `LogViewer` |
| What changed between two versions | `Diff` |
| A shell to work in | `Terminal` |

## Examples

A command. It wraps, so nothing of it is out of sight when it is about to be run.

```tsx
<CodeBlock
  kind="command"
  title="Install the agent"
  code="curl -fsSL https://get.example.com/install.sh | sh"
/>
```

A file. The title is its name.

```tsx
<CodeBlock
  title="compose.yml"
  code={"services:\n  api:\n    image: registry.example.com/api:2.4\n"}
/>
```

## Props

<!-- generated: props CodeBlock -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `code` | string | **required** | The text, as it is to be copied. A command stands here without the sign that a shell puts before it. |
| `kind` | `"command"` \| `"file"` | `"file"` | What people do with it.<br>`command`: To be run in a shell. It wraps, and the last line break is not copied, so that pasting it does not run it.<br>`file`: To be read or put into a file. Lines have numbers and do not wrap. |
| `title` | text |  | What it is: the name of the file, or what the command is for. It is the name of the block too. |

`ref` gives the root, an `HTMLElement`.

<!-- /generated -->

## Content

- The title of a file is its name or its path. The title of a command says what it does: “Install the agent”.
- Give commands as they are to be run. For a part that people have to put in themselves, use a word in capitals: `AGENT_TOKEN`.
- One block holds what is run together. Two commands with an explanation between them are two blocks.

## States

- After copying, the button shows a tick for a moment.
- When the browser refuses to copy, a line beside the button says so. The text can still be selected.
- When a file has longer or more lines than fit, the text scrolls within the block.

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Goes to the button, then to the text when it scrolls. |
| Enter, Space on the button | Copies. |
| Arrow keys, Page Down, Page Up in the text | Scroll. |

## Accessibility

- The block is a figure with the title as its name. Without a title it is called “Code” or “Command”.
- “Copied” is announced, and the focus stays on the button.
- Numbers of lines and the sign of the shell are not read, not selected and not copied.
- Code runs from left to right in every language, and translators leave it alone.

## Do and do not

- Do leave out the sign of the shell. The block shows one that nobody copies.
- Do say before the block what will happen, above all when it destroys something.
- Do not show a picture of a terminal. Nobody can copy from it.
- Do not expect colours for syntax. Colours stand for states here.
- Do not put a secret into a command. Name the variable that has it.

The sign in the text is copied too, and the shell does not know a command `$`:

```tsx wrong
<CodeBlock kind="command" code="$ systemctl restart agent" />
```

```tsx
<CodeBlock kind="command" code="systemctl restart agent" />
```

## For styles

<!-- generated: for-styles CodeBlock -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="code-block"]` |  | always | The block. |
| `title` | `[data-livery="code-block.title"]` | `root` | `title` | What it is. |
| `copy` | `[data-livery="code-block.copy"]` | `root` | always | Holds the button that copies. |
| `scroll` | `[data-livery="code-block.scroll"]` | `root` | always | The ground of the text. Scrolls when the text does not fit, and takes the focus then. Acts by keyboard and pointer. |
| `prompt` | `[data-livery="code-block.prompt"]` | `scroll` | `kind="command"` | The sign of a shell. It is not selected and not copied. |
| `code` | `[data-livery="code-block.code"]` | `scroll` | always | The text. |
| `line` | `[data-livery="code-block.line"]` | `code` | `kind="file"`, one for each entry | One line. The style gives it its number. |

| Drawn by the base | What it is |
| --- | --- |
| `[data-livery="code-block.line"]::before` | The number of the line. It stands in the padding, or it would move the tab stops of the text. What comes after the slash is for screen readers: nothing. |

| On | Choice |
| --- | --- |
| `root` | `[data-kind="command"]` `[data-kind="file"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `scroll` | `[data-overflowing]` | the text does not fit | There is more text than fits, and it can have the focus to scroll it. | free |

| On | Value | What it says |
| --- | --- | --- |
| `code` | `--livery-digits` | How many digits the number of the last line has. |

Movement: The text stands still. Its button moves as `CopyButton`.

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `CodeBlock.command` | Command | 命令 | Name of a command without a title. |
| `CodeBlock.file` | Code | 代码 | Name of a file without a title. |
| `CodeBlock.copy` | Copy | 复制 | The button that copies. |

<!-- /generated -->

- The numbers are a counter in front of each `line`; a style can leave them out.
- Keep each `line` in the flow of the text. As a row of a table or a box of its own, empty lines get lost when people select and copy.
- The sign of the shell and the numbers need `user-select: none`.
