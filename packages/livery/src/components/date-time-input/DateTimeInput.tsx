"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { Popover } from "@base-ui/react/popover";
import {
  type CalendarDate,
  type DateValue,
  fromAbsolute,
  toCalendarDate,
  toCalendarDateTime,
  toTime,
  toZoned,
} from "@internationalized/date";
import {
  type DateTimeInputProps,
  dateTimeInput,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import {
  type ClipboardEvent,
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { Calendar, I18nProvider } from "react-aria-components";
import { Month } from "../../dates/month.tsx";
import { Pieces } from "../../dates/pieces.tsx";
import {
  isWithin,
  readCopied,
  readDay,
  readLast,
  readMoment,
  writeValue,
  writeZone,
} from "../../dates/values.ts";
import {
  Apart,
  beside,
  firstSegment,
  HiddenInput,
  keepInside,
  nameOf,
  Trigger,
  useArrange,
  useClock,
  useControllable,
  useEmptied,
  useField,
  useLivery,
  useMessages,
  useTimeZone,
} from "../../foundation/index.ts";
import { Button } from "../button/Button.tsx";
import { IconButton } from "../icon-button/IconButton.tsx";

export function DateTimeInput(props: DateTimeInputProps) {
  const { label, name, disabled, value: given, defaultValue, clearable = false } = props;
  const { required } = useField("DateTimeInput", label);
  const emptied = useEmptied<string>("DateTimeInput", { ...props, clearable });
  const [value, setValue] = useControllable<string | null>(
    emptied.value,
    defaultValue ?? null,
    emptied.change,
  );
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
          onBlur={emptied.onBlur}
          onReset={() => given === undefined && setValue(defaultValue ?? null)}
        />
      )}
    />
  );
}

function Frame({
  input,
  value: text,
  onChange,
  onBlur,
  onReset,
  ...props
}: Omit<DateTimeInputProps, "value" | "onChange"> & {
  readonly input: ComponentProps<"input">;
  readonly value: string | null;
  readonly onChange: (value: string | null) => void;
  readonly onBlur: (event: FocusEvent<HTMLElement>) => void;
  readonly onReset: () => void;
}) {
  const { type, disabled, readOnly, clearable, ref, ...limits } = withDefaults(
    dateTimeInput,
    props,
  );
  const field = useField("DateTimeInput", props.label);
  const { locale } = useLivery();
  const zone = useTimeZone();
  const arrange = useArrange(dateTimeInput);
  const root = useRef<HTMLDivElement>(null);
  const zoneId = useId();
  const [open, setOpen] = useState(false);
  /** Where the focus goes from the calendar, when that is not its button. */
  const next = useRef<HTMLElement | null>(null);

  const isDay = type === "day";
  const read = isDay ? readDay : readMoment;
  const value = useMemo(() => read(text, zone), [read, text, zone]);
  const min = useMemo(() => read(limits.min, zone), [read, limits.min, zone]);
  const last = isDay ? readDay : readLast;
  const max = useMemo(() => last(limits.max, zone), [last, limits.max, zone]);
  const invalid = field.invalid || (value !== null && !isWithin(value, min, max));
  // Of what nothing is known the day is today, and the time the beginning of a day.
  const clock = useClock();
  const start = toCalendarDate(fromAbsolute(clock.read(), zone));
  const placeholder = isDay ? start : toZoned(toCalendarDateTime(start), zone);
  const describedBy = [input["aria-describedby"], isDay ? undefined : zoneId].filter(Boolean);

  // The pieces change with the language, so the first one is looked up each time.
  useImperativeHandle(ref, () => firstSegment(root) as HTMLSpanElement);

  const pressFrame = (event: PointerEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    firstSegment(root)?.focus();
  };
  /** A day that is copied into a moment leaves the time as it is. */
  const paste = (event: ClipboardEvent<HTMLElement>) => {
    const text = event.clipboardData.getData("text");
    const copied = disabled || readOnly ? null : readCopied(text, zone);
    if (!copied) return;
    event.preventDefault();
    event.stopPropagation();
    if (isDay) onChange(writeValue(toCalendarDate(copied)));
    else if (!text.includes(":") && value && "hour" in value) {
      onChange(writeValue(value.set({ year: copied.year, month: copied.month, day: copied.day })));
    } else onChange(writeValue(copied));
  };
  const openByKey = (event: KeyboardEvent<HTMLElement>) => {
    if (!event.altKey || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
    // React Aria must not take it as one more or one less.
    event.preventDefault();
    event.stopPropagation();
    if (disabled || readOnly) return;
    next.current = event.target as HTMLElement;
    setOpen(true);
  };
  return (
    <I18nProvider locale={locale}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: hears when the focus leaves what is inside */}
      <div
        ref={root}
        onPointerDown={pressFrame}
        onKeyDownCapture={openByKey}
        onPasteCapture={paste}
        onBlur={onBlur}
        {...rootAttributes(dateTimeInput, {
          type,
          disabled,
          readonly: readOnly,
          required: field.required,
          invalid,
          open,
        })}
      >
        {arrange("root", {
          control: (
            <Pieces
              value={value}
              onChange={(next) => onChange(writeValue(next))}
              zone={zone}
              values={{
                granularity: isDay ? "day" : "minute",
                placeholderValue: isDay ? start : toCalendarDateTime(start),
                isDisabled: disabled,
                isReadOnly: readOnly,
                isRequired: field.required,
                isInvalid: invalid,
                ...nameOf(input),
                ...(describedBy.length > 0 && { "aria-describedby": describedBy.join(" ") }),
              }}
              attributes={partAttributes(dateTimeInput, "control")}
              pieceAttributes={(empty) => partAttributes(dateTimeInput, "segment", { empty })}
              after={
                !isDay && (
                  <span {...partAttributes(dateTimeInput, "zone")} id={zoneId}>
                    {writeZone((value ?? placeholder).toDate(zone).getTime(), locale, zone)}
                  </span>
                )
              }
            />
          ),
          button: !readOnly && (
            <CalendarButton
              value={value}
              min={min}
              max={max}
              zone={zone}
              isDay={isDay}
              disabled={disabled}
              clears={clearable && !field.required && value !== null}
              open={open}
              onOpenChange={setOpen}
              onTake={(next) => onChange(writeValue(next))}
              anchor={root}
              next={next}
            />
          ),
        })}
        <HiddenInput
          input={input}
          value={text ?? ""}
          root={root}
          onFocus={() => firstSegment(root)?.focus()}
          onReset={onReset}
        />
      </div>
    </I18nProvider>
  );
}

function CalendarButton({
  value,
  min,
  max,
  zone,
  isDay,
  disabled,
  clears,
  open,
  onOpenChange,
  onTake,
  anchor,
  next,
}: {
  readonly value: DateValue | null;
  readonly min: DateValue | null;
  readonly max: DateValue | null;
  readonly zone: string;
  readonly isDay: boolean;
  readonly disabled: boolean;
  /** It has a button that takes the value away. */
  readonly clears: boolean;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onTake: (value: DateValue | null) => void;
  readonly anchor: RefObject<HTMLElement | null>;
  readonly next: RefObject<HTMLElement | null>;
}) {
  const message = useMessages(dateTimeInput);
  const arrange = useArrange(dateTimeInput);

  const take = (taken: DateValue | null) => {
    onTake(taken);
    onOpenChange(false);
  };
  const pick = (day: CalendarDate) => {
    // After a day comes its time.
    const hour = anchor.current?.querySelector<HTMLElement>('[data-type="hour"]');
    if (hour) next.current = hour;
    const time = value && "hour" in value ? toTime(value) : undefined;
    take(isDay ? day : toZoned(toCalendarDateTime(day, time), zone));
  };
  const moment = fromAbsolute(useClock().read(), zone);
  const now = isDay ? toCalendarDate(moment) : moment;
  return (
    <Popover.Root
      open={open}
      onOpenChange={(opened) => {
        if (opened) next.current = null;
        onOpenChange(opened);
      }}
    >
      <Popover.Trigger
        render={(trigger) => (
          <Trigger {...trigger}>
            <IconButton icon="calendar" label={message("open")} disabled={disabled} />
          </Trigger>
        )}
      />
      <Popover.Portal>
        <Popover.Positioner {...beside} anchor={anchor}>
          <Apart>
            <Popover.Popup
              {...partAttributes(dateTimeInput, "popup")}
              {...keepInside}
              aria-label={message("open")}
              // The calendar takes the focus to its day.
              initialFocus={false}
              finalFocus={() => next.current ?? true}
            >
              {arrange("popup", {
                calendar: (
                  <Calendar
                    {...partAttributes(dateTimeInput, "calendar")}
                    autoFocus
                    value={value && toCalendarDate(value)}
                    onChange={pick}
                    minValue={min && toCalendarDate(min)}
                    maxValue={max && toCalendarDate(max)}
                  >
                    <Month definition={dateTimeInput} />
                  </Calendar>
                ),
                actions: (
                  <div {...partAttributes(dateTimeInput, "actions")}>
                    {arrange("actions", {
                      now: isWithin(now, min, max) && (
                        <Button emphasis="quiet" onPress={() => take(now)}>
                          {message(isDay ? "today" : "now")}
                        </Button>
                      ),
                      clear: clears && (
                        <Button emphasis="quiet" onPress={() => take(null)}>
                          {message("clear")}
                        </Button>
                      ),
                    })}
                  </div>
                ),
              })}
            </Popover.Popup>
          </Apart>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
