/** A text, or what fetches it when it is needed. */
export type CopyText = string | (() => string | Promise<string>);

/**
 * Puts a text on the clipboard. Has to be called while a press is handled, or browsers refuse.
 * `near` is an element beside which a helper may stand for a moment: a dialog does not let the focus
 * go to an element outside.
 */
export async function writeClipboard(text: CopyText, near: Element): Promise<void> {
  const given = typeof text === "function" ? text() : text;
  try {
    await putOnClipboard(given);
  } catch {
    copySelected(await given, near);
  }
}

async function putOnClipboard(text: string | Promise<string>): Promise<void> {
  // Undefined on a page without encryption, whatever the types say.
  const clipboard = navigator.clipboard as Clipboard | undefined;
  if (!clipboard) throw new Error("there is no clipboard");
  if (typeof text === "string") return clipboard.writeText(text);
  // The clipboard may only be used during the press. So it gets the promise now, not the text later.
  const blob = text.then((answer) => new Blob([answer], { type: "text/plain" }));
  return clipboard.write([new ClipboardItem({ "text/plain": blob })]);
}

/** The older way, which still works where the clipboard is not there or refuses. */
function copySelected(text: string, near: Element): void {
  const before = document.activeElement;
  const helper = document.createElement("textarea");
  helper.value = text;
  helper.readOnly = true;
  // The reset hides what has this attribute, without keeping it from being selected.
  helper.setAttribute("data-livery-hidden", "");
  near.append(helper);
  helper.select();
  const done = document.execCommand("copy");
  helper.remove();
  if (before instanceof HTMLElement) before.focus();
  if (!done) throw new Error("the browser did not copy");
}
