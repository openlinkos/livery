"use client";

import {
  type AmountProps,
  amount,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { figurePieces } from "../../foundation/figures.ts";
import { Rolling, useLivery } from "../../foundation/index.ts";

/** A line never breaks between the digits and the unit. Longer units can break in themselves. */
const together = (text: string) => text.replace(/ $/, "\u00a0");

export function Amount(props: AmountProps) {
  const { value, measure, unit, ref } = withDefaults(amount, props);
  const { locale } = useLivery();
  return (
    <span {...rootAttributes(amount, { measure })} ref={ref}>
      {figurePieces(value, { measure, unit }, locale).map(({ unit, text }, index) =>
        unit ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: the pieces of one text
          <span key={index} {...partAttributes(amount, "unit")}>
            {together(text)}
          </span>
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: the pieces of one text
          <Rolling key={index} value={value} text={together(text)} />
        ),
      )}
    </span>
  );
}
