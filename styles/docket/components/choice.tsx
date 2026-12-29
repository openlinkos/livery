import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { Slider as BaseSlider } from "@base-ui/react/slider";
import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { CheckIcon, type Icon, MinusIcon } from "@phosphor-icons/react";
import { type ReactNode, useId } from "react";
import { ownName } from "../lib/name";
import { useRequired } from "../lib/required";

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Some of what it stands for is ticked, and some is not. */
  partly?: boolean;
  label: string;
  /** A sentence under the label. */
  help?: string;
  /** The label is only read aloud, for a tick in a row of a list. */
  hideLabel?: boolean;
}

/** Yes or no. It is the one square thing that is pressed, because a round one means one of several. */
export function Checkbox({ checked, onChange, partly, label, help, hideLabel }: CheckboxProps) {
  const id = useId();
  const Sign = partly ? MinusIcon : CheckIcon;
  const box = (
    <BaseCheckbox.Root
      id={id}
      checked={checked}
      indeterminate={partly}
      onCheckedChange={(next) => onChange(next)}
      aria-label={hideLabel ? label : undefined}
      aria-labelledby={hideLabel ? undefined : `${id}-name`}
      className="docket-tick"
    >
      <BaseCheckbox.Indicator keepMounted className="docket-tick-sign">
        <Sign weight="bold" aria-hidden />
      </BaseCheckbox.Indicator>
    </BaseCheckbox.Root>
  );
  if (hideLabel) return box;
  return (
    <label className="docket-choice" htmlFor={id}>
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
  /** What is chosen, when no field names it or when the field has two controls. */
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
      className="docket-choices"
    >
      {options.map((option) => (
        // biome-ignore lint/a11y/noLabelWithoutControl: the button is in the label. It has no id, because inside a Field every button gets that of the field.
        <label key={option.value} className="docket-choice">
          <Radio.Root
            value={option.value}
            aria-labelledby={`${id}-${option.value}-name`}
            className="docket-tick"
            data-round
          >
            <Radio.Indicator keepMounted className="docket-tick-sign" />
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
  /** A sentence under the label. */
  help?: ReactNode;
}

/** On or off. It counts from the next save, like everything on its page. */
export function Switch({ checked, onChange, label, help }: SwitchProps) {
  const id = useId();
  return (
    <label className="docket-choice" data-end htmlFor={id}>
      <span>
        <span id={`${id}-name`}>{label}</span>
        {help && <small>{help}</small>}
      </span>
      <BaseSwitch.Root
        id={id}
        checked={checked}
        onCheckedChange={(next) => onChange(next)}
        aria-labelledby={`${id}-name`}
        className="docket-switch"
      >
        <BaseSwitch.Thumb className="docket-switch-knob" />
      </BaseSwitch.Root>
    </label>
  );
}

export interface SegmentedControlProps {
  /** Two to five of one or two words each. */
  options: { value: string; label: string; icon?: Icon; iconOnly?: boolean }[];
  value: string;
  onChange: (value: string) => void;
  /** What is chosen, for a screen reader. */
  label: string;
  /** The height for a row, a head or a menu. */
  small?: boolean;
}

/** One of a few views or values, all of them in sight. The chosen one fills up. */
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
    <BaseRadioGroup
      required={required}
      // The browser takes choices without a common name for several questions.
      name={required ? id : undefined}
      value={value}
      onValueChange={(next) => onChange(String(next))}
      {...ownName(label)}
      className="docket-segments"
      data-small={small || undefined}
    >
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          className="docket-segment"
          aria-label={option.iconOnly ? option.label : undefined}
          aria-labelledby={option.iconOnly ? undefined : `${id}-${option.value}`}
        >
          {option.icon && <option.icon weight="fill" className="docket-icon" aria-hidden />}
          {!option.iconOnly && <span id={`${id}-${option.value}`}>{option.label}</span>}
        </Radio.Root>
      ))}
    </BaseRadioGroup>
  );
}

export interface SliderProps {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  /** The value in words, such as "25 knots". It stands beside the scale as a large number. */
  words: (value: number) => string;
  /** The name, when no field gives it one. */
  label?: string;
}

/** A value on a scale, where its place matters more than the exact number. */
export function Slider({ value, onChange, min, max, step = 1, words, label }: SliderProps) {
  return (
    <BaseSlider.Root
      value={value}
      onValueChange={(next) => onChange(Array.isArray(next) ? (next[0] ?? min) : (next as number))}
      min={min}
      max={max}
      step={step}
      thumbAlignment="edge"
      className="docket-slider"
    >
      <output>{words(value)}</output>
      <BaseSlider.Control className="docket-slider-control">
        <BaseSlider.Track className="docket-slider-track">
          <BaseSlider.Indicator className="docket-slider-fill" />
          <BaseSlider.Thumb
            className="docket-slider-knob"
            aria-label={label}
            getAriaValueText={(_, now) => words(now)}
          />
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
}
