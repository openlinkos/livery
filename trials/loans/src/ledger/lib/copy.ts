/** Copies a text. When the browser refuses, the text is marked, so that it can be copied by hand. */
export function copyText(text: string, shown: Element | null | undefined, done: () => void) {
  const mark = () => shown && window.getSelection()?.selectAllChildren(shown);
  // Without a safe connection there is no clipboard at all.
  if (!navigator.clipboard) mark();
  else navigator.clipboard.writeText(text).then(done, mark);
}
