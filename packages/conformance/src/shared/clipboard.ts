/** What was put on the clipboard while the callback ran. The real clipboard is not touched. */
export async function withClipboard(
  callback: (written: readonly string[]) => Promise<void>,
  { refuses = false }: { readonly refuses?: boolean } = {},
): Promise<void> {
  const written: string[] = [];
  const put = (text: string) => {
    if (refuses) throw new DOMException("Write permission denied.", "NotAllowedError");
    written.push(text);
  };
  // The older way, which works on pages without encryption.
  const command = (event: ClipboardEvent) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    put(String(getSelection()) || selectedIn(document.activeElement));
  };
  const execute = document.execCommand;
  document.addEventListener("copy", command, { capture: true });
  document.execCommand = (name, ...rest) =>
    refuses && name === "copy" ? false : execute.call(document, name, ...rest);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      async writeText(text: string) {
        put(text);
      },
      async write(items: readonly ClipboardItem[]) {
        for (const item of items) put(await (await item.getType("text/plain")).text());
      },
    },
  });
  try {
    await callback(written);
  } finally {
    // The browser's own is on the prototype.
    Reflect.deleteProperty(navigator, "clipboard");
    Reflect.deleteProperty(document, "execCommand");
    document.removeEventListener("copy", command, { capture: true });
  }
}

function selectedIn(element: Element | null): string {
  if (!(element instanceof HTMLTextAreaElement || element instanceof HTMLInputElement)) return "";
  return element.value.slice(element.selectionStart ?? 0, element.selectionEnd ?? 0);
}
