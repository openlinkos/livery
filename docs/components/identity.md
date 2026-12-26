# Identity

Says who or what: a person, an agent or a machine, with a mark and a second line.

## When to use

- Who did something, who owns something, who may do something.
- The name of an object with its mark: in the first column of a table, in a list, in a picker.
- That there is nobody, where there could be somebody: a missing owner.

## When not to use

| Instead of an identity for | Use |
| --- | --- |
| Several people or things in little room | `IdentityGroup` |
| A name in the middle of a sentence | `Link`, or plain text |
| The object that the page is about | `PageHeader` |
| Changing which object the page is about | `ObjectSwitcher` |
| A tag, a role, a type | `Tag` |

## Examples

A person is the usual case.

```tsx
<Identity label="Ada Lin" picture="/pictures/ada.jpg" description="ada@example.com" />
```

An agent has its own mark, and it is read as one.

```tsx
<Identity kind="agent" label="deploy-bot" />
```

A machine, with a link to its page and its address below:

```tsx
<Identity
  kind="machine"
  label="db-primary"
  description={<Code>10.0.0.4</Code>}
  href="/machines/db-primary"
/>
```

Nobody:

```tsx
<Identity kind="nobody" label="No owner" />
```

## Props

<!-- generated: props Identity -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | The name: “Ada Lin”, “db-primary”. For `nobody`, what is missing: “No owner”, “Not assigned”. |
| `kind` | `"person"` \| `"agent"` \| `"machine"` \| `"thing"` \| `"nobody"` | `"person"` | What has this name. Decides the mark.<br>`person`: A human being. The mark is the picture, or the initials.<br>`agent`: A program that acts by itself. Its mark says so, so that nobody takes it for a person.<br>`machine`: A computer or a server.<br>`thing`: Anything else with a name: a workspace, a cluster, a monitor. `icon` says what.<br>`nobody`: There is none, and there could be one. |
| `description` | content |  | The line under the name, which tells two with the same name apart: an e-mail address, a role, an address in `Code`. |
| `picture` | string |  | The address of a square picture. As long as it is not loaded, and when it cannot be, the mark is what it is without one. |
| `icon` | [icon name](../spec/conventions.md#icons) |  | For a `thing`: what kind of thing it is. The other kinds have their own mark. |
| `href` | string |  | The page of whoever or whatever it is. The name is then a link. |
| `markOnly` | boolean | `false` | Only the mark is shown, and the name is spoken. For a place without room where the name stands nearby or one press away. |

`ref` gives the root, an `HTMLSpanElement`.

<!-- /generated -->

## Content

- `label` is the name that people use, not the ID. If there is only an ID, it is the label.
- `description` is one short fact that tells two with the same name apart. Not a sentence about them.
- For `nobody`, say what is missing: “No owner”, “Not assigned”, “Nobody signed in”. Not “N/A” and not a dash.

## States

| State | What the project does |
| --- | --- |
| The data is loading | Nothing here. The table or list around it keeps the place |
| No picture, or one that cannot be loaded | Nothing. The mark shows the initials or the icon |
| Somebody who was deleted | Keep the name that is known, and say so in `description`: “Deleted on 1 March 2026” |

## Keyboard

It does not take the focus. With `href`, Tab moves to the name, which is a `Link`.

## Accessibility

- The name is read once. The initials and the picture are not read.
- Of an agent and a machine the mark is read too: “Agent, deploy-bot”. Of a `thing` it is not: when the kind matters, write it into `description`.
- With `markOnly` people who see have only the mark. Use it where the name stands nearby, or in a button whose label has the name.

## Do and do not

- Do set `kind="agent"` for everything that acts by itself, in every list. People have to see at once whether a person did it.
- Do not give an agent the picture of a human being.
- Do not use `markOnly` to save room in a table. The name is what people look for.

```tsx wrong
<Identity label="N/A" />
```

```tsx
<Identity kind="nobody" label="No owner" />
```

## For styles

<!-- generated: for-styles Identity -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="identity"]` |  | always | The mark and the two lines. |
| `mark` | `[data-livery="identity.mark"]` | `root` | always | The picture, the icon or the initials. Empty for `nobody`. |
| `picture` | `[data-livery="identity.picture"]` | `mark` | `picture` is given and has loaded | The picture. Fills the mark. |
| `words` | `[data-livery="identity.words"]` | `root` | no `markOnly` | Holds the name and the second line. |
| `label` | `[data-livery="identity.label"]` | `words` | no `markOnly` | Holds the name. |
| `description` | `[data-livery="identity.description"]` | `words` | `description` and no `markOnly` | Holds the second line. |

| On | Choice |
| --- | --- |
| `root` | `[data-kind="person"]` `[data-kind="agent"]` `[data-kind="machine"]` `[data-kind="thing"]` `[data-kind="nobody"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-collapsed]` | `markOnly` | Only the mark is shown. | free |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `picture` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Identity.agent` | Agent | 智能体 | What the mark of an agent says. |
| `Identity.machine` | Machine | 机器 | What the mark of a machine says. |

<!-- /generated -->

- The mark holds a picture, an icon, one or two letters, or nothing. It is square. A style that makes the marks of people round and the others not shows the difference at a glance.
- The mark of `nobody` has to look empty and not broken. The base gives it a dashed edge.
- With a second line, the mark stands beside both.
