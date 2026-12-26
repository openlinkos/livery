# IconButton

A button that shows only an icon and is named by its label.

## When to use

- Toolbars, rows of a table and heads of panels, for actions that people know by their icon: search, copy, close, refresh, more.
- Something that is turned on and off in a toolbar, with `toggle`: follow a log, pin a panel.

## When not to use

| Instead of an icon button for | Use |
| --- | --- |
| The main action of a page or dialog | `Button` |
| An action whose icon has to be explained | `Button` |
| Copying a text | `CopyButton`, which says that it did |
| A setting that is kept | `Switch` |

## Examples

In a row, the label names the row's object. Otherwise a screen reader reads “Edit, Edit, Edit”.

```tsx
<IconButton icon="edit" label="Edit api-gateway" href="/machines/api-gateway/edit" />
```

Turned on and off. The label stays the same, and `toggle` says which it is.

```tsx
function Follow() {
  const [following, setFollowing] = useState(true);
  return (
    <IconButton
      icon="down"
      label="Follow the end of the log"
      toggle={following ? "on" : "off"}
      onPress={() => setFollowing(!following)}
    />
  );
}
```

In the bar of the product, with how many wait behind it.

```tsx
<IconButton icon="notification" label="Notifications" count={3} />
```

## Props

<!-- generated: props IconButton -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `icon` | [icon name](../spec/conventions.md#icons) | **required** | What it does, as an icon that people know without reading. |
| `label` | text | **required** | What it does, in words, with its object: “Delete api-gateway”. It is spoken, and shown when a person points at the button or focuses it. |
| `intent` | `"neutral"` \| `"primary"` \| `"danger"` | `"neutral"` | What pressing it means.<br>`neutral`: An ordinary action.<br>`primary`: The main action of the page or dialog. At most one is in view.<br>`danger`: It deletes, stops or revokes something, and that cannot simply be undone. |
| `emphasis` | `"normal"` \| `"quiet"` | `"quiet"` | How much it may call for attention.<br>`normal`: It is one of a few things on the page that a person looks for.<br>`quiet`: It is repeated, or stands beside something more important. |
| `toggle` | `"on"` \| `"off"` |  | For a button that turns something on and off. Leave it out for any other. The label stays the same in both.<br>`on`: It turns something on and off, and it is on.<br>`off`: It turns something on and off, and it is off. |
| `count` | number |  | How many wait behind it for a person: unread notifications, set filters. Left out or 0, there is nothing to see. |
| `disabled` | boolean | `false` | The action is not available, and the button cannot be focused. |
| `busy` | boolean | `false` | The action is under way. The button keeps the focus and ignores presses. |
| `href` | string |  | The address it leads to. It is then a link that looks like a button. |
| `onPress` | `() => void` |  | Called when it is pressed by pointer, keyboard or assistive technology. |

`ref` gives the root, an `HTMLElement`.

<!-- /generated -->

## Content

- `label` is what a `Button` would say: a verb with its object. It is the accessible name, and it is shown when the button is pointed at or focused.
- `count` is for what a person has not seen or dealt with, not for how many there are of something.
- Take the icon by its meaning from [the list](../spec/conventions.md#icons). If none fits, the action needs a `Button` with words.

## States

| State | What the project does |
| --- | --- |
| `disabled` | As for `Button`. In a row, leave the button out if it never applies to this object. |
| `busy` | As for `Button`. The indicator takes the place of the icon. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the button. A disabled one is skipped, a busy one is not. |
| Enter, Space | Press it. With `href` it is a link, which Space does not press. |

## Accessibility

- With `toggle` it is announced as a toggle button, pressed or not. Do not change the label as well: “Unfollow, pressed” says two things.
- It is at least 24 by 24 pixels in every style and density.

## Do and do not

- Do keep `emphasis="quiet"`, the default, in toolbars and rows. `normal` is for one that stands alone.
- Do not use two icons for one action in a product, or one icon for two actions.
- Do not use `intent="primary"` where a `Button` has room.

```tsx wrong
<IconButton icon="delete" label="Icon" intent="danger" />
```

```tsx
<IconButton icon="delete" label="Delete api-gateway" intent="danger" onPress={openDeleteDialog} />
```

## For styles

<!-- generated: for-styles IconButton -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="icon-button"]` |  | always | The button itself. Acts by keyboard and pointer. |
| `icon` | `[data-livery="icon-button.icon"]` | `root` | no `busy` | Holds the icon. Gone while the indicator is there. |
| `indicator` | `[data-livery="icon-button.indicator"]` | `root` | `busy` | Shows that the action is under way. Understood when it stands still. |
| `count` | `[data-livery="icon-button.count"]` | `root` | `count` is more than 0 | How many wait behind it. From 100 on it says “99+”, and the name has the number. |

| On | Choice |
| --- | --- |
| `root` | `[data-intent="neutral"]` `[data-intent="primary"]` `[data-intent="danger"]` |
| `root` | `[data-emphasis="normal"]` `[data-emphasis="quiet"]` |
| `root` | `[data-toggle="on"]` `[data-toggle="off"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-disabled]` | `disabled` | The action is not available. | visible |
| `root` | `[data-busy]` | `busy` | The action is under way. | visible |
| `root` | `[data-open]` | it is the `trigger` of something that is open | What it opens is there: a menu, a popover. | free |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `icon`, `indicator`, `count` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `icon`, `indicator`, `count` | `data-ending-style` |
| [count](../spec/motion.md#moments) | `count` | `data-rolling`, `data-digit` and `data-face` in the part |
| [hover](../spec/motion.md#moments) | `root` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `root` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `root` | `:focus-visible` |
| [load](../spec/motion.md#moments) | `indicator` | `data-busy`, or the part that says so |
| [success](../spec/motion.md#moments) | `root` | `data-outcome="success"` |
| [failure](../spec/motion.md#moments) | `root` | `data-outcome="failure"` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `IconButton.counted` | {label}: {count} | {label}：{count} | The name of the button when something waits behind it. |

<!-- /generated -->

- `count` lies over a corner of the icon. It has to stay inside the button.
- It is as high as a `Button` and square, so that both can stand in one row.
