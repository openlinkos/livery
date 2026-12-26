"use client";

import {
  type BarChartProps,
  barChart,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useMemo } from "react";
import { ChartFrame } from "../../charts/frame.tsx";
import { type Reading, sayReading } from "../../charts/reading.tsx";
import { writeInterval } from "../../dates/moments.ts";
import { type Measured, writeFigure } from "../../foundation/figures.ts";
import { useLivery, useMessages, useTimeZone } from "../../foundation/index.ts";
import { type Entry, type Model, readModel } from "./model.ts";
import { BarPlot } from "./plot.tsx";

export function BarChart(props: BarChartProps) {
  const {
    label,
    items,
    axis,
    series,
    measure,
    unit,
    figures,
    max,
    description,
    empty,
    busy,
    stale,
    error,
    onRetry,
    ref,
  } = withDefaults(barChart, props);
  const { locale } = useLivery();
  const zone = useTimeZone();
  const message = useMessages(barChart);
  const other = message("other");
  const model = useMemo(
    () => readModel({ label, items, series, figures } as BarChartProps, zone, other),
    [label, items, series, figures, zone, other],
  );
  const measured: Measured = { measure, unit };
  const write = (value: number | null) =>
    value === null ? message("none") : writeFigure(value, measured, locale);
  const nameOf = ({ interval, label: name }: Entry) =>
    axis === "time" && interval ? writeInterval(...interval, locale, zone) : name;

  // A sum of amounts that are compared with each other would mean nothing.
  const summed = series !== undefined && series.length > 1 && figures === "parts";
  const readingOf = (entry: Entry): Reading => ({
    heading: nameOf(entry),
    values: [
      ...model.groups.map(({ id, label: name, paint, status }, index) => ({
        id,
        label: series ? name : undefined,
        paint: series ? paint : undefined,
        status,
        value: write(entry.amounts[index] ?? null),
      })),
      ...(summed ? [{ id: "total", label: message("total"), value: write(entry.total) }] : []),
    ],
  });

  return (
    <ChartFrame
      definition={barChart}
      attributes={rootAttributes(barChart, {
        axis,
        measure,
        figures,
        busy,
        stale,
        empty: !model.hasData,
      })}
      ref={ref}
      label={label}
      description={
        description ??
        summary(model, figures === "amounts").map(({ highest, high, lowest, low }) =>
          message("summary", {
            highest: nameOf(highest),
            high: write(high),
            lowest: nameOf(lowest),
            low: write(low),
          }),
        )[0] ??
        ""
      }
      hasData={model.hasData}
      busy={busy}
      stale={stale}
      error={error}
      empty={empty}
      onRetry={onRetry}
      unit={measure === "number" && axis === "time" ? unit : undefined}
      legend={series ? model.groups : undefined}
      table={() => ({
        columns: [
          { id: "name", label: message(axis === "time" ? "time" : "name") },
          ...(series
            ? model.groups.map(({ id, label: name }) => ({
                id: `series ${id}`,
                label: name,
                numeric: true,
              }))
            : [{ id: "amount", label: message("amount"), numeric: true }]),
          ...(summed ? [{ id: "total", label: message("total"), numeric: true }] : []),
        ],
        length: model.entries.length,
        row: (index) => {
          const entry = model.entries[index];
          if (!entry) return { id: String(index), cells: [] };
          return {
            id: entry.id,
            href: entry.href,
            cells: [
              nameOf(entry),
              ...entry.amounts.map(write),
              ...(summed ? [write(entry.total)] : []),
            ],
          };
        },
      })}
    >
      {(descriptionId) => (
        <BarPlot
          label={label}
          descriptionId={descriptionId}
          model={model}
          measured={measured}
          max={max}
          overTime={axis === "time"}
          nameOf={nameOf}
          write={write}
          readingOf={readingOf}
          say={(entry) => sayReading(readingOf(entry), message)}
        />
      )}
    </ChartFrame>
  );
}

/** The entry with the most and the one with the least. */
function summary({ entries }: Model, compared: boolean) {
  const sizes = entries.flatMap((entry) => {
    const known = entry.amounts.filter((amount) => amount !== null);
    if (entry.total === null || known.length === 0) return [];
    const [most, least] = compared
      ? [Math.max(...known), Math.min(...known)]
      : [entry.total, entry.total];
    return [{ entry, most, least }];
  });
  const [first] = sizes;
  if (!first) return [];
  const top = sizes.reduce((best, size) => (size.most > best.most ? size : best), first);
  const bottom = sizes.reduce((best, size) => (size.least < best.least ? size : best), first);
  return [{ highest: top.entry, high: top.most, lowest: bottom.entry, low: bottom.least }];
}
