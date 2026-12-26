# Callout

Says something important in its place on the page.

## When to use

- Above what it is about: a certificate that ends soon, data that could not be refreshed, a plan that is used up.
- In a dialog or above a form, when sending it failed for a reason that belongs to no single field.

## When not to use

| Instead of a callout for | Use |
| --- | --- |
| What a person just did went well | `toast` |
| What is wrong with one field | `error` of `Field` |
| There is nothing to show, or it did not come | `EmptyState` |
| The condition of one thing in a list | `StatusBadge` |
| A page that stopped changing by itself | `LiveIndicator` |
| A hint for a field | `help` of `Field` |

## Examples

Something to do, with the way to do it.

```tsx
<Callout
  status="warning"
  title="The certificate ends in 9 days"
  actions={<Button onPress={renew}>Renew it now</Button>}
>
  After that, browsers refuse status.example.com.
</Callout>
```

A failure above content that is still useful.

```tsx
<Callout status="danger">
  The last 5 minutes are missing. What is shown is from 14:02. <Link href="/status">See why</Link>
</Callout>
```

One that a person can close. The project remembers that, or it is there again tomorrow.

```tsx
function Hint() {
  const [there, setThere] = useState(true);
  if (!there) return null;
  return (
    <Callout onRemove={() => setThere(false)}>
      You can compare two machines: pick both and press Compare.
    </Callout>
  );
}
```

## Props

<!-- generated: props Callout -->

| Prop | Type | Default | Meaning |
| --- | --- | --- | --- |
| `status` | `"neutral"` \| `"info"` \| `"success"` \| `"warning"` \| `"danger"` | `"info"` | How things stand. It decides the icon and how urgently it is read out.<br>`neutral`: Nothing to judge: off, paused, unknown, not started.<br>`info`: Under way, or worth knowing. Nothing has to be done.<br>`success`: As it should be: up, passed, finished.<br>`warning`: It works, and somebody should look at it before it stops working.<br>`danger`: It is broken, failed or refused. |
| `title` | text |  | What it is about, in a few words. Leave it out when the content is one sentence. |
| `children` | content | **required** | The main content: what is so, and what to do about it. May contain a `Link`. |
| `actions` | content |  | One or two buttons that deal with it: `Button`. |
| `onRemove` | `() => void` |  | Called when a person closes it. Without this it has no button for that. The project then leaves it out and remembers it. |

`ref` gives the root, an `HTMLDivElement`.

<!-- /generated -->

## Content

- Say what is so, what it means and what to do, in this order. One or two sentences.
- `title` is for the longer ones. A single sentence needs none.
- Do not start with “Note:” or “Warning:”. The status says it.

## States

| Status | For |
| --- | --- |
| `neutral` | Something that is simply so: this page shows an old version. |
| `info` | Worth knowing. Nothing has to be done. |
| `success` | Something that took long is finished, and the person may have left meanwhile. |
| `warning` | It works, and somebody should look at it before it stops working. |
| `danger` | It is broken or was refused. |

## Keyboard

| Key | What it does |
| --- | --- |
| Tab | Moves to the links and buttons in it. The callout itself is not a stop. |

## Accessibility

- When it comes while the page is there, it is read in its turn. One with `danger` is read at once.
- The status is read as a word before the content, so it is not said by the colour alone.
- When it is closed, the focus goes to what follows it, and Tab goes on from there.

## Do and do not

- Do put it where the thing is that it speaks of. At the top of the page only when it is about the whole page.
- Do not stack several. If there are three, the page has another problem.
- Do not let people close a failure that is still there.

```tsx wrong
<Callout status="danger" title="Error">
  Something went wrong.
</Callout>
```

```tsx
<Callout
  status="danger"
  title="The machine did not answer"
  actions={<Button onPress={tryAgain}>Try again</Button>}
>
  Nothing was changed. Check that its agent is running.
</Callout>
```

## For styles

<!-- generated: for-styles Callout -->

| Part | Selector | Inside | There when | What it is |
| --- | --- | --- | --- | --- |
| `root` | `[data-livery="callout"]` |  | always | The box around it. |
| `mark` | `[data-livery="callout.mark"]` | `root` | always | Holds the icon of the status. |
| `title` | `[data-livery="callout.title"]` | `root` | `title` | Holds the title. |
| `content` | `[data-livery="callout.content"]` | `root` | always | Holds the content. |
| `actions` | `[data-livery="callout.actions"]` | `root` | `actions` | Holds the buttons. |
| `close` | `[data-livery="callout.close"]` | `root` | `onRemove` | Holds the button that closes it. |

| On | Choice |
| --- | --- |
| `root` | `[data-status="neutral"]` `[data-status="info"]` `[data-status="success"]` `[data-status="warning"]` `[data-status="danger"]` |

| Moment | Parts that move | What a style selects on |
| --- | --- | --- |
| [enter](../spec/motion.md#moments) | `root` | `data-entering` as long as it lasts, `data-starting-style` before the first frame |
| [follow](../spec/motion.md#moments) | `root` | as for `enter`, with `--livery-index`, `--livery-stage` and `--livery-delay` |
| [exit](../spec/motion.md#moments) | `root` | `data-ending-style` |
| [attention](../spec/motion.md#moments) | `root` | `data-status="danger"` or `data-status="warning"` |

| Message | English | Chinese | Where |
| --- | --- | --- | --- |
| `Callout.neutral` | Note | 说明 | Read before the content. |
| `Callout.info` | Note | 提示 | Read before the words, with the status info. |
| `Callout.success` | Done | 完成 | The same with success. |
| `Callout.warning` | Warning | 警告 | The same with warning. |
| `Callout.danger` | Problem | 问题 | The same with danger. |
| `Callout.close` | Close | 关闭 | The name of the button that closes it. |

<!-- /generated -->

- `mark` is a direct child of the root, beside `title` and `content`, so that a style can give it a column of its own or leave it out.
