import {
  type CalendarDate,
  type DateValue,
  fromAbsolute,
  Time,
  toCalendarDate,
  toCalendarDateTime,
  toZoned,
  type ZonedDateTime,
} from "@internationalized/date";
import { partAttributes, timeRangeInput } from "@openlinkos/livery-spec/runtime";
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import { RangeCalendar } from "react-aria-components";
import { dateFormat } from "../../dates/moments.ts";
import { Month } from "../../dates/month.tsx";
import { Pieces } from "../../dates/pieces.tsx";
import { fromLastMinute, type Range, toLastMinute } from "../../dates/ranges.ts";
import { writeMoment, writeZone } from "../../dates/values.ts";
import {
  isOfInputMethod,
  useArrange,
  useClock,
  useLivery,
  useMessages,
} from "../../foundation/index.ts";
import { Button } from "../button/Button.tsx";

type Bound = "from" | "to";

/**
 * A range of one's own: two ends to type, and a calendar in which both can be chosen. Nothing counts
 * before it is applied, so that a chart does not load for every digit of a year.
 */
export function OwnRange({
  range,
  min,
  max,
  zone,
  clears,
  onTake,
}: {
  /** The value when it was opened. */
  readonly range: Range | null;
  readonly min: ZonedDateTime | null;
  /** The first moment that is too late. */
  readonly max: ZonedDateTime | null;
  readonly zone: string;
  readonly clears: boolean;
  readonly onTake: (value: string | null) => void;
}) {
  const { locale } = useLivery();
  const message = useMessages(timeRangeInput);
  const arrange = useArrange(timeRangeInput);
  const [from, setFrom] = useState<ZonedDateTime | null>(range?.start ?? null);
  const [to, setTo] = useState<ZonedDateTime | null>(range ? toLastMinute(range.end) : null);
  const [problem, setProblem] = useState<{ bound: Bound; text: string } | null>(null);
  const bounds = useRef<Record<Bound, HTMLDivElement | null>>({ from: null, to: null });
  const errorId = useId();

  const change = (set: (value: ZonedDateTime | null) => void) => (value: DateValue | null) => {
    setProblem(null);
    set(value && toZoned(value, zone));
  };
  const choose = (days: { start: CalendarDate; end: CalendarDate }) => {
    const start = toZoned(toCalendarDateTime(days.start), zone);
    const end = toZoned(toCalendarDateTime(days.end, new Time(23, 59)), zone);
    setProblem(null);
    // The first and the last day of what is available may be there in part.
    setFrom(min && start.compare(min) < 0 ? min : start);
    setTo(max && end.compare(max) > 0 ? toLastMinute(max) : end);
  };

  const write = (moment: ZonedDateTime) =>
    dateFormat(locale, zone, { dateStyle: "medium", timeStyle: "short" }).format(moment.toDate());
  /** What is wrong with the two ends, or the value that they are. */
  const check = (): { bound: Bound; text: string } | string => {
    if (!from) return { bound: "from", text: message("incomplete") };
    if (!to) return { bound: "to", text: message("incomplete") };
    const end = fromLastMinute(to);
    if (end.compare(from) <= 0) return { bound: "to", text: message("order") };
    if (min && from.compare(min) < 0) {
      return { bound: "from", text: message("early", { min: write(min) }) };
    }
    if (max && end.compare(max) > 0) {
      return { bound: "to", text: message("late", { max: write(toLastMinute(max)) }) };
    }
    return [from, end]
      .map((moment) => writeMoment(moment.set({ second: 0, millisecond: 0 }).toDate().getTime()))
      .join("/");
  };
  const apply = () => {
    const checked = check();
    if (typeof checked === "string") return onTake(checked);
    setProblem(checked);
    // To the first piece that is missing, or to the first of the end that is wrong.
    const pieces =
      bounds.current[checked.bound]?.querySelectorAll<HTMLElement>('[role="spinbutton"]');
    const missing = [...(pieces ?? [])].find((piece) => piece.hasAttribute("data-empty"));
    (missing ?? pieces?.[0])?.focus();
  };

  const bound = (
    which: Bound,
    value: ZonedDateTime | null,
    set: (next: ZonedDateTime | null) => void,
  ) => (
    <BoundInput
      key={which}
      ref={(element) => {
        bounds.current[which] = element;
      }}
      label={message(which)}
      value={value}
      onChange={change(set)}
      onEnter={apply}
      zone={zone}
      time={which === "to" ? new Time(23, 59) : undefined}
      errorId={problem?.bound === which ? errorId : undefined}
    />
  );
  const isOrdered = from && to && from.compare(to) <= 0;
  return (
    // biome-ignore lint/a11y/useSemanticElements: A fieldset has a frame and a legend of its own.
    <div {...partAttributes(timeRangeInput, "own")} role="group" aria-label={message("own")}>
      {arrange("own", {
        from: bound("from", from, setFrom),
        to: bound("to", to, setTo),
        error: problem && (
          <p {...partAttributes(timeRangeInput, "error")} id={errorId} role="alert">
            {problem.text}
          </p>
        ),
        calendar: (
          <RangeCalendar
            {...partAttributes(timeRangeInput, "calendar")}
            value={isOrdered ? { start: toCalendarDate(from), end: toCalendarDate(to) } : null}
            onChange={choose}
            minValue={min && toCalendarDate(min)}
            maxValue={max && toCalendarDate(toLastMinute(max))}
          >
            <Month definition={timeRangeInput} />
          </RangeCalendar>
        ),
        actions: (
          <div {...partAttributes(timeRangeInput, "actions")}>
            {arrange("actions", {
              clear: clears && (
                <Button emphasis="quiet" onPress={() => onTake(null)}>
                  {message("clear")}
                </Button>
              ),
              apply: <Button onPress={apply}>{message("apply")}</Button>,
            })}
          </div>
        ),
      })}
    </div>
  );
}

function BoundInput({
  ref,
  label,
  value,
  onChange,
  onEnter,
  zone,
  time,
  errorId,
}: {
  readonly ref: (element: HTMLDivElement | null) => void;
  readonly label: ReactNode;
  readonly value: ZonedDateTime | null;
  readonly onChange: (value: DateValue | null) => void;
  readonly onEnter: () => void;
  readonly zone: string;
  /** The time that is counted from while none has been entered. The beginning of the day when left out. */
  readonly time: Time | undefined;
  /** What says that this end is wrong. */
  readonly errorId: string | undefined;
}) {
  const { locale } = useLivery();
  const arrange = useArrange(timeRangeInput);
  const [nameId, zoneId] = [useId(), useId()];
  const placeholder = toCalendarDateTime(fromAbsolute(useClock().read(), zone), time);
  const pressBeside = (event: PointerEvent<HTMLElement>) => {
    // Presses among the pieces are for React Aria.
    const frame = event.currentTarget.querySelector('[role="group"]');
    if (frame?.contains(event.target as Element)) return;
    event.preventDefault();
    event.currentTarget.querySelector<HTMLElement>('[role="spinbutton"]')?.focus();
  };
  const enter = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || isOfInputMethod(event)) return;
    event.preventDefault();
    event.stopPropagation();
    onEnter();
  };
  return (
    <div
      ref={ref}
      {...partAttributes(timeRangeInput, "bound")}
      onPointerDown={pressBeside}
      onKeyDownCapture={enter}
    >
      {arrange("bound", {
        name: (
          <span {...partAttributes(timeRangeInput, "name")} id={nameId}>
            {label}
          </span>
        ),
        frame: (
          <Pieces
            value={value}
            onChange={onChange}
            zone={zone}
            values={{
              granularity: "minute",
              placeholderValue: placeholder,
              isInvalid: errorId !== undefined,
              "aria-labelledby": nameId,
              "aria-describedby": [zoneId, errorId].filter(Boolean).join(" "),
            }}
            attributes={partAttributes(timeRangeInput, "frame")}
            pieceAttributes={(empty) => partAttributes(timeRangeInput, "segment", { empty })}
            after={
              <span {...partAttributes(timeRangeInput, "zone")} id={zoneId}>
                {writeZone((value ?? placeholder).toDate(zone).getTime(), locale, zone)}
              </span>
            }
          />
        ),
      })}
    </div>
  );
}
