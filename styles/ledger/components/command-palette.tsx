import { Dialog as Base } from "@base-ui/react/dialog";
import { Command } from "cmdk";
import { type LucideIcon, Search } from "lucide-react";
import { useState } from "react";
import { join } from "../lib/join";

export interface PaletteEntry {
  id: string;
  label: string;
  note?: string;
  icon?: LucideIcon;
  /** Other words that find it. */
  words?: string[];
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
  label: string;
  placeholder: string;
  empty: string;
  groups: {
    heading: string;
    entries: PaletteEntry[] /** Shown only when something is typed. */;
    onlyFound?: boolean;
  }[];
}

const plain = (text: string) =>
  text
    .toLocaleLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");

/** What was typed has to stand in the entry. The start of its name is a better place than the start of another word. */
function rank(_id: string, typed: string, words: string[] = []): number {
  const wanted = plain(typed).trim();
  const [label = "", ...others] = words.map(plain);
  if (label.startsWith(wanted)) return 1;
  if (label.split(/\s+/).some((word) => word.startsWith(wanted))) return 0.9;
  if (others.some((one) => one.startsWith(wanted))) return 0.8;
  return [label, ...others].some((one) => one.includes(wanted)) ? 0.5 : 0;
}

/** One place from which every page, record and command is reached by typing. */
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
        <Base.Backdrop className="ledger-veil" />
        <Base.Viewport className="ledger-dialog-place">
          <Base.Popup aria-label={label} className={join("ledger-dialog", "ledger-palette")}>
            <Command label={label} loop filter={rank}>
              <div className="ledger-palette-head">
                <Search className="ledger-icon" aria-hidden />
                <Command.Input value={typed} onValueChange={type} placeholder={placeholder} />
              </div>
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
                          {entry.icon && <entry.icon className="ledger-icon" aria-hidden />}
                          <span>{entry.label}</span>
                          {entry.note && <small>{entry.note}</small>}
                        </Command.Item>
                      ))}
                    </Command.Group>
                  ))}
              </Command.List>
            </Command>
          </Base.Popup>
        </Base.Viewport>
      </Base.Portal>
    </Base.Root>
  );
}
