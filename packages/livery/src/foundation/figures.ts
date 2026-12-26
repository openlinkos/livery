import { report } from "./report.ts";

/** What a figure counts, as every component that shows one is told. */
export interface Measured {
  readonly measure: "number" | "percent" | "money" | "bytes" | "seconds";
  readonly unit?: string | undefined;
}

/** A piece of a written figure: the digits, or the unit, in the order of the language. */
export interface FigurePart {
  readonly unit: boolean;
  readonly text: string;
}

interface Step {
  readonly size: number;
  readonly unit?: string;
}

// The units that `Intl` can write, each with how much of the base unit it is.
const plain: readonly Step[] = [{ size: 1 }];
const steps: Readonly<Record<Measured["measure"], readonly Step[]>> = {
  number: plain,
  percent: plain,
  money: plain,
  bytes: ["byte", "kilobyte", "megabyte", "gigabyte", "terabyte", "petabyte"].map(
    (unit, power) => ({ size: 1000 ** power, unit }),
  ),
  seconds: [
    { size: 0.001, unit: "millisecond" },
    { size: 1, unit: "second" },
    { size: 60, unit: "minute" },
    { size: 3600, unit: "hour" },
    { size: 86_400, unit: "day" },
  ],
};

/** The largest unit of which there is at least one. */
export function stepFor(measure: Measured["measure"], amount: number): Step {
  const list = steps[measure];
  // Nothing has no size of its own. “0 kB” is how people write it.
  if (amount === 0) return list[1] ?? list[0] ?? { size: 1 };
  return list.findLast((step) => Math.abs(amount) >= step.size) ?? list[0] ?? { size: 1 };
}

// The rules of rounding are in the conventions, under “Figures”.

/**
 * What a person reads as “all of it”: a figure is not written as one of these unless it is one. A
 * hundred per cent, the `max` of a meter, one of the next unit, and the next power of ten.
 */
function reachesTooFar(value: number, rounded: number, wholes: readonly number[]): boolean {
  if (rounded === value) return false;
  const [from, to] = [Math.abs(value), Math.abs(rounded)];
  return wholes.includes(to) || (to > from && Number.isInteger(Math.log10(to)));
}

/** At least three digits that matter: fewer than the whole number has would be another number. */
function measuredDigits(amount: number): Intl.NumberFormatOptions {
  const size = Math.abs(amount);
  if (size === 0 || size >= 1) {
    return { maximumFractionDigits: size >= 100 ? 0 : size >= 10 ? 1 : 2 };
  }
  return { maximumSignificantDigits: 3 };
}

/** Whoever gives a plain number may mean every digit: a price, a version of a rate. Two are kept. */
function plainDigits(amount: number): Intl.NumberFormatOptions {
  const size = Math.abs(amount);
  return size === 0 || size >= 1 ? { maximumFractionDigits: 2 } : { maximumSignificantDigits: 3 };
}

/** The digits, and two of them cut off instead of rounded where rounding would say too much. */
function digits(
  amount: number,
  wanted: Intl.NumberFormatOptions,
  wholes: readonly number[] = [],
): Intl.NumberFormatOptions {
  const { maximumFractionDigits: places, maximumSignificantDigits: significant = 3 } = wanted;
  const rounded = Number(
    places === undefined ? amount.toPrecision(significant) : amount.toFixed(places),
  );
  if (!reachesTooFar(amount, rounded, wholes)) return wanted;
  const roundingMode = Math.abs(rounded) > Math.abs(amount) ? "trunc" : "expand";
  return {
    ...(places === undefined ? wanted : { maximumFractionDigits: 2 }),
    roundingMode,
  } as Intl.NumberFormatOptions;
}

/** Money has the digits of its currency, and more where a price is a part of the smallest coin. */
function moneyOptions(value: number, currency: string): Intl.NumberFormatOptions {
  const size = Math.abs(value);
  const small = size > 0 && size < 0.1;
  return {
    style: "currency",
    currency,
    ...(small && { maximumFractionDigits: 2 - Math.floor(Math.log10(size)) }),
  };
}

function isCurrency(unit: string | undefined): unit is string {
  return unit !== undefined && /^[A-Z]{3}$/.test(unit);
}

const told = new Set<string>();
const signs: Readonly<Record<string, string>> = { "€": "EUR", $: "USD", "£": "GBP", "¥": "CNY" };

/** Says once what a unit should have been. */
function reportUnit({ measure, unit }: Measured): void {
  const key = `${measure} ${unit}`;
  if (told.has(key)) return;
  told.add(key);
  if (measure === "money" && !isCurrency(unit)) {
    const code = signs[unit ?? ""] ?? "EUR";
    report(`measure="money" needs the code of the currency: unit="${code}", not "${unit ?? ""}".`);
  } else if (measure === "number" && unit === "%") {
    report('unit="%" is only a text. Write measure="percent" and leave out the unit.');
  } else if (measure === "number" && unit && signs[unit]) {
    report(`unit="${unit}" is only a text. Write measure="money" and unit="${signs[unit]}".`);
  }
}

function options(
  { measure, unit: given }: Measured,
  { size, unit }: Step,
  value: number,
  whole: number | undefined,
): Intl.NumberFormatOptions {
  if (measure === "percent") {
    const wanted = digits(value, measuredDigits(value), [100]);
    // Close to the whole it has two digits always, so that such figures can be compared.
    const nearly = Math.abs(value) > 99 && Math.abs(value) < 100;
    return {
      style: "percent",
      ...(nearly
        ? { minimumFractionDigits: 2, maximumFractionDigits: 2, roundingMode: "trunc" }
        : wanted),
    } as Intl.NumberFormatOptions;
  }
  if (measure === "money" && isCurrency(given)) return moneyOptions(value, given);
  if (unit) {
    const amount = value / size;
    const next = steps[measure].find((step) => step.size > size)?.size;
    const wholes = [whole, next].flatMap((one) => (one === undefined ? [] : [one / size]));
    return {
      style: "unit",
      unit,
      unitDisplay: "short",
      ...digits(amount, measuredDigits(amount), wholes),
    };
  }
  return Number.isInteger(value)
    ? {}
    : digits(value, plainDigits(value), whole === undefined ? [] : [whole]);
}

/** One format for each set of options, because making one takes long and charts write many. */
const formats = new Map<string, Intl.NumberFormat>();

function formatter(locale: string, wanted: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${locale} ${JSON.stringify(wanted)}`;
  const found = formats.get(key) ?? new Intl.NumberFormat(locale, wanted);
  formats.set(key, found);
  return found;
}

/** The sign for a byte: “B”, and “o” in French. */
function byteIn(locale: string): string {
  const narrow = formatter(locale, { style: "unit", unit: "byte", unitDisplay: "narrow" });
  return narrow.formatToParts(1).find(({ type }) => type === "unit")?.value ?? "B";
}

interface Writing {
  /** The unit to write it in, when several figures share one. */
  readonly step?: Step;
  readonly extra?: Intl.NumberFormatOptions;
  /** What is all of it: `max`. A figure that is less is never rounded to it, nor one that is more. */
  readonly whole?: number | undefined;
}

/**
 * A percentage as `Intl` wants it. 99.96 / 100 is 0.9995999999999999 for a computer, and what cuts the
 * digits off would write 99.95 %. Fifteen digits are those that a number really has.
 */
const partOf = (percentage: number) => Number((percentage / 100).toPrecision(15));

/** A figure in pieces, so that the unit can look different from the digits. */
export function figureParts(
  value: number,
  measured: Measured,
  locale: string,
  { step = stepFor(measured.measure, value), extra = {}, whole }: Writing = {},
): readonly FigurePart[] {
  reportUnit(measured);
  const wanted = { ...options(measured, step, value, whole), ...extra };
  // The short form of a byte is the word. “B” stands where “kB” would.
  const bytes = wanted.unit === "byte";
  const format = formatter(locale, bytes ? { ...wanted, unit: "kilobyte" } : wanted);
  const parts = format
    .formatToParts(measured.measure === "percent" ? partOf(value) : value / step.size)
    .map(({ type, value: text }) => ({
      unit: type === "unit" || type === "percentSign" || type === "currency",
      text: bytes && type === "unit" ? byteIn(locale) : text,
    }));
  const isText = measured.measure === "number" || wanted.style === undefined;
  if (!isText || !measured.unit) return parts;
  return [...parts, { unit: false, text: "\u00a0" }, { unit: true, text: measured.unit }];
}

/** The same in as few pieces as there are: a figure, that can roll as one, and its unit. */
export function figurePieces(
  value: number,
  measured: Measured,
  locale: string,
): readonly FigurePart[] {
  const pieces: FigurePart[] = [];
  for (const { unit, text } of figureParts(value, measured, locale)) {
    const last = pieces.at(-1);
    if (last && !last.unit && !unit) pieces.splice(-1, 1, { unit, text: last.text + text });
    else pieces.push({ unit, text });
  }
  return pieces;
}

/** A figure with its unit, as it stands in a text. */
export function writeFigure(
  value: number,
  measured: Measured,
  locale: string,
  writing?: Writing,
): string {
  return figureParts(value, measured, locale, writing)
    .map(({ text }) => text)
    .join("");
}

/** The figures beside a scale. All have the unit of the highest, and large ones are shortened. */
export function scaleWriter(
  highest: number,
  measured: Measured,
  locale: string,
): (value: number) => string {
  const step = stepFor(measured.measure, highest);
  const long = ["number", "money"].includes(measured.measure) && Math.abs(highest) >= 10_000;
  // The currency is part of how money is written. The unit of a plain number stands elsewhere.
  const bare: Measured =
    measured.measure === "money" && isCurrency(measured.unit)
      ? measured
      : { measure: measured.measure === "money" ? "number" : measured.measure };
  return (value) => {
    const extra: Intl.NumberFormatOptions = long
      ? { notation: "compact", minimumFractionDigits: 0, maximumFractionDigits: 2 }
      : { minimumFractionDigits: 0, maximumFractionDigits: 6, maximumSignificantDigits: 6 };
    return figureParts(value, bare, locale, { step, extra })
      .map(({ text }) => text)
      .join("");
  };
}

/** By how much a figure changed: in points for a percentage, otherwise in percent of the old one. */
export function changeOf(
  value: number,
  previous: number,
  measured: Measured,
  locale: string,
): { readonly rises: number; readonly amount: string; readonly points: boolean } {
  const amount = Math.abs(value - previous);
  const rises = Math.sign(value - previous);
  // Two digits are enough to compare.
  const rough = (size: number): Intl.NumberFormatOptions =>
    size >= 10 ? { maximumFractionDigits: 0 } : { maximumSignificantDigits: 2 };
  if (measured.measure === "percent") {
    return { rises, amount: formatter(locale, rough(amount)).format(amount), points: true };
  }
  if (previous === 0)
    return { rises, amount: writeFigure(amount, measured, locale), points: false };
  const share = (amount / Math.abs(previous)) * 100;
  // “100 %” less would say that nothing is left.
  const format = formatter(locale, { style: "percent", ...digits(share, rough(share), [100]) });
  return { rises, amount: format.format(partOf(share)), points: false };
}
