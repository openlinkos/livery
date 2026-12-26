import { type DateValue, toCalendarDateTime } from "@internationalized/date";
import type { Attributes } from "@openlinkos/livery-spec/runtime";
import {
  type ComponentProps,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  DateFieldContext,
  DateFieldStateContext,
  DateInput,
  DateSegment,
} from "react-aria-components";

import { inZone } from "./values.ts";

type Segment = ComponentProps<typeof DateSegment>["segment"];
type FieldValues = Exclude<ComponentProps<typeof DateFieldContext.Provider>["value"], null>;

/**
 * The pieces of a day or a moment, in the order of the language. The element around them is a group
 * for assistive technology and takes `values["aria-label"]` and the like.
 *
 * It stands on `DateInput` alone. `DateField` and `DatePicker` add an input of their own to the page
 * for what a browser fills in, outside of what they are given.
 *
 * A moment is handed on as what the clock shows, without its zone. With a zone, React Aria moves the
 * hour when Up or Down in the month crosses a change of the clocks, and gives the wrong time later.
 */
export function Pieces({
  value: given,
  onChange: give,
  zone,
  values,
  attributes,
  pieceAttributes,
  after,
}: {
  readonly value: DateValue | null;
  readonly onChange: (value: DateValue | null) => void;
  /** The time zone of a moment. */
  readonly zone: string;
  readonly values: Omit<FieldValues, "value" | "onChange">;
  readonly attributes: Attributes;
  readonly pieceAttributes: (empty: boolean) => Attributes;
  /** Stands in the group after the last piece. */
  readonly after?: ReactNode;
}) {
  const whole = useWholeValue(given && withoutZone(given), (next) =>
    give(next && "hour" in next ? inZone(toCalendarDateTime(next), zone, given) : next),
  );
  const group = useRef<HTMLDivElement>(null);
  // React Aria puts an input for forms behind the group. There is another one for that, so this one
  // is turned off, and is not taken for a control by whoever looks for those.
  useLayoutEffect(() => {
    const own = group.current?.nextElementSibling;
    if (own instanceof HTMLInputElement) own.disabled = true;
  });
  const context: FieldValues = {
    // The browser asks the input in the form, which is not one of React Aria.
    validationBehavior: "aria",
    hideTimeZone: true,
    form: "",
    ...values,
    value: whole.value,
    onChange: whole.onChange,
    onBlur: whole.onBlur,
  };
  return (
    <DateFieldContext value={context}>
      <DateInput ref={group} {...attributes}>
        {(segment) => (
          <>
            <DateSegment
              segment={segment}
              {...(segment.isEditable && pieceAttributes(segment.isPlaceholder))}
            />
            {segment.type === "year" && <Watch onPieces={whole.onPieces} />}
            {after && <After segment={segment}>{after}</After>}
          </>
        )}
      </DateInput>
    </DateFieldContext>
  );
}

const withoutZone = (value: DateValue) => ("offset" in value ? toCalendarDateTime(value) : value);

/**
 * The value of a field of React Aria that does not count while a piece of it is missing. React Aria
 * goes on with the last whole value then, and a form would send a day that nobody sees. It also
 * empties all pieces when it is given `null`, so it is given what it had until the field is whole
 * again or gets another value.
 */
function useWholeValue(
  value: DateValue | null,
  onChange: (value: DateValue | null) => void,
): {
  readonly value: DateValue | null;
  readonly onChange: (value: DateValue | null) => void;
  readonly onPieces: (whole: boolean) => void;
  readonly onBlur: () => void;
} {
  /** The value that it had when a piece went missing. */
  const [held, setHeld] = useState<DateValue | null>(null);
  const [turn, setTurn] = useState(0);
  const text = value?.toString();
  // React Aria draws the pieces anew for every other object. Read again at each key, the same value
  // must not look like another one.
  // biome-ignore lint/correctness/useExhaustiveDependencies: The text stands for the value.
  const same = useMemo(() => value?.copy() ?? null, [text, turn]);
  if (held && text !== undefined && text !== held.toString()) setHeld(null);
  return {
    value: same ?? held,
    onChange: (next) => {
      setHeld(null);
      onChange(next);
    },
    onPieces: (whole) => {
      if (!whole && same) {
        setHeld(same);
        onChange(null);
      } else if (whole && held) {
        setHeld(null);
        if (!same) onChange(held);
      }
    },
    // A project that does not take `null` still has the value, so it is shown again.
    onBlur: () => {
      if (!held || !same) return;
      setHeld(null);
      setTurn(turn + 1);
    },
  };
}

/** Stands once in the field, beside the year, because only there it is known what is missing. */
function Watch({ onPieces }: { readonly onPieces: (whole: boolean) => void }) {
  const state = useContext(DateFieldStateContext);
  const whole = !state?.segments.some(({ isPlaceholder }) => isPlaceholder);
  const latest = useRef(onPieces);
  useLayoutEffect(() => {
    latest.current = onPieces;
  });
  useEffect(() => latest.current(whole), [whole]);
  return null;
}

/** React Aria asks for one element for each piece and says nothing about the others. */
function After({ segment, children }: { readonly segment: Segment; readonly children: ReactNode }) {
  const state = useContext(DateFieldStateContext);
  return state?.segments.at(-1) === segment && children;
}
