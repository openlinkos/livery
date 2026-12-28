import { useId, useState } from "react";
import { Checkbox } from "../ledger/components/choice";
import { Search } from "../ledger/components/field";
import { finds } from "../logic/lists";

export interface Pick {
  id: string;
  name: string;
  /** What tells it from others. */
  note: string;
  /** Written at the end of the row. */
  end: string;
  /** Why it cannot be chosen now. */
  why?: string;
}

export interface ObjectPickerProps {
  label: string;
  searchLabel: string;
  /** Said when nothing has the name that was typed. */
  empty: string;
  options: Pick[];
  chosen: string[];
  onChange: (ids: string[]) => void;
  help?: string;
  error?: string;
}

/**
 * Several of a long list, found by typing. What cannot be had stays in the list and says why, because the
 * reason is what one asks next. Something that was ticked and is no longer free can still be taken out.
 *
 * It has the look of a `Field` and is none: a `Field` gives its own name to every tick inside it.
 */
export function ObjectPicker({
  label,
  searchLabel,
  empty,
  options,
  chosen,
  onChange,
  help,
  error,
}: ObjectPickerProps) {
  const id = useId();
  const [typed, setTyped] = useState("");
  const shown = options.filter((option) => finds(typed, [option.id, option.name, option.note]));
  return (
    // biome-ignore lint/a11y/useSemanticElements: the words over a field are no legend in this style.
    <div
      className="ledger-field loans-picker"
      role="group"
      aria-labelledby={`${id}-label`}
      aria-describedby={`${id}-words`}
      data-invalid={error ? "" : undefined}
    >
      <span id={`${id}-label`} className="ledger-field-label">
        {label}
      </span>
      <Search label={searchLabel} value={typed} onChange={setTyped} />
      <ul>
        {shown.map((option) => {
          const on = chosen.includes(option.id);
          return (
            <li key={option.id}>
              {option.why !== undefined && !on ? (
                <span className="loans-picker-taken">
                  {option.name}
                  <small>{option.why}</small>
                </span>
              ) : (
                <Checkbox
                  label={option.name}
                  help={option.why ?? option.note}
                  checked={on}
                  onChange={(next) =>
                    onChange(
                      next ? [...chosen, option.id] : chosen.filter((one) => one !== option.id),
                    )
                  }
                />
              )}
              <small className="ledger-digits">{option.end}</small>
            </li>
          );
        })}
        {shown.length === 0 && <li className="loans-picker-none">{empty}</li>}
      </ul>
      <span id={`${id}-words`} className={error ? "ledger-field-error" : "ledger-field-help"}>
        {error ?? help}
      </span>
    </div>
  );
}
