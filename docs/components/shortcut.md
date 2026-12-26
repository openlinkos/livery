# Shortcut

Shows the keys that do something, as they are called on this computer.

## When to use

- Beside the action or the field that the keys lead to: “Search”, then the keys.
- In a list or a sentence that explains the keys of a page.

## When not to use

| Instead of a shortcut for | Use |
| --- | --- |
| Something to type into a terminal or a file | `Code` |
| The keys of an entry in a menu or in the command palette | The field `keys` of the entry |
| Making the keys do something | A listener of the project. This component only shows them |

## Examples

```tsx
<Shortcut keys="mod+k" />
```

On a Mac this is ⌘ K, elsewhere Ctrl K. The project does not ask which computer it is.

Keys that are pressed one after the other:

```tsx
<Shortcut keys="g m" />
```

## Props

<!-- generated: props Shortcut -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `keys` | string | **required** | The keys, joined by `+` when pressed together: `mod+k`. A space between those pressed one after the other: `g m`. `mod` is the command key on a Mac and Ctrl elsewhere. Others by name: `ctrl` `alt` `shift` `enter` `escape` `tab` `space` `backspace` `delete` `up` `down` `left` `right` `home` `end` `page-up` `page-down` `plus`, `f1` to `f12`. Every other key is the character on it. |

`ref` gives the root, an `HTMLElement`.

<!-- /generated -->

## Content

- Write the keys in small letters and in any order. The component writes them the way it is usual on the computer.
- `mod` for everything that is the command key on a Mac and Ctrl elsewhere, which is nearly always. `ctrl` only when it is Ctrl on a Mac too.
- At most three keys together, and at most two steps. Nobody remembers more.

## States

It has none. On a phone nobody presses keys: leave it out where the project knows that there is no keyboard.

## Keyboard

It does not take the focus, and it does not listen.

## Accessibility

- It is read in words: “Command K”, not “place of interest sign K”.
- A key that is a single letter must not act while a person types, and people have to be able to switch it off. That is up to the listener.

## Do and do not

- Do show it where the action is, so that people learn it while they use the pointer.
- Do not write keys as text, not in a tip either: “Ctrl+K” is wrong on a Mac.
- Do not show keys that do nothing on the page where they are shown.

```tsx wrong
<Shortcut keys="⌘ + K" />
```

```tsx
<Shortcut keys="mod+k" />
```

## For styles

<!-- generated: for-styles Shortcut -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="shortcut"]` |  | always | All the keys. |
| `key` | `[data-livery="shortcut.key"]` | `root` | always, one for each entry | One key. |
| `between` | `[data-livery="shortcut.between"]` | `root` | `keys` has a space in it, one for each entry | Stands between keys that are pressed one after the other. |

Movement: Only words.

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Shortcut.between` | then | 然后 | Between keys pressed one after the other. |
| `Shortcut.command` | Command | Command | The command key. Spoken. |
| `Shortcut.control` | Control | Control | The control key of a Mac. Spoken. |
| `Shortcut.option` | Option | Option | The option key of a Mac. Spoken. |
| `Shortcut.ctrl` | Ctrl | Ctrl | The control key elsewhere. |
| `Shortcut.alt` | Alt | Alt | The alt key. |
| `Shortcut.shift` | Shift | Shift | The shift key. |
| `Shortcut.enter` | Enter | Enter | The enter key. |
| `Shortcut.escape` | Esc | Esc | The escape key. |
| `Shortcut.tab` | Tab | Tab | The tab key. |
| `Shortcut.space` | Space | 空格 | The space bar. |
| `Shortcut.backspace` | Backspace | 退格 | The backspace key. |
| `Shortcut.delete` | Delete | Delete | The delete key. |
| `Shortcut.up` | Up arrow | 上箭头 | An arrow key. Spoken. |
| `Shortcut.down` | Down arrow | 下箭头 | An arrow key. Spoken. |
| `Shortcut.left` | Left arrow | 左箭头 | An arrow key. Spoken. |
| `Shortcut.right` | Right arrow | 右箭头 | An arrow key. Spoken. |
| `Shortcut.home` | Home | Home | The home key. |
| `Shortcut.end` | End | End | The end key. |
| `Shortcut.pageUp` | Page Up | Page Up | The page up key. |
| `Shortcut.pageDown` | Page Down | Page Down | The page down key. |
| `Shortcut.plus` | Plus | 加号 | The plus key. Spoken. |

<!-- /generated -->

- Keys that are pressed together stand beside each other without a sign between them. A style that wants one draws it between two parts `key`.
- It stands in fields, in menus and in sentences. Keep it lower than the line.
