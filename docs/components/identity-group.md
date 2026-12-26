# IdentityGroup

Several people or things in little room.

## When to use

- In a row of a table or on a card: who has access, who takes part, what it runs on.

## When not to use

| Instead of an identity group for | Use |
| --- | --- |
| One | `Identity`, which has room for the name |
| A list in which people look for a name, or do something with one of them | `Table` or a list with an `Identity` in each row |
| Only how many there are | The number, as text |
| Choosing people | `Combobox` |

## Examples

```tsx
<IdentityGroup
  label="People with access"
  items={[
    { id: "ada", label: "Ada Lin", picture: "/pictures/ada.jpg" },
    { id: "grace", label: "Grace Hopper" },
    { id: "deploy", label: "deploy-bot", kind: "agent" },
  ]}
/>
```

A list page loads the first few of many. `count` says how many there are.

```tsx
<IdentityGroup
  count={1248}
  items={[
    { id: "ada", label: "Ada Lin" },
    { id: "grace", label: "Grace Hopper" },
    { id: "ken", label: "Ken Mori" },
    { id: "mary", label: "Mary Ellis" },
  ]}
/>
```

## Props

<!-- generated: props IdentityGroup -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `items` | list of entries, see below | **required** | Who or what they are, the most important first. Up to five are shown; of more, the first four and how many are left. |
| `count` | number |  | How many there are in all, when the project has not loaded all of them. Without it, as many as there are entries. |
| `label` | text |  | What they have in common: “People with access”. Spoken before the names. Leave it out when a heading or the head of the column says it. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Its ID, unique in the list. |
| `label` | text | **required** | The name. |
| `kind` | `"person"` \| `"agent"` \| `"machine"` \| `"thing"` | `"person"` | What has this name. Decides the mark, as in `Identity`.<br>`person`: A human being. The mark is the picture, or the initials.<br>`agent`: A program that acts by itself. Its mark says so, so that nobody takes it for a person.<br>`machine`: A computer or a server.<br>`thing`: Anything else with a name: a workspace, a cluster, a monitor. `icon` says what. |
| `picture` | string |  | The address of a square picture. |
| `icon` | [icon name](../spec/conventions.md#icons) |  | For a `thing`: what kind of thing it is. |

`ref` gives the root, an `HTMLSpanElement`.

<!-- /generated -->

## Content

- Order them by what a person wants to know first: the owner, then the others by name. The same order in every row.
- `label` says what they have in common, without a colon: “People with access”.
- Load at least ten entries where there are as many. That is how many names are shown.

## States

| State | What the project does |
| --- | --- |
| Nobody | Give an empty list. It says “None” |
| More than were loaded | Give `count` |
| The data is loading | Nothing here. The table or card around it keeps the place |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the group, which is one stop, and shows the names. |
| Escape | Hides the names. |

## Accessibility

- It is read as one picture with all the names: “People with access: Ada Lin, Grace Hopper, and 30 more”.
- The names are shown when a person points at it, focuses it or presses it. At most ten, and how many more.

## Do and do not

- Do make the whole list one step away: a `Link` on the page of the object, a tab “Access”.
- Do not put it where the names matter for a decision. Write them out.
- Do not put one beside another. Two groups of marks look like one.

```tsx wrong
<IdentityGroup items={[{ id: "1", label: "AL" }, { id: "2", label: "+5" }]} />
```

```tsx
<IdentityGroup count={6} items={[{ id: "ada", label: "Ada Lin" }]} />
```

## For styles

<!-- generated: for-styles IdentityGroup -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="identity-group"]` |  | always | The marks beside each other. One stop for the keyboard, which shows the names. Acts by keyboard and pointer. |
| `entry` | `[data-livery="identity-group.entry"]` | `root` | `items`, one for each entry | Holds the mark of one of them. |
| `rest` | `[data-livery="identity-group.rest"]` | `root` | there are more than five, or `count` is more than the entries | How many are not shown: “+7”. |

| On | Choice |
| --- | --- |
| `entry` | `[data-kind="person"]` `[data-kind="agent"]` `[data-kind="machine"]` `[data-kind="thing"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-empty]` | `items` is empty | There is nobody. It says so in words. | free |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `entry`, `rest` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `entry` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `entry`, `rest` | `data-ending-style` |
| [reorder](../spec/motion.md#moments) | `entry` | `data-moving`, with `--livery-move-x` and `--livery-move-y` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `IdentityGroup.names` | {label}: {names} | {label}：{names} | What is spoken when there is a `label`. |
| `IdentityGroup.rest` | {count} more | 另外 {count} 个 | The end of the list of names, when there are too many. |
| `IdentityGroup.none` | None | 无 | Stands there when there is nobody. |

<!-- /generated -->

- In each `entry` is an `Identity` with only its mark. A style can let the marks cover each other a little. Then each needs an edge in the colour of the ground.
- The focus ring goes around the whole group.
