import type { barChart, lineChart } from "@openlinkos/livery-spec/runtime";
import { type Attributes, partAttributes, partVariables } from "@openlinkos/livery-spec/runtime";
import { type ReactNode, type Ref, useId, useState } from "react";
import { IconButton } from "../components/icon-button/IconButton.tsx";
import { Skeleton } from "../components/skeleton/Skeleton.tsx";
import { useArrange, useMessages } from "../foundation/index.ts";
import { Failure } from "../lists/failure.tsx";
import { Nothing } from "../lists/nothing.tsx";
import { ChartTable, type TableContent } from "./table.tsx";

export type ChartDefinition = typeof lineChart | typeof barChart;

/** One entry of the legend. */
export interface LegendKey {
  readonly id: string;
  readonly label: string;
  /** The colour of the series. */
  readonly paint: string;
  readonly status?: string | undefined;
}

interface ChartFrameProps {
  readonly definition: ChartDefinition;
  readonly attributes: Attributes;
  readonly label: string;
  /** What the chart says, as a text. */
  readonly description: string;
  readonly hasData: boolean;
  readonly busy: boolean;
  readonly stale: boolean;
  readonly error: string | undefined;
  readonly empty: ReactNode;
  readonly onRetry: (() => void) | undefined;
  readonly unit: string | undefined;
  readonly legend: readonly LegendKey[] | undefined;
  readonly table: () => TableContent;
  /** The scales and the plot. The plot is described by the element with this id. */
  readonly children: (descriptionId: string) => ReactNode;
  readonly ref: Ref<HTMLElement> | undefined;
}

/** What stands around the plot of every chart, and what stands in its place. */
export function ChartFrame({
  definition,
  attributes,
  label,
  description,
  hasData,
  busy,
  stale,
  error,
  empty,
  onRetry,
  unit,
  legend,
  table,
  children,
  ref,
}: ChartFrameProps) {
  const arrange = useArrange(definition);
  const message = useMessages(definition);
  const descriptionId = useId();
  const [asTable, setAsTable] = useState(false);
  return (
    <figure {...attributes} ref={ref} aria-label={label} aria-busy={busy || undefined}>
      {arrange("root", {
        description: hasData && (
          // With the days that it is about, which a server may write in other words.
          <span id={descriptionId} data-livery-hidden="" suppressHydrationWarning>
            {description}
            {stale && ` ${message("stale")}`}
          </span>
        ),
        error: error && (
          <Failure whole={!hasData} busy={busy} onRetry={onRetry}>
            {error}
          </Failure>
        ),
        empty: !(hasData || busy || error) && <Nothing words={message("nothing")}>{empty}</Nothing>,
        head: hasData && (
          <div {...partAttributes(definition, "head")}>
            {arrange("head", {
              unit: unit && <span {...partAttributes(definition, "unit")}>{unit}</span>,
              legend: legend && (
                <ul {...partAttributes(definition, "legend")}>
                  {legend.map(({ id, label: name, paint, status }) => (
                    <li key={id} {...partAttributes(definition, "key", { status })}>
                      {arrange("key", {
                        swatch: (
                          <span
                            {...partAttributes(definition, "swatch", { status })}
                            style={partVariables(definition, { series: paint })}
                          />
                        ),
                        words: <span>{name}</span>,
                      })}
                    </li>
                  ))}
                </ul>
              ),
              table: (
                <IconButton
                  icon="table"
                  label={message("table")}
                  toggle={asTable ? "on" : "off"}
                  onPress={() => setAsTable(!asTable)}
                />
              ),
            })}
          </div>
        ),
        loading: !hasData && busy && !error && <Skeleton shape="block" label={label} />,
        frame: hasData && (
          // Hidden and not taken away, so that it does not have to be measured and drawn again.
          <div
            {...partAttributes(definition, "frame")}
            style={asTable ? { display: "none" } : undefined}
          >
            {children(descriptionId)}
          </div>
        ),
        table: hasData && asTable && (
          <ChartTable definition={definition} label={label} content={table()} />
        ),
      })}
    </figure>
  );
}
