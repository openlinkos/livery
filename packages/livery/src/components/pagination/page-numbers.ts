/** The numbers to show, and `null` where some are left out. */
export function pageNumbers(page: number, pages: number): readonly (number | null)[] {
  const from = (start: number, length: number) =>
    Array.from({ length }, (_, index) => start + index);
  // Seven places, so that the buttons stay where they are from page to page. A gap never stands for
  // one page only: that page could stand there itself.
  if (pages <= 7) return from(1, pages);
  if (page <= 4) return [...from(1, 5), null, pages];
  if (page >= pages - 3) return [1, null, ...from(pages - 4, 5)];
  return [1, null, ...from(page - 1, 3), null, pages];
}
