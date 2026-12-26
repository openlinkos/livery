# Toasts

Says that something was done, and offers to undo it.

## When to use

- After something a person just did, when the page does not show it by itself: saved, sent, archived.
- To offer the way back. What can be undone is done at once, without asking first.

## When not to use

| Instead of a toast for | Use |
| --- | --- |
| Something that has to be read or acted on | `Callout`, in its place on the page |
| What is wrong with a field or a form | `error` of `Field` |
| Data that did not come | `EmptyState` with the reason `failed` |
| What happened while the person was away | A list of its own |
| Asking before something is lost | `ConfirmDialog` |

Many people miss a toast: they look elsewhere, enlarge the screen, or read slowly. Nothing may depend on it.

## Examples

Render `Toasts` once, at the root of the project. `LiveryProvider` stands around it.

```tsx
import { LiveryProvider, Toasts } from "@openlinkos/livery";
import type { ReactNode } from "react";

export function Root({ children }: { children: ReactNode }) {
  return (
    <LiveryProvider>
      {children}
      <Toasts />
    </LiveryProvider>
  );
}
```

Then call `toast` from anywhere, also outside of components.

```tsx
import { Button, toast } from "@openlinkos/livery";

export function Archive({ archive, restore }: { archive: () => Promise<void>; restore: () => void }) {
  return (
    <Button
      onPress={async () => {
        await archive();
        toast({
          title: "api-gateway archived",
          action: { label: "Undo", onPress: restore },
        });
      }}
    >
      Archive
    </Button>
  );
}
```

## Props

<!-- generated: props Toasts -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |

`ref` gives the root, an `HTMLDivElement`.

`toast: (message: { title: string; description?: string; status?: "success" | "info" | "warning" | "danger"; action?: { label: string; onPress: () => void } }) => void`: Shows a message, from anywhere in the project. It disappears after 5 seconds, or 10 with an `action`. With the status `warning` or `danger` it stays until it is closed. Time stands still while a person points at it, has the focus in it, or looks at another window. The same message again replaces the one that is there. When there are three, a fourth closes the oldest.

<!-- /generated -->

## Content

- `title` is a few words in the past, with the name of the thing: “api-gateway archived”. Not “Success!”.
- `description` only when something follows from it that a person would not expect.
- `action` is for the way back, with one word: “Undo”. It is not for a next step. People who are quick to press it must not lose anything.

## States

| Status | What the project does |
| --- | --- |
| `success` | Nothing more. It disappears after 5 seconds, or 10 with an action. |
| `info` | The same. |
| `warning` | It stays until it is closed. Ask first whether it belongs on the page. |
| `danger` | It stays until it is closed. The page has to say it as well, at the thing that failed. |

A message that is said again while it is there is shown once, and its time starts again. When there are three, a fourth closes the oldest.

## Keyboard

| Key | What it does |
| --- | --- |
| F6 | Moves the focus to the messages, and back. |
| Tab, Shift Tab | Move among the messages and the buttons in them. |
| Escape | On a message: closes it. The focus goes to the next one, or back to where it was. |

## Accessibility

- A message is read when it comes, after what is being read at that moment. It does not take the focus.
- The status is read as a word before the title, so it is not said by the colour alone.
- Time stands still while the pointer or the focus is on a message, and while the window is not in front.
- Messages stand above an open dialog and can be read and pressed there.

## Do and do not

- Do say what was done and to what.
- Do not say with it what the page shows anyway. A row that is gone needs no message, unless it can be brought back.
- Do not use it as the only sign that something failed.

```tsx wrong
<Button onPress={() => toast({ title: "Error", status: "danger" })}>Save changes</Button>
```

```tsx
<Callout status="danger" title="The changes are not saved">
  The server did not answer. Try again in a moment.
</Callout>
```

## For styles

<!-- generated: for-styles Toasts -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="toasts"]` |  | always | The place at the edge of the window where the messages appear, the newest first. Always there, and empty most of the time. |
| `toast` | `[data-livery="toasts.toast"]` | `root` | always, one for each entry | One message. Family `overlay`. Acts by keyboard and pointer. |
| `mark` | `[data-livery="toasts.mark"]` | `toast` | always, one for each entry | Holds the icon of the status. |
| `title` | `[data-livery="toasts.title"]` | `toast` | always, one for each entry | Says what was done. |
| `description` | `[data-livery="toasts.description"]` | `toast` | the message has a `description`, one for each entry | Says what follows from it. |
| `actions` | `[data-livery="toasts.actions"]` | `toast` | the message has an `action`, one for each entry | Holds the button that takes it back. |
| `close` | `[data-livery="toasts.close"]` | `toast` | always, one for each entry | Holds the button that closes it. |

| On | Choice |
| --- | --- |
| `toast` | `[data-status="info"]` `[data-status="success"]` `[data-status="warning"]` `[data-status="danger"]` |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `toast` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [exit](../spec/motion.md#moments) | `toast` | `data-ending-style` |
| [reorder](../spec/motion.md#moments) | `toast` | `data-moving`, with `--livery-move-x` and `--livery-move-y` |
| [attention](../spec/motion.md#moments) | `toast` | `data-status="danger"` or `data-status="warning"` |
| [success](../spec/motion.md#moments) | `toast` | `data-outcome="success"` |
| [failure](../spec/motion.md#moments) | `toast` | `data-outcome="failure"` |

Movement: The outcome is its `data-status`.

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Toasts.region` | Notifications | 通知 | The name of the place where the messages appear. |
| `Toasts.close` | Close | 关闭 | The name of the button that closes a message. |
| `Toasts.info` | Note | 提示 | Read before the words, with the status info. |
| `Toasts.success` | Done | 完成 | The same with success. |
| `Toasts.warning` | Warning | 警告 | The same with warning. |
| `Toasts.danger` | Problem | 问题 | The same with danger. |

<!-- /generated -->

- The root stands on the layer `toast`, above dialogs. It lets the pointer through, and the messages do not.
- `toast` carries `data-status`. The icon and its word say it too, so the colour is free.
- When one comes or goes, the others go to their new places with `data-moving`.
- A finger swipes a message to the edge. `--toast-swipe-movement-x` and `--toast-swipe-movement-y` say how far it has come. Put them into `translate`.
