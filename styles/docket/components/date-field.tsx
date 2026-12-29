import { Field as BaseField } from "@base-ui/react/field";
import { Popover } from "@base-ui/react/popover";
import { CalendarDotsIcon, CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { type ComponentProps, useState } from "react";
import { DayPicker, getDefaultClassNames } from "react-day-picker";
import { StandIn } from "../lib/required";

export interface DateFieldProps {
  value: Date | null;
  onChange: (value: Date) => void;
  /** Writes a day the way the application writes days. */
  write: (value: Date) => string;
  /** Shown while no day is chosen, and the name of the calendar. */
  placeholder: string;
  /** The day that counts as today. */
  today?: Date;
  /** The first day that can be chosen. */
  from?: Date;
  /** The language of the calendar, of its buttons and of the names of its days, such as `enGB` or `zhCN` of `react-day-picker/locale`. */
  locale: ComponentProps<typeof DayPicker>["locale"];
}

const names = getDefaultClassNames();

/** A day, chosen in a calendar that opens at the field. */
export function DateField({
  value,
  onChange,
  write,
  placeholder,
  today,
  from,
  locale,
}: DateFieldProps) {
  const [open, setOpen] = useState(false);
  // It opens where the first day is that can be chosen.
  const begin = from && (!today || from > today) ? from : today;
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <BaseField.Control
        render={(props) => (
          // The chosen day is read after the name of the field.
          <Popover.Trigger
            {...(props as object)}
            aria-labelledby={`${props["aria-labelledby"] ?? ""} ${props.id ?? ""}`.trim()}
            className="docket-input docket-select"
          >
            <span data-empty={!value || undefined}>{value ? write(value) : placeholder}</span>
            <CalendarDotsIcon weight="fill" className="docket-icon" aria-hidden />
          </Popover.Trigger>
        )}
      />
      <StandIn filled={value !== null} />
      <Popover.Portal>
        <Popover.Positioner className="docket-layer" align="start" sideOffset={6}>
          <Popover.Popup
            aria-label={placeholder}
            className="docket-popover docket-calendar"
            data-plane="over"
          >
            <DayPicker
              mode="single"
              // Without this a press on the chosen day would take it away, and the calendar would stay open.
              required
              selected={value ?? undefined}
              defaultMonth={value ?? begin}
              locale={locale}
              today={today}
              disabled={from && { before: from }}
              weekStartsOn={1}
              timeZone="UTC"
              autoFocus
              showOutsideDays
              onSelect={(day) => {
                onChange(day);
                setOpen(false);
              }}
              classNames={{ root: names.root }}
              components={{
                Chevron: ({ orientation }) =>
                  orientation === "left" ? (
                    <CaretLeftIcon weight="fill" className="docket-icon" />
                  ) : (
                    <CaretRightIcon weight="fill" className="docket-icon" />
                  ),
              }}
            />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
