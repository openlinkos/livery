import { hueOf, hueStyle } from "../lib/hue";
import { Tooltip } from "./tooltip";

export interface PersonProps {
  name: string;
  /** A program that acts for people. It has a square in ink, where a person has a disc in a hue. */
  program?: boolean;
  size?: "large";
  /** Only the disc. The name is shown when it is pointed at. */
  short?: boolean;
}

const letterOf = (name: string) => [...name.trim()][0]?.toUpperCase() ?? "?";

const Disc = ({ name, program, size }: PersonProps) => (
  <span
    className="ledger-disc ledger-hue"
    data-program={program || undefined}
    data-size={size}
    style={hueStyle(hueOf(name))}
    aria-hidden="true"
  >
    {letterOf(name)}
  </span>
);

/** Who. A person has the same hue everywhere, so that a column of names can be read by its colours. */
export function Person({ name, program, size, short }: PersonProps) {
  if (short) {
    return (
      <Tooltip words={name}>
        <span className="ledger-person" data-short role="img" aria-label={name}>
          <Disc name={name} program={program} size={size} />
        </span>
      </Tooltip>
    );
  }
  return (
    <span className="ledger-person">
      <Disc name={name} program={program} size={size} />
      <span className="ledger-person-name">{name}</span>
    </span>
  );
}

/** Several people in a cell: their discs, and how many more there are. */
export function People({ names, most = 4 }: { names: string[]; most?: number }) {
  const shown = names.slice(0, most);
  return (
    <span className="ledger-people">
      {shown.map((name) => (
        <Person key={name} name={name} short />
      ))}
      {names.length > most && <small className="ledger-digits">+{names.length - most}</small>}
    </span>
  );
}
