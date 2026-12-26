export interface KbdProps {
  /** The key as it is written on the keyboard. */
  children: string;
}

export function Kbd({ children }: KbdProps) {
  return <kbd className="docket-kbd">{children}</kbd>;
}
