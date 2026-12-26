import {
  type meter,
  partAttributes,
  partSelector,
  partVariables,
  type progress,
} from "@openlinkos/livery-spec/runtime";
import { type ReactNode, useId, useRef } from "react";
import { Icon } from "../components/icon/Icon.tsx";
import { type Measured, writeFigure } from "../foundation/figures.ts";
import { KeepsOrder, Rolling, useArrange, useLivery, useMessages } from "../foundation/index.ts";

interface GaugeProps extends Measured {
  readonly label: string;
  readonly labelPosition: "above" | "hidden";
  readonly value: number | undefined;
  readonly max?: number | undefined;
  readonly status?: "neutral" | "info" | "success" | "warning" | "danger" | undefined;
  readonly description?: string | undefined;
  /** Stands for the figure when there is none. Nothing stands there when this is left out. */
  readonly instead: string | undefined;
  /** What is read after the figure. */
  readonly remark?: string | undefined;
}

/** How much of the whole a value is, from 0 to 1. */
export function shareOf(value: number, max: number): number {
  if (value <= 0) return 0;
  return max > 0 ? Math.min(1, value / max) : 1;
}

/** A figure and what it can reach, as they are written, the unit of a plain number only once. */
export function gaugeFigures(
  value: number,
  max: number | undefined,
  { measure, unit }: Measured,
  locale: string,
): { readonly value: string; readonly max?: string } {
  if (max !== undefined) {
    const inWords = measure === "number" ? { measure } : { measure, unit };
    return {
      value: writeFigure(value, inWords, locale, { whole: max }),
      max: writeFigure(max, { measure, unit }, locale),
    };
  }
  const measured: Measured =
    measure === "number" && !unit ? { measure: "percent" } : { measure, unit };
  return { value: writeFigure(value, measured, locale) };
}

/**
 * What stands in a `Meter` and a `Progress`, and what a screen reader is told instead of it: for
 * both roles it leaves out everything inside.
 */
export function useGauge(
  definition: typeof meter | typeof progress,
  props: GaugeProps,
): {
  /** For the root of Base UI. */
  readonly attributes: {
    readonly max: number;
    readonly getAriaValueText: () => string;
    readonly "aria-label"?: string;
    readonly "aria-labelledby"?: string;
    readonly "aria-describedby": string | undefined;
  };
  readonly children: ReactNode;
} {
  const { label, labelPosition, value, max, status, description, instead, remark } = props;
  const { locale } = useLivery();
  const message = useMessages(definition);
  const arrange = useArrange(definition);
  const labelId = useId();
  const descriptionId = useId();
  const track = useRef<HTMLSpanElement>(null);

  const limit = max ?? 100;
  const share = value === undefined ? undefined : shareOf(value, limit);
  const written = value === undefined ? undefined : gaugeFigures(value, max, props, locale);
  const figure =
    written &&
    (written.max === undefined
      ? written.value
      : message("of", { value: written.value, max: written.max }));
  const text = figure ?? instead;
  const said = [figure && status && message(status), remark].filter(Boolean);
  const isHidden = labelPosition === "hidden";
  return {
    attributes: {
      max: limit,
      getAriaValueText: () => [text, ...said].filter(Boolean).join(", "),
      ...(isHidden ? { "aria-label": label } : { "aria-labelledby": labelId }),
      "aria-describedby": description ? descriptionId : undefined,
    },
    children: arrange("root", {
      label: !isHidden && (
        <span {...partAttributes(definition, "label")} id={labelId}>
          {label}
        </span>
      ),
      value: text !== undefined && (
        <span {...partAttributes(definition, "value")}>
          {arrange("value", {
            mark: status && figure && (
              <span {...partAttributes(definition, "mark")}>
                <Icon name={status} />
              </span>
            ),
            value: (
              <span>
                {value !== undefined && figure ? <Rolling value={value} text={figure} /> : text}
              </span>
            ),
          })}
        </span>
      ),
      track: (
        <span {...partAttributes(definition, "track")} ref={track}>
          <KeepsOrder list={track} of={share} parts={partSelector(definition, "fill")} />
          {share !== 0 && (share !== undefined || definition.name === "Progress") && (
            <span
              {...partAttributes(definition, "fill")}
              style={partVariables(definition, { share })}
            />
          )}
        </span>
      ),
      description: description && (
        <span {...partAttributes(definition, "description")} id={descriptionId}>
          {description}
        </span>
      ),
    }),
  };
}
