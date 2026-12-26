"use client";

import {
  partAttributes,
  rootAttributes,
  type StatProps,
  stat,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useId } from "react";
import { changeOf, figurePieces, type Measured } from "../../foundation/figures.ts";
import { HiddenText, Rolling, useArrange, useLivery, useMessages } from "../../foundation/index.ts";
import { Icon } from "../icon/Icon.tsx";
import { Link } from "../link/Link.tsx";
import { Skeleton } from "../skeleton/Skeleton.tsx";
import { Sparkline } from "../sparkline/Sparkline.tsx";

export function Stat(props: StatProps) {
  const filled = withDefaults(stat, props);
  const { label, reference, measure, unit, previous, status, trend, href, busy, stale, ref } =
    filled;
  const value = filled.value ?? undefined;
  const { locale } = useLivery();
  const message = useMessages(stat);
  const arrange = useArrange(stat);
  const labelId = useId();
  const measured: Measured = { measure, unit };
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for the controls of a form
    <div
      {...rootAttributes(stat, {
        measure,
        status,
        busy,
        stale,
        empty: value === undefined && !busy,
      })}
      ref={ref}
      role="group"
      aria-labelledby={labelId}
      aria-busy={busy || undefined}
    >
      {arrange("root", {
        label: (
          <span {...partAttributes(stat, "label")} id={labelId}>
            {href === undefined ? (
              label
            ) : (
              <Link href={href} emphasis="quiet">
                {label}
              </Link>
            )}
          </span>
        ),
        figure:
          value === undefined && busy ? (
            // It is as high as the figure will be. The tile says that it is being loaded.
            <div {...partAttributes(stat, "figure")} aria-hidden="true">
              <Skeleton shape="text" count={1} />
            </div>
          ) : (
            <div {...partAttributes(stat, "figure")}>
              {arrange("figure", {
                mark: status && value !== undefined && (
                  <span {...partAttributes(stat, "mark")}>
                    <Icon name={status} label={message(status)} />
                  </span>
                ),
                value:
                  value === undefined ? (
                    <>
                      <span aria-hidden="true">–</span>
                      <HiddenText>{message("none")}</HiddenText>
                    </>
                  ) : (
                    // One element, so that a line that is too long breaks between number and unit.
                    <span>
                      {figurePieces(value, measured, locale).map(({ unit, text }, index) =>
                        unit ? (
                          // biome-ignore lint/suspicious/noArrayIndexKey: the pieces of one text
                          <span key={index} {...partAttributes(stat, "unit")}>
                            {text}
                          </span>
                        ) : (
                          // biome-ignore lint/suspicious/noArrayIndexKey: the pieces of one text
                          <Rolling key={index} value={value} text={text} />
                        ),
                      )}
                    </span>
                  ),
                stale: stale && <HiddenText> {message("stale")}</HiddenText>,
              })}
            </div>
          ),
        change: value !== undefined && previous !== undefined && (
          <Change value={value} previous={previous} measured={measured} />
        ),
        reference: <span {...partAttributes(stat, "reference")}>{reference}</span>,
        trend: trend && trend.length > 0 && (
          <span {...partAttributes(stat, "trend")}>
            <Sparkline label={label} values={trend} measure={measure} unit={unit} status={status} />
          </span>
        ),
      })}
    </div>
  );
}

function Change({
  value,
  previous,
  measured,
}: {
  readonly value: number;
  readonly previous: number;
  readonly measured: Measured;
}) {
  const { locale } = useLivery();
  const message = useMessages(stat);
  const { rises, amount, points } = changeOf(value, previous, measured, locale);
  const change = points ? message("points", { change: amount }) : amount;
  return (
    <span {...partAttributes(stat, "change")}>
      {rises === 0 ? (
        message("same")
      ) : (
        <>
          <Icon name={rises > 0 ? "up" : "down"} />
          <span aria-hidden="true">{change}</span>
          <HiddenText>{message(rises > 0 ? "up" : "down", { change })}</HiddenText>
        </>
      )}
    </span>
  );
}
