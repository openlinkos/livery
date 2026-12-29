import { Field as Base } from "@base-ui/react/field";
import { Input } from "@base-ui/react/input";
import { NumberField as BaseNumber } from "@base-ui/react/number-field";
import { OTPField } from "@base-ui/react/otp-field";
import { PasswordFieldPreview as BasePassword } from "@base-ui/react/password-field";
import {
  EyeClosedIcon,
  EyeIcon,
  MagnifyingGlassIcon,
  MinusIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import { type ComponentProps, type ReactNode, type Ref, useEffect, useRef, useState } from "react";
import { join } from "../lib/join";
import { ownName } from "../lib/name";
import { emptyIn, goToFirst, isEmpty, Required, useRequired } from "../lib/required";
import { Kbd } from "./kbd";

export interface FieldProps {
  /** The name of the field. It stands over the control. */
  label: string;
  /** What the person has to know before filling it in. */
  help?: ReactNode;
  /** What is wrong, as a sentence that says what to do. The field then takes the plane of a thing that is wrong. */
  error?: ReactNode;
  /** The control is a group or a button, so that a press on the name does nothing. */
  group?: boolean;
  /** The name is read aloud and not shown, because the row of a settings page names the field. */
  hideLabel?: boolean;
  /**
   * The field has to be filled in. This is the sentence that it says when the form is sent without it, such as "Enter
   * a name.", and the form does not go off then. Every control of a style knows it from here, so `required` on the
   * control itself is not needed.
   */
  required?: string | false;
  className?: string;
  /** One control. Where there are two, each has a name of its own: its `aria-label` or its `label`. */
  children: ReactNode;
}

/** A control with its name over it, and under it the help or what is wrong. */
export function Field({
  label,
  help,
  error,
  required,
  group,
  hideLabel,
  className,
  children,
}: FieldProps) {
  const root = useRef<HTMLDivElement>(null);
  const [missing, setMissing] = useState(false);
  // A new value draws the field anew, whatever its control is made of.
  useEffect(() => {
    if (missing && emptyIn(root.current).length === 0) setMissing(false);
  });
  const wrong = error || (missing && required);
  return (
    <Base.Root
      ref={root}
      invalid={wrong ? true : undefined}
      className={join("docket-field", className)}
      data-required={required ? "" : undefined}
      onInvalid={(event) => {
        const control = event.target as HTMLInputElement;
        if (!required || !isEmpty(control)) return;
        // The browser would say it in its own words.
        event.preventDefault();
        setMissing(true);
        goToFirst(control);
      }}
    >
      <Base.Label
        className={hideLabel ? "docket-unseen" : "docket-field-name"}
        {...(group ? { nativeLabel: false, render: <span /> } : {})}
      >
        {label}
      </Base.Label>
      <Required value={Boolean(required)}>{children}</Required>
      {wrong ? (
        <Base.Error match className="docket-field-wrong">
          {wrong}
        </Base.Error>
      ) : (
        help && <Base.Description className="docket-field-help">{help}</Base.Description>
      )}
    </Base.Root>
  );
}

type NativeInput = Omit<
  ComponentProps<"input">,
  "value" | "defaultValue" | "onChange" | "size" | "className" | "color" | "style"
>;

export interface TextFieldProps extends NativeInput {
  value: string;
  onChange: (value: string) => void;
  /** For a code or an address, which is read letter by letter. */
  code?: boolean;
  /** As large as the name of a matter, for the field that gives a new one its name. */
  matter?: boolean;
}

export function TextField({ value, onChange, code, matter, ...rest }: TextFieldProps) {
  const required = useRequired() || rest.required;
  return (
    <Input
      {...ownName(rest["aria-label"])}
      {...rest}
      required={required}
      value={value}
      onValueChange={(next) => onChange(String(next))}
      className="docket-input"
      data-code={code || undefined}
      data-matter={matter || undefined}
    />
  );
}

export interface TextAreaProps {
  value: string;
  onChange: (value: string) => void;
  /** Its height when it is empty. It grows with the text. */
  rows?: number;
  placeholder?: string;
}

export function TextArea({ value, onChange, rows = 3, placeholder }: TextAreaProps) {
  return (
    <Base.Control
      required={useRequired()}
      value={value}
      onValueChange={(next) => onChange(String(next))}
      placeholder={placeholder}
      render={<textarea rows={rows} />}
      className="docket-input"
      data-many
    />
  );
}

export interface NumberFieldProps {
  value: number | null;
  onChange: (value: number | null) => void;
  min?: number;
  max?: number;
  /** How much one press on a button changes. */
  step?: number;
  /** Written before the number, such as the sign of a currency. */
  sign?: string;
  /** Written after the number, inside the field. */
  unit?: string;
  /** What the buttons for more and for less are called. */
  steps: { more: string; less: string };
}

/** A number between the button that takes away and the one that adds. */
export function NumberField({
  value,
  onChange,
  min,
  max,
  step = 1,
  sign,
  unit,
  steps,
}: NumberFieldProps) {
  return (
    <BaseNumber.Root
      required={useRequired()}
      value={value}
      onValueChange={(next) => onChange(next)}
      min={min}
      max={max}
      step={step}
    >
      <BaseNumber.Group className="docket-group" data-number>
        <BaseNumber.Decrement aria-label={steps.less} className="docket-group-button">
          <MinusIcon weight="bold" className="docket-icon" aria-hidden />
        </BaseNumber.Decrement>
        {sign && (
          <span className="docket-group-unit" data-before>
            {sign}
          </span>
        )}
        {/* The library would say "Number field" in English, whatever the language of the page is. */}
        <BaseNumber.Input aria-roledescription={undefined} className="docket-digits" />
        {unit && <span className="docket-group-unit">{unit}</span>}
        <BaseNumber.Increment aria-label={steps.more} className="docket-group-button">
          <PlusIcon weight="bold" className="docket-icon" aria-hidden />
        </BaseNumber.Increment>
      </BaseNumber.Group>
    </BaseNumber.Root>
  );
}

export interface PasswordFieldProps extends NativeInput {
  value: string;
  onChange: (value: string) => void;
  /** The name of the button that shows what was typed. */
  showLabel: string;
}

export function PasswordField({ value, onChange, showLabel, id, ...rest }: PasswordFieldProps) {
  const required = useRequired() || rest.required;
  return (
    <BasePassword.Root id={id}>
      <BasePassword.Group className="docket-group">
        <BasePassword.Input
          {...ownName(rest["aria-label"])}
          {...rest}
          required={required}
          value={value}
          onValueChange={(next) => onChange(String(next))}
        />
        <BasePassword.Toggle aria-label={showLabel} className="docket-group-button">
          <BasePassword.ToggleIndicator match="off">
            <EyeIcon weight="fill" className="docket-icon" aria-hidden />
          </BasePassword.ToggleIndicator>
          <BasePassword.ToggleIndicator match="on">
            <EyeClosedIcon weight="bold" className="docket-icon" aria-hidden />
          </BasePassword.ToggleIndicator>
        </BasePassword.Toggle>
      </BasePassword.Group>
    </BasePassword.Root>
  );
}

export interface CodeFieldProps {
  /** How many digits the code has. */
  length?: number;
  value: string;
  onChange: (value: string) => void;
  /** Called when the last digit is there, also after a paste. */
  onComplete?: (value: string) => void;
  /** The name of one place, such as "Digit 3 of 6". */
  place: (index: number) => string;
}

export function CodeField({ length = 6, value, onChange, onComplete, place }: CodeFieldProps) {
  return (
    <OTPField.Root
      required={useRequired()}
      length={length}
      value={value}
      onValueChange={(next) => onChange(next)}
      onValueComplete={(next) => onComplete?.(next)}
      className="docket-code-field"
    >
      {Array.from({ length }, (_, index) => (
        // A place of the code is its number.
        <OTPField.Input
          key={index}
          className="docket-input docket-digits"
          aria-label={index ? place(index + 1) : undefined}
        />
      ))}
    </OTPField.Root>
  );
}

export interface SearchProps {
  /** What is searched, such as "Search experiments". It is the name, and stands in the empty field. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** The key that brings the focus here. A single character, such as "/", is listened for as well. */
  hint?: string;
  ref?: Ref<HTMLInputElement>;
}

export function Search({ label, value, onChange, hint, ref }: SearchProps) {
  const place = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (hint?.length !== 1) return;
    const press = (event: KeyboardEvent) => {
      if (event.key !== hint || event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as Element).closest?.("input, textarea, select, [role=dialog]")) return;
      event.preventDefault();
      place.current?.querySelector("input")?.focus();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [hint]);
  return (
    <div className="docket-group" data-search ref={place}>
      <MagnifyingGlassIcon weight="bold" className="docket-icon" aria-hidden />
      <input
        ref={ref}
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          if (value) onChange("");
          else event.currentTarget.blur();
        }}
      />
      {hint && !value && <Kbd>{hint}</Kbd>}
    </div>
  );
}
