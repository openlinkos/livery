"use client";

import {
  type LineChartProps,
  lineChart,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useMemo } from "react";
import { ChartFrame, type LegendKey } from "../../charts/frame.tsx";
import type { Reading } from "../../charts/reading.tsx";
import { writeInstant } from "../../dates/moments.ts";
import { type Measured, writeFigure } from "../../foundation/figures.ts";
import { useLivery, useMessages, useTimeZone } from "../../foundation/index.ts";
import { type Model, readModel, type Stop } from "./model.ts";
import { LinePlot } from "./plot.tsx";

export function LineChart(props: LineChartProps) {
  const {
    label,
    series,
    measure,
    unit,
    figures,
    start,
    end,
    min,
    max,
    limits,
    events,
    stretches,
    description,
    empty,
    busy,
    stale,
    error,
    onRetry,
    ref,
  } = withDefaults(lineChart, props);
  const { locale } = useLivery();
  const zone = useTimeZone();
  const message = useMessages(lineChart);
  const other = message("other");
  const model = useMemo(
    () => readModel({ series, figures, start, end, limits, events, stretches }, zone, other),
    [series, figures, start, end, limits, events, stretches, zone, other],
  );
  const measured: Measured = { measure, unit };
  const write = (value: number) => writeFigure(value, measured, locale);

  const legend = legendOf(model, other);
  const readingAt = (stop: Stop): Reading => ({
    heading: writeInstant(stop.at, locale, zone, { distance: model.distance }),
    values: valuesOf(legend, model, stop).map(({ id, label: name, values, paint, status }) => ({
      id,
      label: series.length > 1 ? name : undefined,
      paint: series.length > 1 ? paint : undefined,
      status,
      value: writeRange(values, write) ?? message("none"),
    })),
    notes: stop.notes,
  });

  const hasNotes = Boolean(events?.length || stretches?.length);
  return (
    <ChartFrame
      definition={lineChart}
      attributes={rootAttributes(lineChart, {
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
        [
          ...summaries(legend, model).map(({ name, ...found }) =>
            message("summary", {
              label: series.length > 1 ? name : label,
              low: write(found.low),
              high: write(found.high),
              latest: write(found.latest),
            }),
          ),
          ...(limits ?? []).map((limit) =>
            message("limit", { label: limit.label, value: write(limit.value) }),
          ),
        ].join(" ")
      }
      hasData={model.hasData}
      busy={busy}
      stale={stale}
      error={error}
      empty={empty}
      onRetry={onRetry}
      unit={measure === "number" ? unit : undefined}
      legend={series.length > 1 ? legend : undefined}
      table={() => ({
        columns: [
          { id: "time", label: message("time") },
          ...legend.map(({ id, label: name }) => ({
            id: `series ${id}`,
            label: series.length > 1 ? name : label,
            numeric: true,
          })),
          ...(hasNotes ? [{ id: "notes", label: message("notes") }] : []),
        ],
        length: model.stops.length,
        row: (index) => {
          const stop = model.stops[index];
          if (!stop) return { id: String(index), cells: [] };
          const found = new Map(
            valuesOf(legend, model, stop).map(({ id, values }) => [id, writeRange(values, write)]),
          );
          return {
            id: String(stop.at),
            cells: [
              writeInstant(stop.at, locale, zone, { distance: model.distance }),
              ...legend.map(({ id }) => found.get(id) ?? "–"),
              ...(hasNotes ? [stop.notes.map((note) => note.label).join(", ")] : []),
            ],
          };
        },
      })}
    >
      {(descriptionId) => (
        <LinePlot
          label={label}
          descriptionId={descriptionId}
          model={model}
          measured={measured}
          area={figures !== "levels"}
          min={min}
          max={max}
          limits={limits ?? []}
          readingAt={readingAt}
        />
      )}
    </ChartFrame>
  );
}

const otherId = "livery-other";

/** The entries of the legend: every series with a colour of its own, and one for all others. */
function legendOf({ series }: Model, name: string): readonly LegendKey[] {
  const own = series.filter(({ other }) => !other);
  const [first] = series.filter(({ other }) => other);
  return first ? [...own, { ...first, id: otherId, label: name }] : own;
}

/** What is known at a moment, one entry for each of the legend. */
function valuesOf(legend: readonly LegendKey[], model: Model, { values }: Stop) {
  return legend.flatMap((key) => {
    const found = model.series
      .flatMap(({ id, other }, index) =>
        id === key.id || (other && key.id === otherId) ? [values[index]] : [],
      )
      .filter((value) => value !== undefined);
    return found.length > 0 ? [{ ...key, values: found }] : [];
  });
}

/** One value, or the lowest and the highest of several that share an entry. */
function writeRange(
  values: readonly (number | null)[],
  write: (value: number) => string,
): string | undefined {
  const known = values.filter((value) => value !== null);
  if (known.length === 0) return undefined;
  const [low, high] = [Math.min(...known), Math.max(...known)];
  return low === high ? write(low) : `${write(low)} – ${write(high)}`;
}

/** The lowest, the highest and the latest value of each entry of the legend. */
function summaries(legend: readonly LegendKey[], model: Model) {
  return legend.flatMap(({ id, label }) => {
    let [low, high] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
    let latest: { at: number; value: number } | undefined;
    for (const series of model.series) {
      if (series.id !== id && !(series.other && id === otherId)) continue;
      for (const { at, value } of series.points) {
        if (value === null || at < model.start || at > model.end) continue;
        low = Math.min(low, value);
        high = Math.max(high, value);
        if (!latest || at >= latest.at) latest = { at, value };
      }
    }
    return latest ? [{ name: label, low, high, latest: latest.value }] : [];
  });
}
