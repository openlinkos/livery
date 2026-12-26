import type { ReactNode } from "react";

/** The first letters of the first and the last name. One sign is enough in Chinese and Japanese. */
const initials = (name: string) => {
  const words = name.trim().split(/\s+/);
  const [first = ""] = words[0] ?? "";
  const [last = ""] = words.length > 1 ? (words.at(-1) ?? "") : "";
  return (first + last).toLocaleUpperCase();
};

export interface PersonProps {
  name: string;
  /** What the person does, or where the person is. It stands under the name. */
  note?: ReactNode;
  /** Only the initials are seen. The name is read aloud. */
  short?: boolean;
}

export function Person({ name, note, short }: PersonProps) {
  return (
    <span className="docket-person">
      <i aria-hidden>{initials(name)}</i>
      {short && <span className="docket-unseen">{name}</span>}
      {!short && (
        <span>
          {name}
          {note !== undefined && <small>{note}</small>}
        </span>
      )}
    </span>
  );
}

export interface PeopleProps {
  names: string[];
  /** How many initials are shown before the rest becomes a number. */
  most?: number;
  /** Said when there is nobody. */
  none?: string;
}

export function People({ names, most = 4, none = "–" }: PeopleProps) {
  if (names.length === 0) return <span className="docket-people-none">{none}</span>;
  const rest = names.length - most;
  return (
    <span className="docket-people" role="img" aria-label={names.join(", ")}>
      {names.slice(0, most).map((name) => (
        <i key={name} aria-hidden>
          {initials(name)}
        </i>
      ))}
      {rest > 0 && <i aria-hidden>+{rest}</i>}
    </span>
  );
}
