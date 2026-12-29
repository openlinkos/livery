import { Field as BaseField } from "@base-ui/react/field";
import { Popover } from "@base-ui/react/popover";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { DayPicker, getDefaultClassNames } from "react-day-picker";
import { StandIn } from "../lib/required";

export interface DateFieldProps {
  value: Date | null;
  onChange: (value: Date) => void;
  /** Writes a day the way the application does. */
  write: (value: Date) => string;
  placeholder: string;
  /** The day that counts as today. */
  today?: Date;
  /** The first day that can be chosen. */
  from?: Date;
  /** The language of the calendar, of its buttons and of the names of its days, such as `enGB` or `zhCN` of `react-day-picker/locale`. */
  locale: ComponentProps<typeof DayPicker>["locale"];
}

const names = getDefaultClassNames();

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
          // The day in the button is part of its name, after the name of the field.
          <Popover.Trigger
            {...(props as object)}
            aria-labelledby={`${props["aria-labelledby"] ?? ""} ${props.id ?? ""}`.trim()}
            className="ledger-input ledger-select"
          >
            {value ? (
              <span>{write(value)}</span>
            ) : (
              <span className="ledger-placeholder">{placeholder}</span>
            )}
            <CalendarDays className="ledger-icon" aria-hidden />
          </Popover.Trigger>
        )}
      />
      <StandIn filled={value !== null} />
      <Popover.Portal>
        <Popover.Positioner className="ledger-layer" align="start" sideOffset={4}>
          <Popover.Popup aria-label={placeholder} className="ledger-popover ledger-calendar">
            <DayPicker
              mode="single"
              // A press on the chosen day chooses it again, and the calendar closes.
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
                    <ChevronLeft className="ledger-icon" />
                  ) : (
                    <ChevronRight className="ledger-icon" />
                  ),
              }}
            />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
