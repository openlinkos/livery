/** How many series have a colour of their own. All after them share the one of “Other”. */
export const ownColours = 6;

/** The colour of a series: that of its status, or that of its place in the list. */
export function paint(index: number, status?: string): string {
  if (status) return `var(--lv-color-status-${status}-fill)`;
  return `var(--lv-color-chart-series-${index < ownColours ? index + 1 : "other"})`;
}
