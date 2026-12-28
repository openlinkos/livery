/** A key of the keyboard, beside what it does. It is not read aloud, because it stands inside a button that has a name. */
export function Kbd({ children }: { children: string }) {
  return (
    // biome-ignore lint/a11y/noAriaHiddenOnFocusable: a key does not take the focus.
    <kbd className="ledger-kbd" aria-hidden="true">
      {children}
    </kbd>
  );
}
