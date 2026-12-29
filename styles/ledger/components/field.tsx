import { Field as Base } from "@base-ui/react/field";
import { Input } from "@base-ui/react/input";
import { NumberField as BaseNumber } from "@base-ui/react/number-field";
import { OTPField } from "@base-ui/react/otp-field";
import { PasswordFieldPreview as BasePassword } from "@base-ui/react/password-field";
import { ChevronDown, ChevronUp, Eye, EyeOff, Search as SearchIcon } from "lucide-react";
import { type ComponentProps, type ReactNode, type Ref, useEffect, useRef, useState } from "react";
import { join } from "../lib/join";
import { ownName } from "../lib/name";
import { emptyIn, goToFirst, isEmpty, Required, useRequired } from "../lib/required";
import { Kbd } from "./kbd";

export interface FieldProps {
  label: string;
  help?: ReactNode;
  /** What is wrong, as a sentence that says what to do. */
  error?: ReactNode;
  /** The control is a group or a button, and its label only names it. */
  group?: boolean;
  /** The label is read aloud and not shown, because what stands around the field names it. */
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

/** A control with its name over it, and help or what is wrong under it. */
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
      className={join("ledger-field", className)}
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
        className={join("ledger-field-label", hideLabel && "ledger-unseen")}
        {...(group ? { nativeLabel: false, render: <span /> } : {})}
      >
        {label}
      </Base.Label>
      <div className="ledger-field-control">
        <Required value={Boolean(required)}>{children}</Required>
      </div>
      {wrong ? (
        <Base.Error match className="ledger-field-error">
          {wrong}
        </Base.Error>
      ) : (
        help && <Base.Description className="ledger-field-help">{help}</Base.Description>
      )}
    </Base.Root>
  );
}

type NativeInput = Omit<
  ComponentProps<"input">,
  "value" | "defaultValue" | "onChange" | "size" | "className" | "color"
>;

export interface TextFieldProps extends NativeInput {
  value: string;
  onChange: (value: string) => void;
  /** For codes, addresses and anything read letter by letter. */
  code?: boolean;
  className?: string;
}

export function TextField({ value, onChange, code, className, ...rest }: TextFieldProps) {
  const required = useRequired() || rest.required;
  return (
    <Input
      {...ownName(rest["aria-label"])}
      {...rest}
      required={required}
      value={value}
      onValueChange={(next) => onChange(String(next))}
      className={join("ledger-input", className)}
      data-code={code || undefined}
    />
  );
}

export interface TextAreaProps {
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  placeholder?: string;
}

/** It grows with what is written in it. */
export function TextArea({ value, onChange, rows = 3, placeholder }: TextAreaProps) {
  return (
    <Base.Control
      required={useRequired()}
      value={value}
      onValueChange={(next) => onChange(String(next))}
      placeholder={placeholder}
      render={<textarea rows={rows} />}
      className="ledger-input ledger-textarea"
    />
  );
}

export interface NumberFieldProps {
  value: number | null;
  onChange: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Written before the number, such as the sign of a currency. */
  sign?: string;
  /** Written after the number, inside the field. */
  unit?: string;
  /** What the buttons for more and for less are called. */
  steps: { more: string; less: string };
}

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
      className="ledger-number"
    >
      <BaseNumber.Group className="ledger-input-group">
        {sign && <span className="ledger-input-sign">{sign}</span>}
        {/* The library would say "Number field" in English, whatever the language of the page is. */}
        <BaseNumber.Input
          aria-roledescription={undefined}
          className="ledger-input-bare ledger-digits"
        />
        {unit && <span className="ledger-input-unit">{unit}</span>}
        <span className="ledger-number-steps">
          <BaseNumber.Increment aria-label={steps.more} className="ledger-number-step">
            <ChevronUp aria-hidden />
          </BaseNumber.Increment>
          <BaseNumber.Decrement aria-label={steps.less} className="ledger-number-step">
            <ChevronDown aria-hidden />
          </BaseNumber.Decrement>
        </span>
      </BaseNumber.Group>
    </BaseNumber.Root>
  );
}

export interface PasswordFieldProps extends NativeInput {
  value: string;
  onChange: (value: string) => void;
  showLabel: string;
}

export function PasswordField({ value, onChange, showLabel, id, ...rest }: PasswordFieldProps) {
  const required = useRequired() || rest.required;
  return (
    <BasePassword.Root id={id}>
      <BasePassword.Group className="ledger-input-group">
        <BasePassword.Input
          {...ownName(rest["aria-label"])}
          {...rest}
          required={required}
          value={value}
          onValueChange={(next) => onChange(String(next))}
          className="ledger-input-bare"
        />
        <BasePassword.Toggle aria-label={showLabel} className="ledger-icon-button">
          <BasePassword.ToggleIndicator match="off">
            <Eye className="ledger-icon" aria-hidden />
          </BasePassword.ToggleIndicator>
          <BasePassword.ToggleIndicator match="on">
            <EyeOff className="ledger-icon" aria-hidden />
          </BasePassword.ToggleIndicator>
        </BasePassword.Toggle>
      </BasePassword.Group>
    </BasePassword.Root>
  );
}

export interface CodeFieldProps {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  /** Called when the last character is entered or a whole code is pasted. */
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
      className="ledger-code-field"
    >
      {Array.from({ length }, (_, index) => (
        // A place of the code is its number.
        <OTPField.Input
          key={index}
          className="ledger-input ledger-digits"
          aria-label={index ? place(index + 1) : undefined}
        />
      ))}
    </OTPField.Root>
  );
}

export interface SearchProps {
  /** What is searched, such as "Search experiments". It is the placeholder and the name. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** The key that brings the focus here. */
  hint?: string;
  ref?: Ref<HTMLInputElement>;
}

export function Search({ label, value, onChange, hint, ref }: SearchProps) {
  return (
    <div className="ledger-search">
      <SearchIcon className="ledger-icon" aria-hidden />
      <input
        ref={ref}
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          if (value) {
            onChange("");
            // A dialog around the search does not hear of it.
            event.stopPropagation();
          } else event.currentTarget.blur();
        }}
      />
      {hint && !value && <Kbd>{hint}</Kbd>}
    </div>
  );
}
