"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { Popover } from "@base-ui/react/popover";
import { fromAbsolute, type ZonedDateTime } from "@internationalized/date";
import {
  partAttributes,
  rootAttributes,
  type TimeRangeInputProps,
  timeRangeInput,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import {
  type ComponentProps,
  type KeyboardEvent,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { I18nProvider } from "react-aria-components";
import { readLength, readRange, writeLength, writeRange } from "../../dates/ranges.ts";
import { readEnd, readMoment } from "../../dates/values.ts";
import {
  Apart,
  beside,
  HiddenInput,
  keepInside,
  nameOf,
  useArrange,
  useClock,
  useControllable,
  useField,
  useLivery,
  useMessages,
  useTimeZone,
} from "../../foundation/index.ts";
import { Icon } from "../icon/Icon.tsx";
import { Choices } from "./Choices.tsx";
import { OwnRange } from "./OwnRange.tsx";

const usualChoices = ["PT1H", "PT24H", "P7D", "P30D"];

export function TimeRangeInput(props: TimeRangeInputProps) {
  const { label, name, disabled, value: given, defaultValue } = props;
  // Only a `clearable` one can be cleared, so `null` comes when the project expects it.
  const give = props.onValueChange as ((value: string | null) => void) | undefined;
  const { required } = useField("TimeRangeInput", label);
  const [value, setValue] = useControllable<string | null>(given, defaultValue ?? null, give);
  return (
    <BaseField.Control
      aria-label={label}
      value={value ?? ""}
      name={name}
      required={required}
      disabled={disabled ?? false}
      render={(input) => (
        <Frame
          {...props}
          input={input}
          value={value}
          onChange={setValue}
          onReset={() => given === undefined && setValue(defaultValue ?? null)}
        />
      )}
    />
  );
}

function Frame({
  input,
  value,
  onChange,
  onReset,
  ...props
}: Omit<TimeRangeInputProps, "value" | "onChange"> & {
  readonly input: ComponentProps<"input">;
  readonly value: string | null;
  readonly onChange: (value: string | null) => void;
  readonly onReset: () => void;
}) {
  const { disabled, readOnly, clearable, placeholder, ref } = withDefaults(timeRangeInput, props);
  const { required, invalid } = useField("TimeRangeInput", props.label);
  const { locale } = useLivery();
  const zone = useTimeZone();
  const clock = useClock();
  const message = useMessages(timeRangeInput);
  const arrange = useArrange(timeRangeInput);
  const root = useRef<HTMLDivElement>(null);
  const control = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  /** The moment at which it was opened, up to which a length is counted while it is open. */
  const [opened, setOpened] = useState<ZonedDateTime | null>(null);
  const open = opened !== null && !disabled && !readOnly;

  const choices = props.choices ?? usualChoices;
  const min = useMemo(() => readMoment(props.min, zone), [props.min, zone]);
  const max = useMemo(() => readEnd(props.max, zone), [props.max, zone]);
  const text = useMemo(() => {
    const length = value && readLength(value);
    if (length) return message("last", { duration: writeLength(length, locale) });
    const range = readRange(value, zone, fromAbsolute(clock.read(), zone));
    return range && writeRange(range, locale, zone);
  }, [value, zone, locale, message, clock.read]);

  useImperativeHandle(ref, () => control.current as HTMLButtonElement);

  const setOpen = (next: boolean) => setOpened(next ? fromAbsolute(clock.read(), zone) : null);
  const take = (next: string | null) => {
    if (next !== value) onChange(next);
    setOpen(false);
  };
  const openByKey = (event: KeyboardEvent) => {
    if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
    event.preventDefault();
    setOpen(true);
  };
  /** The choice that is the value, a range of one's own, or whatever comes first. */
  const first = () => {
    const find = (selector: string) => popup.current?.querySelector<HTMLElement>(selector);
    const piece = '[role="spinbutton"]';
    return (
      find('[aria-pressed="true"]') ??
      (text && value?.includes("/") ? find(piece) : find("[aria-pressed]")) ??
      find(piece) ??
      true
    );
  };
  return (
    <I18nProvider locale={locale}>
      <div
        ref={root}
        {...rootAttributes(timeRangeInput, {
          disabled,
          readonly: readOnly,
          required,
          invalid,
          open,
        })}
      >
        <Popover.Root open={open} onOpenChange={setOpen}>
          <Popover.Trigger
            ref={control}
            disabled={disabled}
            // The role of what has a value and opens something to choose it. A button has no value,
            // and cannot be required, wrong or read-only.
            role="combobox"
            {...nameOf(input)}
            aria-describedby={input["aria-describedby"]}
            aria-invalid={invalid || undefined}
            aria-required={required || undefined}
            aria-readonly={readOnly || undefined}
            onKeyDown={openByKey}
            {...partAttributes(timeRangeInput, "control")}
          >
            {arrange("control", {
              value: text ? (
                <span {...partAttributes(timeRangeInput, "value")} suppressHydrationWarning>
                  {text}
                </span>
              ) : (
                <span {...partAttributes(timeRangeInput, "placeholder")}>
                  {placeholder ?? message("choose")}
                </span>
              ),
              icon: (
                <span {...partAttributes(timeRangeInput, "icon")}>
                  <Icon name="calendar" />
                </span>
              ),
            })}
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner {...beside} anchor={root}>
              <Apart>
                <Popover.Popup
                  ref={popup}
                  {...partAttributes(timeRangeInput, "popup")}
                  {...keepInside}
                  aria-label={message("popup")}
                  initialFocus={first}
                >
                  {opened &&
                    arrange("popup", {
                      choices: choices.length > 0 && (
                        <Choices choices={choices} value={value} onTake={take} />
                      ),
                      own: (
                        <OwnRange
                          range={readRange(value, zone, opened)}
                          min={min}
                          max={max}
                          zone={zone}
                          clears={clearable && !required && value !== null}
                          onTake={take}
                        />
                      ),
                    })}
                </Popover.Popup>
              </Apart>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
        <HiddenInput
          input={input}
          value={value ?? ""}
          root={root}
          onFocus={() => control.current?.focus()}
          onReset={onReset}
        />
      </div>
    </I18nProvider>
  );
}
