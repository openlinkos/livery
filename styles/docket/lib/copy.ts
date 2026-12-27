/**
 * Puts a text on the clipboard. Where the browser does not allow it, the written text is selected, and the
 * person copies it with the keys.
 */
export async function copy(text: string, written: HTMLElement | null): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    if (written) window.getSelection()?.selectAllChildren(written);
    return false;
  }
}
