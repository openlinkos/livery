import { Dialog as Base } from "@base-ui/react/dialog";
import type { Icon } from "@phosphor-icons/react";
import { Command } from "cmdk";
import { type ReactNode, useState } from "react";

export interface PaletteEntry {
  id: string;
  label: string;
  /** Where it is, or what it is called besides. It is searched as well. */
  note?: string;
  /** Other words by which it is found, and which are not shown. */
  words?: string[];
  icon?: Icon;
  /** The state of a matter, at the end of the line. */
  state?: ReactNode;
  onChoose: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  /**
   * Is told what is typed, for entries that a server finds. What was typed has to stand in the name, the note or
   * the `words` of such an entry. `empty` can say that the search still runs.
   */
  onType?: (typed: string) => void;
  /** Its name for a screen reader. */
  label: string;
  placeholder: string;
  /** Said when nothing is found. */
  empty: string;
  /** `onlyFound` keeps a long group away until something is typed. */
  groups: { heading: string; entries: PaletteEntry[]; onlyFound?: boolean }[];
}

const bare = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase();

/** A name that begins with the typed text comes first, then one with a word that does, then the rest. */
function weigh(_id: string, typed: string, texts: string[] = []): number {
  const sought = bare(typed).trim();
  const [name = "", ...rest] = texts.map(bare);
  const note = rest.join(" ");
  if (name.startsWith(sought)) return 1;
  if (` ${name}`.includes(` ${sought}`)) return 0.8;
  if (` ${note}`.includes(` ${sought}`)) return 0.6;
  return `${name} ${note}`.includes(sought) ? 0.3 : 0;
}

/** Reaches every page, matter and command by typing. It covers the column of what waits. */
export function CommandPalette({
  open,
  onClose,
  onType,
  label,
  placeholder,
  empty,
  groups,
}: CommandPaletteProps) {
  const [typed, setTyped] = useState("");
  const type = (next: string) => {
    setTyped(next);
    onType?.(next);
  };
  const close = () => {
    onClose();
    type("");
  };
  return (
    <Base.Root open={open} onOpenChange={(next) => !next && close()}>
      <Base.Portal>
        <Base.Backdrop className="docket-veil" />
        <Base.Popup aria-label={label} className="docket-palette" data-plane="over">
          <Command label={label} loop filter={weigh}>
            <Command.Input value={typed} onValueChange={type} placeholder={placeholder} />
            <Command.List label={label}>
              <Command.Empty>{empty}</Command.Empty>
              {groups
                .filter((group) => !group.onlyFound || typed)
                .map((group) => (
                  <Command.Group key={group.heading} heading={group.heading}>
                    {group.entries.map((entry) => (
                      <Command.Item
                        key={entry.id}
                        value={entry.id}
                        keywords={[entry.label, entry.note ?? "", ...(entry.words ?? [])]}
                        onSelect={() => {
                          close();
                          entry.onChoose();
                        }}
                      >
                        {entry.icon && (
                          <entry.icon weight="fill" className="docket-icon" aria-hidden />
                        )}
                        <span>{entry.label}</span>
                        {entry.note && <small>{entry.note}</small>}
                        {entry.state}
                      </Command.Item>
                    ))}
                  </Command.Group>
                ))}
            </Command.List>
          </Command>
        </Base.Popup>
      </Base.Portal>
    </Base.Root>
  );
}
