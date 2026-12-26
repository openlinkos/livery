# ObjectSwitcher

Shows which workspace, machine or cluster the page is about, and changes it.

## When to use

- At the top of a sidebar or in the header, when everything on the page belongs to one workspace, cluster or machine, and a person goes from one to the other.

## When not to use

| Instead of an object switcher for | Use |
| --- | --- |
| A value in a form | `Combobox` or `Select` |
| Showing only some rows of a table | `FilterBar` |
| Finding anything in the product | `CommandPalette` |
| Parts of the page of one object | `Tabs` |
| Saying which object it is, without a change | `Identity` |

## Examples

```tsx
<ObjectSwitcher
  label="Workspace"
  defaultValue="acme"
  items={[
    { id: "acme", label: "Acme", description: "12 machines" },
    { id: "globex", label: "Globex", description: "3 machines" },
  ]}
  actions={<Button emphasis="quiet">Create a workspace</Button>}
/>
```

When the object is in the address of the page, each entry has the address of the same page for its object. The `value` comes from the address.

```tsx
<ObjectSwitcher
  label="Cluster"
  value="eu-central"
  items={[
    { id: "eu-central", label: "eu-central", icon: "cluster", href: "/eu-central/machines" },
    { id: "us-east", label: "us-east", icon: "cluster", href: "/us-east/machines" },
  ]}
/>
```

## Props

<!-- generated: props ObjectSwitcher -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | text | **required** | What is changed: “Workspace”, “Cluster”. Spoken before the name of the object. |
| `items` | list of entries, see below | **required** | All objects that this person can go to. The component finds them by what is typed. At most 100 are shown at a time. |
| `value` | string or `null` |  | The ID of the object that the page is about, or `null` for none. When it is not in the list, the ID is shown. |
| `defaultValue` | string or `null` |  | The ID of the object at first, when the component keeps it. |
| `onValueChange` | `(value: string) => void` |  | Another object was picked. Gives its ID. |
| `actions` | content |  | What else one can do about these objects, under the list: a quiet `Button` “Create workspace”, a link to all of them. A press on one closes the list. |
| `busy` | boolean | `false` | The objects are being loaded. Without them it keeps their place; with them they stay. |

Each entry of `items`:

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `id` | string | **required** | Its ID, unique in the list. |
| `label` | text | **required** | Its name. |
| `kind` | `"person"` \| `"agent"` \| `"machine"` \| `"thing"` | `"thing"` | What has this name. Decides the mark, as in `Identity`.<br>`person`: A human being. The mark is the picture, or the initials.<br>`agent`: A program that acts by itself. Its mark says so, so that nobody takes it for a person.<br>`machine`: A computer or a server.<br>`thing`: Anything else with a name: a workspace, a cluster, a monitor. `icon` says what. |
| `icon` | [icon name](../spec/conventions.md#icons) |  | For a `thing`: what kind of thing it is, such as `cluster`. Without it and without a picture, the mark has the initials. |
| `picture` | string |  | The address of a square picture, such as a logo. |
| `description` | text |  | The line under the name, in the list only, which tells two with the same name apart. It is searched too. |
| `group` | text |  | The heading that it stands under: “Production”. Entries with the same one stand together, where the first of them is. |
| `keywords` | list of strings |  | Other words that people type for it. Not shown. |
| `href` | string |  | The address of the same page for this object. The entry is then a link, and can be opened in another tab. |
| `disabled` | boolean | `false` | It cannot be gone to now. Say why in the `description`. |

`ref` gives the root, an `HTMLButtonElement`.

<!-- /generated -->

## Content

- `label` is the kind of object, one word: “Workspace”.
- `description` helps to choose: how large it is, where it is, its address.
- Order the entries by name, or by when the person was there last. Not both. With more than 100, put the ones that people need most first: the others are found by typing.
- `actions` holds one or two quiet ones: create one, see all.

## States

| State | What the project does |
| --- | --- |
| The objects are loading | `busy`, and the `value` that is known. The name comes with the list |
| Loading failed | Give the current object as the only entry, and say in a `Callout` on the page what went wrong |
| The person may not see the object of the page | Nothing here. It shows the ID, and the page says what is wrong |
| There is only one | Show it all the same if a person can create another. Otherwise an `Identity` |
| The page changes after a choice | The project shows the new page, busy where it loads. The switcher shows the new name at once |

## Keyboard

| Key | What it does |
| --- | --- |
| Enter, Space, Down | Open the list. The focus goes to the field, and the current object is highlighted. |
| Letters | Find entries. The first one is highlighted. |
| Down, Up | Move the highlight. |
| Enter | Picks the highlighted one and closes. |
| Tab | Moves from the field to the `actions`. |
| Escape | Closes without a change. |

## Accessibility

- The button is read as “Workspace: Acme”.
- The list is a listbox with a field to search in it. The current object is read as selected and has a check mark.
- How many entries were found, or that there are none, is announced politely.
- When it closes, the focus goes back to the button.

## Do and do not

- Do keep the person on the same page of the other object where it has one: from the machines of one cluster to the machines of the other.
- Do not ask before the change, unless something on the page is not saved.
- Do not use two beside each other for objects that contain each other, unless both change often. Use `Breadcrumb`.

```tsx wrong
<ObjectSwitcher label="Choose…" items={[{ id: "acme", label: "acme (current)" }]} />
```

```tsx
<ObjectSwitcher label="Workspace" value="acme" items={[{ id: "acme", label: "Acme" }]} />
```

## For styles

<!-- generated: for-styles ObjectSwitcher -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="object-switcher"]` |  | always | Shows the object. A button that opens the list. Acts by keyboard and pointer. |
| `value` | `[data-livery="object-switcher.value"]` | `root` | it is known which one it is, or that there is none | Holds the `Identity` of the object, or says that there is none. |
| `loading` | `[data-livery="object-switcher.loading"]` | `root` | `busy`, and the object is not in the list yet | Holds a `Skeleton` in the place of the name while it is being loaded. |
| `mark` | `[data-livery="object-switcher.mark"]` | `root` | always | Holds the icon that says that it opens. |
| `popup` | `[data-livery="object-switcher.popup"]` | `document` | it is open | Holds the list. Family `overlay`. |
| `field` | `[data-livery="object-switcher.field"]` | `popup` | it is open | The line at the top where one types. |
| `icon` | `[data-livery="object-switcher.icon"]` | `field` | it is open | Holds the icon of the search. |
| `control` | `[data-livery="object-switcher.control"]` | `field` | it is open | Where one types what to find. It has the focus while the list is open. Acts by keyboard and pointer. |
| `list` | `[data-livery="object-switcher.list"]` | `popup` | it is open | Holds the entries. Scrolls. |
| `group` | `[data-livery="object-switcher.group"]` | `list` | it is open, and entries have a `group`, one for each entry | Entries that belong together. |
| `heading` | `[data-livery="object-switcher.heading"]` | `group` | it is open, and entries have a `group`, one for each entry | Holds the name of a group. |
| `option` | `[data-livery="object-switcher.option"]` | `list` | it is open, and something was found, one for each entry | One object: its `Identity`. Family `option`. Acts by pointer. |
| `check` | `[data-livery="object-switcher.check"]` | `option` | it is open, and that object is in the list, one for each entry | Marks the object that the page is about. |
| `empty` | `[data-livery="object-switcher.empty"]` | `popup` | it is open, and nothing was found | Says that nothing was found. |
| `rest` | `[data-livery="object-switcher.rest"]` | `popup` | it is open, and more than 100 were found | Says that there is more than what is shown. |
| `actions` | `[data-livery="object-switcher.actions"]` | `popup` | it is open, and there are `actions` | Holds what the project puts under the list. |

| On | Choice |
| --- | --- |
| `option` | `[data-kind="person"]` `[data-kind="agent"]` `[data-kind="machine"]` `[data-kind="thing"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `root` | `[data-open]` | it is open | The list is shown. | free |
| `root` | `[data-busy]` | `busy` | The objects are being loaded. | A skeleton takes the place of what is not there yet. |
| `option` | `[data-highlighted]` | it is the one of the page, or the first one found, or the arrows or the pointer moved to it | Enter would pick this one. | clear |
| `option` | `[data-selected]` | its ID is the `value` | The object that the page is about. | by `check` |
| `option` | `[data-disabled]` | the entry is `disabled` | It cannot be gone to now. | visible |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `popup` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `option` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `popup` | `data-ending-style` |
| [change](../spec/motion.md#moments) | `value` | `data-changing` |
| [hover](../spec/motion.md#moments) | `root` | `:hover`, with `--livery-pointer-x` and `--livery-pointer-y` |
| [press](../spec/motion.md#moments) | `root`, `option` | `data-pressing` until the movement has ended as well, with the place of the pointer |
| [focus](../spec/motion.md#moments) | `root` | `:focus-visible` |
| [load](../spec/motion.md#moments) | `loading` | `data-busy`, or the part that says so |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `ObjectSwitcher.name` | {label}: | {label}： | Spoken before the name of the object, on the button. |
| `ObjectSwitcher.choose` | Choose one | 请选择 | Stands there when the page is about none of them. |
| `ObjectSwitcher.loading` | Loading | 正在加载 | Spoken while the name is not known. |
| `ObjectSwitcher.find` | Find | 查找 | Stands in the empty field. |
| `ObjectSwitcher.count` | Results: {count} | {count} 条结果 | Spoken when other entries are shown. |
| `ObjectSwitcher.noMatch` | Nothing found for “{text}”. | 没有找到“{text}”。 | Stands there when nothing was found. |
| `ObjectSwitcher.nothing` | There are none yet. | 还没有任何条目。 | Stands there when there are no objects at all. |
| `ObjectSwitcher.rest` | The first {shown} of {count}. Type more to find the others. | 共 {count} 条，显示前 {shown} 条。继续输入可缩小范围。 | Stands under the entries when more were found than are shown. |

<!-- /generated -->

- In the button and in each entry is an `Identity`. In the list it has its second line.
- The popup is at least as wide as the button, and keeps its width while a person types. Base UI gives the width as `--anchor-width` and the free height as `--available-height`.
- Only the `list` scrolls. The field and the `actions` stay.
