import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { partAttributes, timeRangeInput } from "@openlinkos/livery-spec/runtime";
import { readLength, writeLength } from "../../dates/ranges.ts";
import { useArrange, useLivery, useMessages } from "../../foundation/index.ts";

/** The ready choices. Pressing the one that is the value takes it again, which closes the popup. */
export function Choices({
  choices,
  value,
  onTake,
}: {
  readonly choices: readonly string[];
  readonly value: string | null;
  readonly onTake: (value: string) => void;
}) {
  const { locale } = useLivery();
  const message = useMessages(timeRangeInput);
  const arrange = useArrange(timeRangeInput);
  const lengths = [...new Set(choices)].flatMap((choice) => {
    const length = readLength(choice);
    return length ? [{ choice, text: writeLength(length, locale) }] : [];
  });
  return (
    <ToggleGroup
      {...partAttributes(timeRangeInput, "choices")}
      aria-label={message("choices")}
      orientation="vertical"
      value={value === null ? [] : [value]}
      onValueChange={([next = value]) => next && onTake(next)}
    >
      {arrange("choices", {
        options: lengths.map(({ choice, text }) => (
          <Toggle
            key={choice}
            value={choice}
            {...partAttributes(timeRangeInput, "option", { selected: choice === value })}
          >
            {message("last", { duration: text })}
          </Toggle>
        )),
      })}
    </ToggleGroup>
  );
}
