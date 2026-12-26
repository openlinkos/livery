/**
 * What was pressed is often gone afterwards: a row that was removed, the bar of the ticked rows, the last
 * action of an object. The browser then drops the focus, and the next Tab begins at the top of the window.
 * This gives it to the page in front, unless something else has taken it by then.
 */
export function keepFocus(front: () => HTMLElement | null): () => void {
  let last: Element | null = null;
  let turn = 0;
  const lost = () => last !== null && !last.isConnected && document.activeElement === document.body;
  const remember = (event: FocusEvent) => {
    last = event.target as Element;
  };
  const watch = new MutationObserver(() => {
    if (!lost()) return;
    cancelAnimationFrame(turn);
    turn = requestAnimationFrame(() => {
      if (lost()) front()?.focus({ preventScroll: true });
    });
  });
  document.addEventListener("focusin", remember);
  watch.observe(document.body, { childList: true, subtree: true });
  return () => {
    cancelAnimationFrame(turn);
    document.removeEventListener("focusin", remember);
    watch.disconnect();
  };
}
