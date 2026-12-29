import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { Select as Base } from "@base-ui/react/select";
import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { ownName } from "../lib/name";
import { useRequired } from "../lib/required";

export interface Option {
  value: string;
  label: string;
  /** Before the label: a mark, or the plane of a state. */
  lead?: ReactNode;
  /** After it, in a quieter tone. */
  note?: string;
}

export interface SelectProps {
  options: Option[];
  value: string | null;
  onChange: (value: string) => void;
  /** Shown while nothing is chosen. */
  placeholder?: string;
  /** The name, when no field gives it one or when the field has two controls. */
  label?: string;
  /** Written before the value, for a filter in the foot, such as "Field". It is the name as well. */
  before?: string;
}

/** One of a few values that the person knows. For a longer list there is Combobox. */
export function Select({ options, value, onChange, placeholder, label, before }: SelectProps) {
  return (
    <Base.Root
      required={useRequired()}
      items={options}
      value={value}
      onValueChange={(next) => next !== null && onChange(next)}
    >
      <Base.Trigger
        className="docket-input docket-select"
        aria-label={label ?? before}
        {...ownName(label)}
      >
        {before && <small>{before}</small>}
        <Base.Value placeholder={placeholder}>
          {(chosen: string | null) => {
            const option = options.find((one) => one.value === chosen);
            return (
              <span data-empty={!option || undefined}>{option ? option.label : placeholder}</span>
            );
          }}
        </Base.Value>
        <Base.Icon
          render={<CaretDownIcon weight="fill" className="docket-icon" aria-hidden />}
          className="docket-select-sign"
        />
      </Base.Trigger>
      <Base.Portal>
        <Base.Positioner className="docket-layer" sideOffset={6} alignItemWithTrigger={false}>
          <Base.Popup className="docket-menu" data-plane="over">
            {options.map((option) => (
              <Base.Item key={option.value} value={option.value} className="docket-menu-item">
                {option.lead}
                <Base.ItemText>{option.label}</Base.ItemText>
                {option.note && <small>{option.note}</small>}
                <Base.ItemIndicator className="docket-menu-tick">
                  <CheckIcon weight="bold" className="docket-icon" aria-hidden />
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
  /** Said when nothing matches. */
  empty: string;
  /** The name of the button that shows the whole list. */
  openLabel: string;
}

/** One of many values, found by typing. */
export function Combobox({
  options,
  value,
  onChange,
  placeholder,
  empty,
  openLabel,
}: ComboboxProps) {
  return (
    <BaseCombobox.Root
      required={useRequired()}
      items={options}
      value={options.find((option) => option.value === value) ?? null}
      onValueChange={(next: Option | null) => onChange(next?.value ?? null)}
    >
      <BaseCombobox.InputGroup className="docket-group">
        <BaseCombobox.Input placeholder={placeholder} />
        <BaseCombobox.Trigger aria-label={openLabel} className="docket-group-button">
          <CaretDownIcon weight="fill" className="docket-icon" aria-hidden />
        </BaseCombobox.Trigger>
      </BaseCombobox.InputGroup>
      <BaseCombobox.Portal>
        <BaseCombobox.Positioner className="docket-layer" sideOffset={6}>
          <BaseCombobox.Popup className="docket-menu" data-plane="over">
            <BaseCombobox.Empty className="docket-menu-none">{empty}</BaseCombobox.Empty>
            <BaseCombobox.List>
              {(option: Option) => (
                <BaseCombobox.Item key={option.value} value={option} className="docket-menu-item">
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
