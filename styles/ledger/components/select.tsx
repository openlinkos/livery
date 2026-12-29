import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { Select as Base } from "@base-ui/react/select";
import { Check, ChevronDown, ChevronsUpDown } from "lucide-react";
import type { ReactNode } from "react";
import { join } from "../lib/join";
import { ownName } from "../lib/name";
import { useRequired } from "../lib/required";

export interface Option {
  value: string;
  label: string;
  /** Shown before the label, such as a mark or a person. */
  lead?: ReactNode;
  note?: string;
}

export interface SelectProps {
  options: Option[];
  value: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  small?: boolean;
  /** Needed when no field names it or when the field has two controls. */
  label?: string;
}

/** One of a list that is known by heart. For a longer list, or one of people, there is Combobox. */
export function Select({ options, value, onChange, placeholder, small, label }: SelectProps) {
  return (
    <Base.Root
      required={useRequired()}
      items={options}
      value={value}
      onValueChange={(next) => next !== null && onChange(next)}
    >
      <Base.Trigger
        className={join("ledger-input", "ledger-select")}
        data-small={small || undefined}
        {...ownName(label)}
      >
        <Base.Value placeholder={placeholder}>
          {(chosen: string | null) => {
            const option = options.find((one) => one.value === chosen);
            return option ? (
              <>
                {option.lead}
                <span>{option.label}</span>
              </>
            ) : (
              <span className="ledger-placeholder">{placeholder}</span>
            );
          }}
        </Base.Value>
        <Base.Icon render={<ChevronDown className="ledger-icon" aria-hidden />} />
      </Base.Trigger>
      <Base.Portal>
        <Base.Positioner className="ledger-layer" sideOffset={4} alignItemWithTrigger={false}>
          <Base.Popup className="ledger-menu">
            {options.map((option) => (
              <Base.Item key={option.value} value={option.value} className="ledger-menu-item">
                {option.lead}
                <Base.ItemText>{option.label}</Base.ItemText>
                {option.note && <small>{option.note}</small>}
                <Base.ItemIndicator className="ledger-menu-tick">
                  <Check className="ledger-icon" aria-hidden />
                </Base.ItemIndicator>
              </Base.Item>
            ))}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}

export interface ComboboxProps {
  options: Option[];
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  /** Shown when nothing matches. */
  empty: string;
  openLabel: string;
}

/** One of a long list, found by typing. */
export function Combobox({
  options,
  value,
  onChange,
  placeholder,
  empty,
  openLabel,
}: ComboboxProps) {
  const chosen = options.find((option) => option.value === value) ?? null;
  return (
    <BaseCombobox.Root
      required={useRequired()}
      items={options}
      value={chosen}
      onValueChange={(next: Option | null) => onChange(next?.value ?? null)}
    >
      <BaseCombobox.InputGroup className="ledger-input-group">
        <BaseCombobox.Input placeholder={placeholder} className="ledger-input-bare" />
        <BaseCombobox.Trigger aria-label={openLabel} className="ledger-icon-button">
          <ChevronsUpDown className="ledger-icon" aria-hidden />
        </BaseCombobox.Trigger>
      </BaseCombobox.InputGroup>
      <BaseCombobox.Portal>
        <BaseCombobox.Positioner className="ledger-layer" sideOffset={4}>
          <BaseCombobox.Popup className="ledger-menu">
            <BaseCombobox.Empty className="ledger-menu-none">{empty}</BaseCombobox.Empty>
            <BaseCombobox.List>
              {(option: Option) => (
                <BaseCombobox.Item key={option.value} value={option} className="ledger-menu-item">
                  {option.lead}
                  <span>{option.label}</span>
                  {option.note && <small>{option.note}</small>}
                </BaseCombobox.Item>
              )}
            </BaseCombobox.List>
          </BaseCombobox.Popup>
        </BaseCombobox.Positioner>
      </BaseCombobox.Portal>
    </BaseCombobox.Root>
  );
}
