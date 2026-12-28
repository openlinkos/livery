/** The page in front: the object that lies on a list, or the only page there is. */
const front = () =>
  document.querySelector<HTMLElement>("[data-ledger-object]") ??
  document.querySelector<HTMLElement>("main");

/**
 * What was pressed is often gone afterwards: the last step of a loan, the bar of the ticked rows, the row that
 * was removed. The browser then drops the focus, and the next Tab begins at the top of the page. This puts it
 * into the page in front, unless the part that left has already said where the focus goes.
 */
export function keepFocus() {
  let last: Element | null = null;
  document.addEventListener("focusin", (event) => {
    last = event.target as Element;
  });
  const lost = () => last !== null && !last.isConnected && document.activeElement === document.body;
  new MutationObserver(() => {
    if (!lost()) return;
    requestAnimationFrame(() => {
      if (lost()) front()?.focus({ preventScroll: true });
    });
  }).observe(document.body, { childList: true, subtree: true });
}
