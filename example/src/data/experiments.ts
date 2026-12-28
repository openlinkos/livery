import { format } from "../format.ts";
import { day, hour, minute, now, seeded } from "../now.ts";
import { told } from "./words.ts";

export type Field =
  | "glaciology"
  | "meteorology"
  | "seismology"
  | "atmosphere"
  | "astronomy"
  | "biology"
  | "oceanography"
  | "magnetism";

export type ExperimentState = "recording" | "gaps" | "stopped" | "paused";

/** What came of one hour, or of one day. */
export type Reading = "complete" | "partial" | "missing" | "paused" | "none";

export interface Span {
  from: number;
  to: number;
  reading: Reading;
  share: number;
}

export interface Series {
  key: string;
  label: string;
  values: (number | null)[];
}

export interface Note {
  at: number;
  who: string | null;
  what: string;
  detail?: string;
  state?: ExperimentState;
}

export interface Instrument {
  name: string;
  place: string;
  state: ExperimentState;
  value: string;
  battery: number | null;
}

export interface Experiment {
  id: string;
  code: string;
  name: string;
  field: Field;
  place: string;
  lead: string;
  every: number;
  state: ExperimentState;
  since: number;
  reason?: string;
  started: number;
  notes?: string;
  /** After how many minutes without a reading a gap is reported. */
  report?: number;
  /** The lead is called by radio when it stops. */
  call?: boolean;
  files?: { name: string; size: number }[];
  /** What was done to it while the application was open, the newest first. */
  log?: Note[];
}

const ago = (length: number) => now - length;

export const experiments: Experiment[] = told<Experiment[]>([
  {
    id: "seismometer-array",
    code: "SEI-01",
    name: "Seismometer array",
    field: "seismology",
    place: "North ridge",
    lead: "harada",
    every: 1,
    state: "stopped",
    since: ago(4 * hour + 12 * minute),
    reason: "No power since 06:12",
    started: ago(1405 * day),
  },
  {
    id: "plateau-weather-station",
    code: "MET-03",
    name: "Plateau weather station",
    field: "meteorology",
    place: "Plateau, 112 km",
    lead: "rahimi",
    every: 10,
    state: "gaps",
    since: ago(9 * hour),
    reason: "Ice on the anemometer",
    started: ago(2210 * day),
  },
  {
    id: "snow-stakes",
    code: "GLA-04",
    name: "Snow accumulation stakes",
    field: "glaciology",
    place: "Line A, 40 km",
    lead: "bakke",
    every: 60,
    state: "gaps",
    since: ago(26 * hour),
    reason: "Six of 40 stakes not read",
    started: ago(3650 * day),
  },
  {
    id: "firn-temperature",
    code: "GLA-01",
    name: "Firn temperature",
    field: "glaciology",
    place: "Borehole camp, 14 km",
    lead: "arrieta",
    every: 10,
    state: "recording",
    since: ago(31 * day),
    started: ago(388 * day),
    notes: "Three strings of sensors in one hole, at 2, 10 and 30 metres.",
  },
  {
    id: "ozone-column",
    code: "ATM-01",
    name: "Ozone column",
    field: "atmosphere",
    place: "Roof laboratory",
    lead: "okonkwo",
    every: 15,
    state: "recording",
    since: ago(92 * day),
    started: ago(4010 * day),
  },
  {
    id: "aerosol-sampler",
    code: "ATM-02",
    name: "Aerosol sampler",
    field: "atmosphere",
    place: "Clean air hut",
    lead: "okonkwo",
    every: 60,
    state: "recording",
    since: ago(12 * day),
    started: ago(1120 * day),
  },
  {
    id: "ice-flow",
    code: "GLA-02",
    name: "Ice flow by satellite positioning",
    field: "glaciology",
    place: "Shelf edge, 12 stakes",
    lead: "solheim",
    every: 60,
    state: "recording",
    since: ago(60 * day),
    started: ago(1830 * day),
  },
  {
    id: "core-scan",
    code: "GLA-05",
    name: "Ice core line scan",
    field: "glaciology",
    place: "Cold laboratory",
    lead: "brandt",
    every: 30,
    state: "recording",
    since: ago(5 * day),
    started: ago(17 * day),
  },
  {
    id: "under-ice-current",
    code: "OCE-01",
    name: "Under-ice current",
    field: "oceanography",
    place: "Shelf hole 2",
    lead: "lin",
    every: 5,
    state: "recording",
    since: ago(10 * day),
    started: ago(410 * day),
  },
  {
    id: "tide-gauge",
    code: "OCE-02",
    name: "Tide gauge",
    field: "oceanography",
    place: "Cape Ansgar",
    lead: "lin",
    every: 5,
    state: "recording",
    since: ago(44 * day),
    started: ago(2900 * day),
  },
  {
    id: "magnetometer",
    code: "MAG-01",
    name: "Magnetometer",
    field: "magnetism",
    place: "Quiet hut",
    lead: "mori",
    every: 1,
    state: "recording",
    since: ago(210 * day),
    started: ago(5120 * day),
  },
  {
    id: "cosmic-rays",
    code: "AST-01",
    name: "Cosmic ray counter",
    field: "astronomy",
    place: "Roof laboratory",
    lead: "mori",
    every: 1,
    state: "recording",
    since: ago(130 * day),
    started: ago(2650 * day),
  },
  {
    id: "weather-balloon",
    code: "MET-01",
    name: "Weather balloon",
    field: "meteorology",
    place: "Balloon shed",
    lead: "rahimi",
    every: 720,
    state: "recording",
    since: ago(296 * day),
    started: ago(6200 * day),
  },
  {
    id: "station-weather",
    code: "MET-02",
    name: "Station weather",
    field: "meteorology",
    place: "Mast, 30 m",
    lead: "rahimi",
    every: 1,
    state: "recording",
    since: ago(77 * day),
    started: ago(6200 * day),
  },
  {
    id: "krill-larvae",
    code: "BIO-02",
    name: "Krill larvae",
    field: "biology",
    place: "Aquarium",
    lead: "lin",
    every: 30,
    state: "recording",
    since: ago(9 * day),
    started: ago(9 * day),
  },
  {
    id: "infrasound",
    code: "SEI-02",
    name: "Infrasound",
    field: "seismology",
    place: "South hut",
    lead: "harada",
    every: 1,
    state: "recording",
    since: ago(18 * day),
    started: ago(940 * day),
  },
  {
    id: "emperor-colony",
    code: "BIO-01",
    name: "Emperor colony count",
    field: "biology",
    place: "Cape Ansgar",
    lead: "marchetti",
    every: 1440,
    state: "paused",
    since: ago(3 * day),
    reason: "Until the sea ice is surveyed",
    started: ago(1500 * day),
  },
  {
    id: "all-sky-camera",
    code: "AST-02",
    name: "All-sky camera",
    field: "astronomy",
    place: "Roof laboratory",
    lead: "mori",
    every: 5,
    state: "paused",
    since: ago(33 * day),
    reason: "No darkness until February",
    started: ago(2650 * day),
  },
]);

export const experimentOf = (id: string, among = experiments) => among.find((one) => one.id === id);

export const fields: Field[] = [
  "glaciology",
  "meteorology",
  "seismology",
  "atmosphere",
  "oceanography",
  "magnetism",
  "astronomy",
  "biology",
];

const shareOf: Record<Reading, number> = {
  complete: 1,
  partial: 0.6,
  missing: 0,
  paused: 0,
  none: 0,
};

const loggerGap = { from: now - 9.5 * hour, to: now - 8.1 * hour };

/** What came of the last hours of an experiment, or of other steps of time, the oldest first. */
export function hoursOf(experiment: Experiment, count = 48, step = hour): Span[] {
  const random = seeded(`${experiment.id}-${step}`);
  const last = Math.floor(now / step) * step;
  return Array.from({ length: count }, (_, index) => {
    const from = last - (count - 1 - index) * step;
    const chance = random();
    let reading: Reading = chance < 0.012 ? "partial" : "complete";
    if (from + step > experiment.since) {
      if (experiment.state === "stopped") reading = "missing";
      if (experiment.state === "gaps")
        reading = chance < 0.55 ? "partial" : chance < 0.7 ? "missing" : "complete";
      if (experiment.state === "paused") reading = "paused";
    }
    // The data logger at the borehole camp restarted in the night: the timeline and the chart say so too.
    if (experiment.id === "firn-temperature") {
      const missing = Math.min(from + step, loggerGap.to) - Math.max(from, loggerGap.from);
      reading = missing <= 0 ? "complete" : missing >= step ? "missing" : "partial";
    }
    if (from < experiment.started) reading = "none";
    const share = reading === "partial" ? 0.35 + random() * 0.5 : shareOf[reading];
    return { from, to: from + step, reading, share };
  });
}

/** The last days of an experiment, the oldest first. */
export function daysOf(experiment: Experiment, count = 90): Span[] {
  const random = seeded(`${experiment.id}-days`);
  const last = Math.floor(now / day) * day;
  return Array.from({ length: count }, (_, index) => {
    const from = last - (count - 1 - index) * day;
    const chance = random();
    let reading: Reading = chance < 0.022 ? "missing" : chance < 0.065 ? "partial" : "complete";
    if (experiment.state === "paused" && from + day > experiment.since) reading = "paused";
    if (experiment.state === "gaps" && from + day > experiment.since) reading = "partial";
    if (experiment.state === "stopped" && from + day > now) reading = "partial";
    if (from + day < experiment.started || experiment.started >= now) reading = "none";
    const share =
      reading === "partial"
        ? 0.55 + random() * 0.4
        : reading === "missing"
          ? random() * 0.2
          : shareOf[reading];
    return { from, to: from + day, reading, share };
  });
}

/** The share of readings that arrived, from 0 to 1, or null when none was due. */
export function completeOf(spans: Span[]): number | null {
  const due = spans.filter((span) => span.reading !== "none" && span.reading !== "paused");
  if (due.length === 0) return null;
  return due.reduce((sum, span) => sum + span.share, 0) / due.length;
}

export type Range = "24h" | "7d" | "30d";
export const ranges: Range[] = ["24h", "7d", "30d"];
const lengths: Record<Range, { length: number; step: number }> = {
  "24h": { length: day, step: 10 * minute },
  "7d": { length: 7 * day, step: hour },
  "30d": { length: 30 * day, step: 4 * hour },
};

interface Course {
  label: string;
  mean: number;
  /** How far it goes up and down in a day, and how much it drifts in sixty days. */
  daily: number;
  drift: number;
  noise: number;
}

export interface Measure {
  title: string;
  unit: string;
  digits: number;
  courses: Course[];
}

const course = (
  label: string,
  mean: number,
  daily: number,
  drift: number,
  noise: number,
): Course => ({ label, mean, daily, drift, noise });
const measure = (title: string, unit: string, digits: number, ...courses: Course[]): Measure => ({
  title,
  unit,
  digits,
  courses,
});

const measures = told<Record<string, Measure>>({
  "firn-temperature": measure(
    "Temperature by depth",
    "°C",
    1,
    course("2 m", -31.6, 1.7, 5.2, 0.16),
    course("10 m", -36.2, 0.32, 1.4, 0.07),
    course("30 m", -38.9, 0.04, 0.12, 0.025),
  ),
  "seismometer-array": measure(
    "Ground movement",
    "µm/s",
    2,
    course("North vault", 0.42, 0.06, 0.02, 0.05),
    course("East vault", 0.31, 0.05, 0.02, 0.04),
    course("West vault", 0.24, 0.04, 0.02, 0.03),
  ),
  "plateau-weather-station": measure(
    "Air temperature",
    "°C",
    1,
    course("2 m", -41.2, 2.6, 6, 0.3),
    course("10 m", -38.4, 1.5, 6, 0.24),
  ),
  "snow-stakes": measure(
    "Snow height",
    "cm",
    1,
    course("Stakes 1 to 20", 42.6, 0.1, 7, 0.12),
    course("Stakes 21 to 40", 31.8, 0.1, 5, 0.1),
  ),
  "ozone-column": measure("Ozone", "DU", 0, course("Column", 214, 6, 38, 2.2)),
  "aerosol-sampler": measure(
    "Particles",
    "per cm³",
    0,
    course("Over 10 nm", 312, 44, 60, 14),
    course("Over 80 nm", 84, 9, 12, 4),
  ),
  "ice-flow": measure(
    "Movement",
    "m/day",
    2,
    course("Shelf edge", 1.86, 0.05, 0.02, 0.014),
    course("Grounding line", 0.74, 0.02, 0.01, 0.008),
  ),
  "core-scan": measure("Scanned", "m/day", 1, course("Core GLA-05", 14.2, 3.1, 1, 0.8)),
  "under-ice-current": measure(
    "Current",
    "cm/s",
    1,
    course("20 m", 8.4, 3.2, 0.6, 0.5),
    course("80 m", 5.1, 1.9, 0.4, 0.3),
  ),
  "tide-gauge": measure("Water level", "cm", 0, course("Cape Ansgar", 86, 41, 2, 2.4)),
  magnetometer: measure(
    "Change in the field",
    "nT",
    0,
    course("North", -18, 22, 4, 5),
    course("East", 9, 12, 3, 4),
  ),
  "cosmic-rays": measure("Counts", "per second", 1, course("Neutrons", 142.8, 0.9, -3, 0.9)),
  "weather-balloon": measure("Height reached", "km", 1, course("Balloon", 28.6, 1.2, 2, 0.7)),
  "station-weather": measure(
    "Air temperature",
    "°C",
    1,
    course("Mast, 2 m", -18.2, 2.1, 9, 0.3),
    course("Mast, 30 m", -16.9, 1.4, 9, 0.22),
  ),
  "krill-larvae": measure(
    "Water temperature",
    "°C",
    2,
    course("Tank 1", -1.12, 0.05, 0.02, 0.012),
    course("Tank 2", -0.48, 0.05, 0.02, 0.012),
  ),
  infrasound: measure("Air pressure waves", "Pa", 2, course("South hut", 0.18, 0.05, 0.01, 0.022)),
  "emperor-colony": measure(
    "Birds counted",
    "",
    0,
    course("Adults", 5120, 0, 900, 46),
    course("Chicks", 3840, 0, 300, 30),
  ),
  "all-sky-camera": measure("Sky brightness", "mag", 1, course("Zenith", 9.4, 2.8, -9, 0.2)),
});

export const measureOf = (experiment: Experiment): Measure =>
  measures[experiment.id] ?? measure(told("Values"), "", 1, course(experiment.name, 10, 1, 0, 0.3));

/** The measured values of an experiment, and the stretches without any. */
export function seriesOf(
  experiment: Experiment,
  range: Range,
): { times: number[]; series: Series[]; gaps: { from: number; to: number }[] } {
  const { length, step } = lengths[range];
  const count = Math.round(length / step) + 1;
  const start = Math.floor(now / step) * step - (count - 1) * step;
  const times = Array.from({ length: count }, (_, index) => start + index * step);
  const silent = experiment.state === "stopped" || experiment.state === "paused";
  const gaps = [
    ...(experiment.id === "firn-temperature" ? [loggerGap] : []),
    ...(silent ? [{ from: experiment.since, to: now }] : []),
  ].filter((gap) => gap.to > start);
  const { courses, digits } = measureOf(experiment);
  return {
    times,
    gaps: gaps.map((gap) => ({ from: Math.max(start, gap.from), to: gap.to })),
    series: courses.map((one) => {
      const random = seeded(`${experiment.id}-${one.label}-${range}`);
      let wander = 0;
      return {
        key: one.label,
        label: one.label,
        values: times.map((time) => {
          wander = wander * 0.94 + (random() - 0.5) * one.noise * 2.4;
          if (time < experiment.started || gaps.some((gap) => time > gap.from && time <= gap.to))
            return null;
          const phase = ((time % day) / day) * Math.PI * 2;
          const value =
            one.mean +
            ((time - now) / (60 * day)) * one.drift +
            Math.sin(phase - 2.1) * one.daily +
            wander;
          return Number(value.toFixed(digits + 1));
        }),
      };
    }),
  };
}

export function instrumentsOf(experiment: Experiment): Instrument[] {
  const { series } = seriesOf(experiment, "24h");
  const { unit, digits, courses } = measureOf(experiment);
  const random = seeded(`${experiment.id}-battery`);
  const stopped = experiment.state === "stopped";
  return [
    ...series.map((one, index): Instrument => {
      const latest = one.values.findLast((value) => value !== null);
      return {
        name: courses[index]?.label ?? one.label,
        place: experiment.place,
        state: experiment.state,
        value:
          stopped || latest === undefined || latest === null
            ? "–"
            : `${format.number(latest, digits)}${unit && ` ${unit}`}`,
        battery: stopped ? Math.floor(random() * 5) : 78 + Math.floor(random() * 20),
      };
    }),
    {
      name: told("Data logger"),
      place: experiment.place,
      state: stopped ? "stopped" : "recording",
      value: stopped ? "–" : told("4.1 GB free"),
      battery: stopped ? 11 : 97,
    },
  ];
}

export function notesOf(experiment: Experiment): Note[] {
  const first = experimentOf(experiment.id);
  return [...(experiment.log ?? []), ...(first ? told(earlierNotesOf(first)) : [])];
}
function earlierNotesOf(experiment: Experiment): Note[] {
  if (experiment.state === "stopped") {
    return [
      {
        at: experiment.since,
        who: null,
        what: "Stopped",
        detail: "No power at the three vaults",
        state: "stopped",
      },
      {
        at: now - 2 * day,
        who: "harada",
        what: "Batteries checked",
        detail: "Two of three below 20%",
      },
      { at: now - 18 * day, who: "harada", what: "Recording again", state: "recording" },
    ];
  }
  if (experiment.id === "firn-temperature") {
    return [
      {
        at: now - 8.1 * hour,
        who: null,
        what: "Recording again",
        detail: "1 h 24 min of readings missing",
        state: "recording",
      },
      {
        at: now - 9.5 * hour,
        who: null,
        what: "Stopped",
        detail: "The data logger restarted",
        state: "stopped",
      },
      {
        at: now - 3 * day,
        who: "brandt",
        what: "Data logger replaced",
        detail: "Memory was 96% full",
      },
      {
        at: now - 17 * day,
        who: "arrieta",
        what: "Lowest string moved",
        detail: "From 28 to 30 m",
      },
      { at: now - 31 * day, who: "arrieta", what: "Recording started", state: "recording" },
    ];
  }
  const latest: Note = {
    at: experiment.since,
    who: experiment.state === "gaps" ? null : experiment.lead,
    what: {
      recording: "Recording again",
      gaps: "Gaps in the readings",
      paused: "Paused",
      stopped: "Stopped",
    }[experiment.state],
    detail: experiment.reason,
    state: experiment.state,
  };
  return [
    latest,
    {
      at: experiment.since - 6 * day,
      who: experiment.lead,
      what: "Checked on site",
      detail: "Nothing to repair",
    },
    {
      at: experiment.since - 40 * day,
      who: experiment.lead,
      what: "Instruments compared",
      detail: "Within the limits",
    },
  ];
}
