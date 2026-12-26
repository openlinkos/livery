import { LineChart } from "@openlinkos/livery";
import { copy, useWords } from "../words.ts";

const words = copy(
  {
    chart: "Requests by region",
    regions: ["Frankfurt", "Singapore", "Tokyo", "São Paulo", "Virginia", "Sydney"],
  },
  {
    chart: "各地区的请求数",
    regions: ["法兰克福", "新加坡", "东京", "圣保罗", "弗吉尼亚", "悉尼"],
  },
);

/** Six series beside each other: what the colours of a chart have to stand. */
export function Series() {
  const { chart, regions } = useWords(words);
  const start = Date.parse("2026-12-25T00:00:00Z");
  return (
    <LineChart
      label={chart}
      series={regions.map((label, one) => ({
        id: String(one),
        label,
        points: Array.from({ length: 25 }, (_, hour) => ({
          at: new Date(start + hour * 3_600_000).toISOString(),
          value: Math.round(
            320 -
              one * 46 +
              38 * Math.sin((hour + one * 3) / 3.4) +
              14 * Math.sin(hour * 1.7 + one * 2),
          ),
        })),
      }))}
    />
  );
}
