import type { Experiment } from "./data/experiments.ts";
import { seriesOf } from "./data/experiments.ts";

const cell = (value: string | number | null) =>
  value === null ? "" : /[",\n]/.test(`${value}`) ? `"${`${value}`.replaceAll('"', '""')}"` : value;

/** Hands the readings of the last day to the browser as a CSV file. */
export function exportReadings(experiments: Experiment[], name: string) {
  const rows: (string | number | null)[][] = [["code", "experiment", "course", "time", "value"]];
  for (const one of experiments) {
    const { times, series } = seriesOf(one, "24h");
    for (const { label, values } of series)
      values.forEach((value, index) => {
        rows.push([one.code, one.name, label, new Date(times[index] ?? 0).toISOString(), value]);
      });
  }
  const file = new Blob([rows.map((row) => row.map(cell).join(",")).join("\n")], {
    type: "text/csv",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = `${name}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
