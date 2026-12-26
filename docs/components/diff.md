# Diff

Shows what changed between two texts.

## When to use

- Before something is applied: a new configuration beside the one that runs.
- After it: what a person or a program changed.
- People read it line by line. Both texts are there in full, or a program has worked out the change already and gives it as a patch.

## When not to use

| Instead of a diff for | Use |
| --- | --- |
| A few facts that changed, each with a name | `FactList` or `Table` with the old and the new value |
| When a thing was changed and by whom | `Timeline`, with a diff in its entries |
| One text | `CodeBlock` |

## Examples

A change that is about to be applied.

```tsx
import { Button, Diff } from "@openlinkos/livery";

interface ReviewProps {
  running: string;
  proposed: string;
  apply: () => void;
}

export function Review({ running, proposed, apply }: ReviewProps) {
  return (
    <>
      <Diff title="compose.yml" before={running} after={proposed} />
      <Button intent="primary" onPress={apply}>
        Apply the change
      </Button>
    </>
  );
}
```

A new file has nothing before it.

```tsx
<Diff title="agent.toml" before="" after={"region = fra1\nretention = 30\n"} />
```

A program that changes files, or a server that keeps versions, often gives only what changed, as a unified diff. It takes the place of the two texts.

```tsx
import { Diff, Stack } from "@openlinkos/livery";

interface ChangesProps {
  files: readonly { path: string; patch: string }[];
}

export function Changes({ files }: ChangesProps) {
  return (
    <Stack>
      {files.map(({ path, patch }) => (
        <Diff key={path} title={path} patch={patch} />
      ))}
    </Stack>
  );
}
```

A patch from Git can hold several files. Cut it at the lines that begin with `diff --git`, and give each file a diff with its name.

## Props

<!-- generated: props Diff -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `before` | string |  | The text as it was. Together with `after`, unless there is a `patch`. |
| `after` | string |  | The text as it is, or as it will be. |
| `patch` | string |  | The change of one file as a unified diff, as `git diff` and `diff -u` write it, where the two texts are not at hand. In place of `before` and `after`. |
| `title` | text |  | What the text is: the name of the file or of the setting. It is the name too. |

`ref` gives the root, an `HTMLElement`.

<!-- /generated -->

## Content

- The title is the name of the file or of the setting. Say near the diff what the two sides are: what runs now and what will run, or two versions.
- Take secrets out of both texts before, in the same way, so that a changed secret shows as a change and not as its value.
- Give the two texts where you have them. A patch leaves out what is far from a change, and nobody can open what is not in it.
- Give a patch as it came. A line that is cut off, a head that is taken away or a shorter copy makes it a patch that cannot be read.
- Bring data into one form before, with the same order of keys and the same indent. Otherwise the diff shows how it was written and not what it says.

## States

- Unchanged lines more than three lines away from a change are left out behind a button. It says how many there are, and shows them in their place.
- In a line that was changed, the words that differ are marked. When two lines have little in common, nothing is marked.
- When nothing differs, only “No difference” is there.
- How lines end, and whether there is a line break at the very end, is no difference between two texts. A patch shows what it says: “No line break at the end” stands under the line that has none.
- With more than 3000 changed lines the texts are not compared further: what lies between the first and the last change is shown as removed and added.

With a `patch` there is more to say:

| The patch | What is shown |
| --- | --- |
| Leaves out lines between two places | A line that says how many, and what the next lines belong to when the patch names it. It has no button, because the lines are not there. What comes after the last place is not known, and nothing is said about it. |
| Brings a new file, or takes one away | “New file” or “Removed file” in the summary, also when nothing is in it. |
| Is of a picture or another file without lines | That there are no lines to compare. |
| Is empty, or only gives the file another name | “No difference”. |
| Cannot be read: it is cut off, has lines that no patch has, or holds more than one file | A warning, and under it every line as it came. Nothing is left out in silence, because somebody may be about to agree to it. The console says which line is the first that is wrong. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Goes to the lines when they scroll, then from button to button. |
| Enter, Space on a button | Shows or hides unchanged lines. |
| Arrow keys, Page Up, Page Down in the lines | Scroll. |

## Accessibility

- The diff is a figure with the title as its name.
- “Added” and “Removed” are said before each line, and a plus or a minus stands there for everyone. The colour repeats it.
- Numbers and signs are not read, and not in a selection.
- Lines wrap. Nobody has to scroll sideways to see a change.

## Do and do not

- Do show the diff before a change that cannot be undone, and not only after it.
- Do give the older text as `before`, always.
- Do not build two texts from a patch. Give it as `patch`.
- Do not cut the texts to what changed. The component leaves out what is the same, and the numbers of the lines would be wrong.
- Do not show a diff of thousands of changed lines. Nobody reads it. Say what changed, and offer the file.

Two states as text, when two or three facts would do:

```tsx wrong
<Diff title="Machine" before={"cpu: 2\nmemory: 4 GB"} after={"cpu: 4\nmemory: 4 GB"} />
```

```tsx
<Table
  label="What will change"
  rows={[{ id: "cpu", fact: "CPU", now: "2", then: "4" }]}
  columns={[
    { id: "fact", label: "Fact", cell: ({ fact }) => fact },
    { id: "now", label: "Now", cell: ({ now }) => now },
    { id: "then", label: "After the change", cell: ({ then }) => then },
  ]}
/>
```

## For styles

<!-- generated: for-styles Diff -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="diff"]` |  | always | The two texts as one. |
| `title` | `[data-livery="diff.title"]` | `root` | `title` | What the text is. |
| `summary` | `[data-livery="diff.summary"]` | `root` | the change could be read | Says how many lines were added and removed, or that none were. |
| `file` | `[data-livery="diff.file"]` | `summary` | a `patch` says that the whole file came or went | Says that the file is new, or that it was removed. |
| `added` | `[data-livery="diff.added"]` | `summary` | a line was added | How many lines were added. |
| `removed` | `[data-livery="diff.removed"]` | `summary` | a line was removed | How many lines were removed. |
| `problem` | `[data-livery="diff.problem"]` | `root` | the `patch` is no unified diff of one file | Holds the `Callout` that says that the `patch` could not be read. |
| `scroll` | `[data-livery="diff.scroll"]` | `root` | the texts differ | The ground of the lines. It takes the focus when they are too long for it. Acts by keyboard and pointer. |
| `line` | `[data-livery="diff.line"]` | `scroll` | there are unchanged lines near a change, one for each entry | A line that is the same in both, or one of a `patch` that could not be read. |
| `insertion` | `[data-livery="diff.insertion"]` | `scroll` | a line was added, one for each entry | A line that was added. |
| `deletion` | `[data-livery="diff.deletion"]` | `scroll` | a line was removed, one for each entry | A line that was removed. |
| `number` | `[data-livery="diff.number"]` | `scroll` | the texts differ, one for each entry | The place of the line in one text. Each line has two, and one can be empty. |
| `sign` | `[data-livery="diff.sign"]` | `scroll` | the texts differ, one for each entry | Plus or minus, so that nobody has to go by the colour. |
| `text` | `[data-livery="diff.text"]` | `scroll` | the texts differ, one for each entry | The text of the line. |
| `change` | `[data-livery="diff.change"]` | `text` | a line is much like the one it took the place of, one for each entry | The words that differ, where a line was changed and not replaced. |
| `fold` | `[data-livery="diff.fold"]` | `scroll` | there are more than a few unchanged lines in one place, one for each entry | Holds the button that shows unchanged lines far from any change. |
| `gap` | `[data-livery="diff.gap"]` | `scroll` | a `patch` leaves lines out before a change, one for each entry | Says how many lines the `patch` leaves out in this place. |
| `section` | `[data-livery="diff.section"]` | `gap` | the `patch` names it, one for each entry | What the lines after the gap belong to, such as a function. |
| `ending` | `[data-livery="diff.ending"]` | `scroll` | a `patch` says so, one for each entry | Says that the text ends with the line above, without a line break. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `fold` | `[data-open]` | a person presses the button | Its lines are shown. | free |
| `scroll` | `[data-overflowing]` | the lines do not fit | There are more lines than fit, and it can have the focus to scroll them. | free |

| On | Value | What it says |
| --- | --- | --- |
| `scroll` | `--livery-digits` | How many digits the highest number of a line has. |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `scroll`, `problem` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `scroll`, `problem` | `data-ending-style` |

Movement: Lines stand still, so that they can be compared.

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Diff.label` | Changes | 变更 | Name without a title. |
| `Diff.added` | {count} added | 新增 {count} 行 | How many lines were added. |
| `Diff.removed` | {count} removed | 删除 {count} 行 | How many lines were removed. |
| `Diff.same` | No difference | 没有差异 | The texts are the same. |
| `Diff.lineAdded` | Added: | 新增： | Said before a line that was added. |
| `Diff.lineRemoved` | Removed: | 删除： | Said before a line that was removed. |
| `Diff.unchanged` | Unchanged lines: {count} | 未变更的行：{count} | The button that shows and hides lines that are the same. |
| `Diff.created` | New file | 新文件 | The whole file is new. |
| `Diff.deleted` | Removed file | 已删除的文件 | The whole file was removed. |
| `Diff.binary` | Not a text, so there are no lines to compare | 不是文本文件，没有可比较的行 | The file is a picture, an archive or another file without lines. |
| `Diff.skipped` | Lines left out: {count} | 省略的行：{count} | Stands where a patch leaves lines out. |
| `Diff.ending` | No line break at the end | 末尾没有换行符 | Stands under a last line without a line break. |
| `Diff.unreadable` | This change could not be read. It stands here as it came. | 无法解析此变更，以下为原始内容。 | Stands above a patch that could not be read. |

<!-- /generated -->

- `line`, `insertion` and `deletion` are the three kinds of lines. All have the same content: two numbers, a sign and the text.
- `change` stands on the ground of its line. Keep the text at 4.5:1 on both together.
- An unchanged stretch that is `open` keeps its button, and the lines come after it.
- `fold` can be opened and `gap` cannot. Let them look related, and only the first one like something to press.
- Every hundred lines stand in a box without a name, which the browser leaves out while it is far away. What a part draws outside of itself is cut off at its edge.
