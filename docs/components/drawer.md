# Drawer

Shows one thing beside the list it was picked from.

## When to use

- To look at one entry of a list or a table, and then at the next, without losing the place: a machine, a request, an event.
- To change one entry of a list in a short form.

## When not to use

| Instead of a drawer for | Use |
| --- | --- |
| Something that has to be settled before going on | `Dialog` |
| Something small about what was pressed | `Popover` |
| A thing that people send each other links to, or work with for longer | A page of its own |
| The navigation of a product in a narrow window | `AppShell`, which does that itself |

## Examples

Beside a list. The project keeps which entry is open. Picking another one changes what the drawer shows, and it stays open.

```tsx
function Machines() {
  const [name, setName] = useState("");
  return (
    <>
      {["api-gateway", "db-primary", "worker-1"].map((machine) => (
        <Button key={machine} onPress={() => setName(machine)}>
          {machine}
        </Button>
      ))}
      <Drawer
        title={name}
        description="eu-central-1"
        open={name !== ""}
        onOpenChange={() => setName("")}
        actions={<Button href={`/machines/${name}`}>Open its page</Button>}
      >
        Up for 41 days.
      </Drawer>
    </>
  );
}
```

With a form. When something was entered and not sent, it asks before it closes.

```tsx
function EditMachine() {
  const [open, setOpen] = useState(false);
  return (
    <Drawer
      title="api-gateway"
      trigger={<Button>Edit</Button>}
      open={open}
      onOpenChange={setOpen}
      actions={
        <Button submit intent="primary">
          Save changes
        </Button>
      }
    >
      <Form onSubmit={() => setOpen(false)}>
        <Field label="Label">
          <TextInput name="label" defaultValue="Gateway" />
        </Field>
      </Form>
    </Drawer>
  );
}
```

## Props

<!-- generated: props Drawer -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `title` | text | **required** | The name of the thing: “api-gateway”. When it changes while the drawer is open, it is announced. |
| `description` | content |  | One line under the title that tells this thing from its neighbours. |
| `children` | content | **required** | The main content: the facts of the thing, or a form to change it. |
| `actions` | content |  | What can be done with the thing, the main action first: `Button`. One with `submit` sends the form that stands in the drawer. |
| `trigger` | content |  | The `Button` or `IconButton` that opens it. Leave it out when an entry of a list opens it, and give `open`. |
| `open` | boolean |  | Whether it is open, when the project keeps it. With a list it does. |
| `defaultOpen` | boolean | `false` | It is open at the start, when it keeps that itself. |
| `onOpenChange` | `(value: boolean) => void` |  | Called when it wants to open or close: by its trigger, Escape, the button that closes it, or a swipe to the edge. |
| `width` | `"narrow"` \| `"regular"` \| `"wide"` | `"narrow"` | How much room the content needs.<br>`narrow`: A question, a short form, text to read.<br>`regular`: A form with two columns, the facts of one object.<br>`wide`: A table, a chart, two things side by side. |
| `changed` | boolean | `false` | Something was entered that closing would lose. It then asks before it closes. It knows that by itself of the fields with a `name` in a form in it. Set it for what the project keeps itself. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

- `title` is the name of the thing, written as in the list. It is not “Details”.
- `description` is the line that tells it from others with a similar name: the region, the address, the time.
- Show in the list which entry is open.
- Give the thing a page of its own as well when people talk about it, and lead there with a button in `actions`.

## States

| State | What the project does |
| --- | --- |
| Loading | Open it at once with the name from the list, and a `Skeleton` in place of the content. |
| Failed | Show an `EmptyState` with the reason `failed` in it. The list beside it stays in use. |
| The thing is gone | Close it, or show an `EmptyState` with the reason `not-found`. |
| Something was entered | Nothing, when it is in a `Form` and its fields have a `name`. Otherwise set `changed`. Before the project shows another entry, it asks as well. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab, Shift Tab | Move through what is in the drawer and on to the page. In a narrow window they stay in the drawer. |
| Escape | Closes it, wherever the focus is on the page. With `changed` it asks first. An open menu or question closes before the drawer does. |
| Enter | In a field: sends the form in the drawer, when there is a button with `submit`. |
| Arrow keys, Page Up, Page Down | Scroll long content, once the focus is on it. |

## Accessibility

- It is a dialog that leaves the page beside it in use. In a window narrower than 40rem it fills the window and keeps the page out of reach, like a `Dialog`.
- When it opens, its title and description are read, and the focus goes to the first field, or to the drawer itself when there is none.
- When it shows another thing, the new title is announced and the focus stays in the list. A person can go down the list with the keyboard and hear each entry.
- When it closes, the focus goes to where the person was last on the page. If that is gone, it goes to what stands in its place, such as the next row.

## Do and do not

- Do keep it open while the person goes through the list.
- Do not open a drawer from a drawer. Lead to the page of the other thing.
- Do not put something into it that has to be answered. It can be left standing.

```tsx wrong
<Drawer title="Details" trigger={<Button>Delete api-gateway</Button>}>
  Do you want to delete api-gateway?
</Drawer>
```

```tsx
<Drawer title="api-gateway" description="eu-central-1" trigger={<Button>Show api-gateway</Button>}>
  Up for 41 days.
</Drawer>
```

## For styles

<!-- generated: for-styles Drawer -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="drawer"]` |  | always | The surface at the end of the window, over the page. There while the drawer is open. Family `dialog`. |
| `title` | `[data-livery="drawer.title"]` | `root` | always | Holds the title. |
| `description` | `[data-livery="drawer.description"]` | `root` | `description` | Holds the description. |
| `close` | `[data-livery="drawer.close"]` | `root` | always | Holds the button that closes it. |
| `content` | `[data-livery="drawer.content"]` | `root` | always | Holds the content, and scrolls when there is more than fits. |
| `actions` | `[data-livery="drawer.actions"]` | `root` | `actions` | Holds the buttons. Stays in view. |

| On | Choice |
| --- | --- |
| `root` | `[data-width="narrow"]` `[data-width="regular"]` `[data-width="wide"]` |

| On | State | Holds when | Meaning | Seen |
| --- | --- | --- | --- | --- |
| `content` | `[data-overflowing]` | the content is higher than the room there is | There is more content than fits, and it scrolls. | free |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `root` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `root` | `data-ending-style` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Drawer.close` | Close | 关闭 | The name of the button that closes it. |

<!-- /generated -->

- The root has no room of its own at the edges. Its parts have it, so that the content can scroll from edge to edge.
- There is no scrim: the page beside it stays in use.
- By touch it is swiped away to the end of the line. `--drawer-swipe-movement-x` on the root says how far the finger has come. Put it into `translate`.
- In a window narrower than 40rem it fills the window.
