import { isSameDay, isSameMonth } from "@internationalized/date";
import {
  type ComponentDefinition,
  type dateTimeInput,
  partAttributes,
} from "@openlinkos/livery-spec/runtime";
import { useContext } from "react";
import {
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  CalendarHeading,
  CalendarStateContext,
  RangeCalendarStateContext,
} from "react-aria-components";
import { IconButton } from "../components/icon-button/IconButton.tsx";
import { useArrange, useMessages } from "../foundation/index.ts";

type Words = Pick<(typeof dateTimeInput)["messages"], "previous" | "next">;

/** What stands in a `Calendar` or a `RangeCalendar`: a month, and the way to other months. */
export function Month({
  definition,
}: {
  readonly definition: ComponentDefinition & { readonly messages: Words };
}) {
  const single = useContext(CalendarStateContext);
  const range = useContext(RangeCalendarStateContext);
  const state = single ?? range;
  const message = useMessages(definition);
  const arrange = useArrange(definition);
  if (!state) return null;
  const { start } = state.visibleRange;
  // While a range is being chosen it reaches to the day under the pointer or with the focus.
  const chosen = range?.highlightedRange;
  return arrange("calendar", {
    head: (
      <div {...partAttributes(definition, "head")}>
        {arrange("head", {
          previous: (
            <IconButton
              icon="chevron-start"
              label={message("previous")}
              disabled={state.isPreviousVisibleRangeInvalid()}
              onPress={() => state.focusPreviousPage()}
            />
          ),
          month: <CalendarHeading {...partAttributes(definition, "month")} />,
          next: (
            <IconButton
              icon="chevron-end"
              label={message("next")}
              disabled={state.isNextVisibleRangeInvalid()}
              onPress={() => state.focusNextPage()}
            />
          ),
        })}
      </div>
    ),
    grid: (
      <CalendarGrid {...partAttributes(definition, "grid")} weekdayStyle="short">
        <CalendarGridHeader>
          {(day) => (
            <CalendarHeaderCell {...partAttributes(definition, "weekday")}>
              {day}
            </CalendarHeaderCell>
          )}
        </CalendarGridHeader>
        <CalendarGridBody>
          {(date) => (
            <CalendarCell
              {...partAttributes(definition, "day", {
                outside: !isSameMonth(date, start),
                disabled: state.isInvalid(date),
                ...(chosen && {
                  within: date.compare(chosen.start) >= 0 && date.compare(chosen.end) <= 0,
                  start: isSameDay(date, chosen.start),
                  end: isSameDay(date, chosen.end),
                }),
              })}
              date={date}
            />
          )}
        </CalendarGridBody>
      </CalendarGrid>
    ),
  });
}
