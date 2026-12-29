import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { Slider as BaseSlider } from "@base-ui/react/slider";
import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { type LucideIcon, Minus } from "lucide-react";
import { type ReactNode, useId } from "react";
import { ownName } from "../lib/name";
import { useRequired } from "../lib/required";
import { Glide } from "./glide";

const Tick = () => (
  <svg viewBox="0 0 12 12" aria-hidden="true">
    <path d="M2.4 6.4 5 8.9l4.7-5.6" />
  </svg>
);

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Some of what it stands for is chosen, and some is not. */
  partly?: boolean;
  label: string;
  help?: string;
  /** The label is only read aloud, for a tick in a row of a table. */
  hideLabel?: boolean;
}

export function Checkbox({ checked, onChange, partly, label, help, hideLabel }: CheckboxProps) {
  const id = useId();
  const box = (
    <BaseCheckbox.Root
      id={id}
      checked={checked}
      indeterminate={partly}
      onCheckedChange={(next) => onChange(next)}
      aria-label={hideLabel ? label : undefined}
      aria-labelledby={hideLabel ? undefined : `${id}-name`}
      className="ledger-tick"
    >
      <BaseCheckbox.Indicator keepMounted className="ledger-tick-mark">
        {partly ? <Minus aria-hidden /> : <Tick />}
      </BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
  );
  if (hideLabel) return box;
  return (
    <label className="ledger-choice" htmlFor={id}>
      {box}
      <span>
        <span id={`${id}-name`}>{label}</span>
        {help && <small>{help}</small>}
      </span>
    </label>
  );
}

export interface RadioGroupProps {
  options: { value: string; label: string; help?: string }[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
}

/** One of a few, where each needs a sentence. Without sentences there is SegmentedControl. */
export function RadioGroup({ options, value, onChange, label }: RadioGroupProps) {
  const id = useId();
  const required = useRequired();
  return (
    <BaseRadioGroup
      required={required}
      // The browser takes choices without a common name for several questions.
      name={required ? id : undefined}
      value={value}
      onValueChange={(next) => onChange(String(next))}
      {...ownName(label)}
      className="ledger-choices"
    >
      {options.map((option) => (
        // biome-ignore lint/a11y/noLabelWithoutControl: the button is in the label. It needs no id, because a Field gives all buttons of a group its own.
        <label key={option.value} className="ledger-choice">
          <Radio.Root
            value={option.value}
            aria-labelledby={`${id}-${option.value}-name`}
            className="ledger-tick"
            data-round
          >
            <Radio.Indicator keepMounted className="ledger-tick-mark" />
          </Radio.Root>
          <span>
            <span id={`${id}-${option.value}-name`}>{option.label}</span>
            {option.help && <small>{option.help}</small>}
          </span>
        </label>
      ))}
    </BaseRadioGroup>
  );
}

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  help?: ReactNode;
}

/** On or off, and it takes effect with the page's other settings. */
export function Switch({ checked, onChange, label, help }: SwitchProps) {
  const id = useId();
  return (
    <label className="ledger-choice" htmlFor={id}>
      <BaseSwitch.Root
        id={id}
        checked={checked}
        onCheckedChange={(next) => onChange(next)}
        aria-labelledby={`${id}-name`}
        className="ledger-switch"
      >
        <BaseSwitch.Thumb className="ledger-switch-thumb" />
      </BaseSwitch.Root>
      <span>
        <span id={`${id}-name`}>{label}</span>
        {help && <small>{help}</small>}
      </span>
    </label>
  );
}

export interface SegmentedControlProps {
  options: { value: string; label: string; icon?: LucideIcon; iconOnly?: boolean }[];
  value: string;
  onChange: (value: string) => void;
  label: string;
  small?: boolean;
}

/** One of up to five short words, side by side. The mark behind the chosen one slides to the next. */
export function SegmentedControl({
  options,
  value,
  onChange,
  label,
  small,
}: SegmentedControlProps) {
  const id = useId();
  const required = useRequired();
  return (
    <Glide
      className="ledger-segments"
      data-small={small || undefined}
      render={
        <BaseRadioGroup
          required={required}
          // The browser takes choices without a common name for several questions.
          name={required ? id : undefined}
          value={value}
          onValueChange={(next) => onChange(String(next))}
          {...ownName(label)}
        />
      }
    >
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          className="ledger-segment"
          aria-label={option.iconOnly ? option.label : undefined}
          aria-labelledby={option.iconOnly ? undefined : `${id}-${option.value}`}
        >
          {option.icon && <option.icon className="ledger-icon" aria-hidden />}
          {!option.iconOnly && <span id={`${id}-${option.value}`}>{option.label}</span>}
        </Radio.Root>
      ))}
    </Glide>
  );
}

export interface SliderProps {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  /** The value in words, such as "25 knots". */
  words: (value: number) => string;
  label?: string;
}

export function Slider({ value, onChange, min, max, step = 1, words, label }: SliderProps) {
  return (
    <BaseSlider.Root
      value={value}
      onValueChange={(next) => onChange(Array.isArray(next) ? (next[0] ?? min) : (next as number))}
      min={min}
      max={max}
      step={step}
      thumbAlignment="edge"
      className="ledger-slider"
    >
      <BaseSlider.Control className="ledger-slider-control">
        <BaseSlider.Track className="ledger-slider-track">
          <BaseSlider.Indicator className="ledger-slider-fill" />
          <BaseSlider.Thumb
            className="ledger-slider-thumb"
            aria-label={label}
            getAriaValueText={(_, now) => words(now)}
          />
        </BaseSlider.Track>
      </BaseSlider.Control>
      <output className="ledger-digits">{words(value)}</output>
    </BaseSlider.Root>
  );
}
