# SearchInput

Takes words to search for, and can be emptied.

## When to use

- Above a list or a table, to leave only what matches.
- At the top of a page or a product, to find something in all of it.

## When not to use

| Instead of a search input for | Use |
| --- | --- |
| Picking one of many options by its name | `Combobox` |
| Several filters above a table | `FilterBar`, which has a search in it |
| Going to a page or doing something by typing its name | `CommandPalette` |
| Any other text | `TextInput` |

## Examples

A list on the page is filtered at every change.

```tsx
function Machines() {
  const [words, setWords] = useState("");
  const machines = ["api-gateway", "db-primary", "db-replica"];
  return (
    <>
      <SearchInput label="Search machines" value={words} onValueChange={setWords} />
      <ul>
        {machines
          .filter((name) => name.includes(words.toLowerCase()))
          .map((name) => (
            <li key={name}>{name}</li>
          ))}
      </ul>
    </>
  );
}
```

A server is asked with `onValueCommit`: once a person stops typing for a moment, at once with Enter, and when the input is emptied.

```tsx
<SearchInput
  label="Search logs"
  placeholder="Words, or a request ID"
  onValueCommit={(words) => fetch(`/api/logs?${new URLSearchParams({ words })}`)}
/>
```

The one search of a page can have a key that leads to it from anywhere.

```tsx
<SearchInput label="Search everything" shortcut="mod+k" />
```

## Props

<!-- generated: props SearchInput -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `value` | string |  | The words, when the project keeps them. |
| `defaultValue` | string |  | The words at the start, when the input keeps them itself. |
| `onValueChange` | `(value: string) => void` |  | Called with the new words at every change, and with an empty text when it is emptied. For lists that are filtered while a person types. |
| `onValueCommit` | `(value: string) => void` |  | Called with the words when a person stops typing for a moment or presses Enter, and with an empty text when it is emptied. For asking a server. |
| `label` | text |  | What is searched: “Search machines”. It is spoken, not shown. When it is left out, only “Search” is said. |
| `placeholder` | text |  | What one can search for: “Name, address or tag”. |
| `shortcut` | string |  | The keys that lead here from anywhere on the page, written as in `Shortcut`, without a space: `/`, or `mod+k` where there is no `CommandPalette`, which has these keys. For the one search of a page. A single character needs a setting to switch it off. |
| `name` | string |  | Its name in the data of a form. |
| `disabled` | boolean | `false` | It cannot be used now, and is not sent with a form. |

`ref` gives the part `control`, an `HTMLInputElement`.

<!-- /generated -->

## Content

- `label` says what is searched: “Search machines”. It is only spoken, but every search on a page needs its own.
- `placeholder` names what can be found, not that one can search: “Name, address or tag”. The icon already says the rest.

## States

| State | What the project does |
| --- | --- |
| Empty | Shows everything. |
| Nothing found | Says so in the place of the list, repeats the words, and offers to empty the search. |
| Searching | Marks the list as `busy`. The input stays as it is, so that a person can go on typing. |
| `disabled` | Almost never. A list without entries needs no search: leave it out. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the input, then to the button that empties it. |
| Enter | Gives the words to `onValueCommit` at once, and sends the form it stands in. |
| Escape | Empties the input. When it is empty already, Escape goes on, and closes a dialog around it. |
| The `shortcut` | Leads to the input from anywhere and selects what is in it. `mod` is ⌘ on a Mac and Ctrl elsewhere. A single character does nothing while a person types in another field. |

## Accessibility

- It is a search box with the name from `label`, or from the `Field` around it.
- Enter and Escape that belong to the composing of a Chinese or Japanese word do nothing else.
- A `shortcut` of one character gets in the way of people who speak to their computer. [WCAG 2.1.4](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts) wants a setting to switch it off. Prefer one with `mod`, or offer the setting and leave the prop out for whoever used it.
- How many entries are left is said by the list, not by the input.

## Do and do not

- Do ignore capitals, accents and spaces around the words.
- Do ask a server in `onValueCommit` and not in `onValueChange`, and throw away answers that come too late.
- Do keep the words in the address of the page, so that a search can be sent to someone.
- Do not use two searches with the same `shortcut` on a page.

```tsx wrong
<TextInput label="Search" icon="search" placeholder="Search…" />
```

```tsx
<SearchInput label="Search machines" placeholder="Name, address or tag" />
```

## For styles

<!-- generated: for-styles SearchInput -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="search-input"]` |  | always | The frame. Pressing it leads to the control. Family `field`. |
| `icon` | `[data-livery="search-input.icon"]` | `root` | always | Holds the icon that says that one searches here. |
| `control` | `[data-livery="search-input.control"]` | `root` | always | Where one types. Acts by keyboard and pointer. |
| `shortcut` | `[data-livery="search-input.shortcut"]` | `root` | it has a `shortcut` and is empty | The key that leads here. |
| `clear` | `[data-livery="search-input.clear"]` | `root` | it is not empty and not disabled | Holds the button that empties it. |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-disabled]` | `disabled` | It cannot be used. | visible |
| `root` | `[data-required]` | it stands in a `Field` with `required` | It has to be filled in. | free |
| `root` | `[data-invalid]` | it stands in a `Field` with an `error` | Its value was not accepted. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `clear`, `shortcut` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `clear`, `shortcut` | `data-ending-style` |
| [hover](../spec/motion.md#moments) | `root` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [focus](../spec/motion.md#moments) | `control` | `:focus-visible` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `SearchInput.search` | Search | 搜索 | Its name when the project gives none. |
| `SearchInput.clear` | Clear | 清除 | The name of the button that empties it. |

<!-- /generated -->

- The frame is the root, of the family `field`. The focus shows on the frame.
- `search-input.shortcut` and `search-input.clear` are never there at the same time.
- The family `field` makes the buttons in the frame small enough to fit into it.
