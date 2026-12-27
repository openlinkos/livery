import type { Day } from "./days";

export type Kind =
  "model" | "chart" | "instrument" | "painting" | "fitting" | "textile" | "photograph";

export interface Climate {
  /** Relative humidity in per cent. */
  dampFrom: number;
  dampTo: number;
  /** Degrees Celsius. */
  warmFrom: number;
  warmTo: number;
}

export interface CollectionObject {
  /** The inventory number: the year it came in, and its number in that year. */
  id: string;
  name: string;
  kind: Kind;
  made: number;
  maker: string;
  size: string;
  /** Where it stands when it is not away. */
  place: string;
  value: number;
  climate: Climate;
  /** The most light it bears, in lux. */
  light: number;
  condition: "Good" | "Fair" | "Fragile";
  /** Why it is never lent. */
  kept?: string;
  treatment?: { since: Day; until: Day; what: string };
  note: string;
}

export interface Borrower {
  id: string;
  name: string;
  city: string;
  country: string;
  contact: string;
  email: string;
}

export interface Staff {
  id: string;
  name: string;
  role: string;
}

/** Where a loan is in its course. "Late" is no stage: it follows from the days. */
export type Stage =
  "requested" | "approved" | "packed" | "under-way" | "on-display" | "returned" | "cancelled";
export type LoanState = Stage | "late";

/** In order, to be looked at soon, wrong, under way, or none of these. */
export type Tone = "success" | "warning" | "danger" | "info" | "neutral";

/** How one week of a loan or of an object went. */
export interface Beat {
  id: string;
  tone: "fine" | "partly" | "wrong" | "paused" | "away" | "none";
  words: string;
}

export type Finding = "unchanged" | "changed" | "damaged";
export type Occasion = "Before departure" | "On arrival" | "During the loan" | "After return";

export interface Report {
  id: string;
  day: Day;
  objectId: string;
  occasion: Occasion;
  finding: Finding;
  remark: string;
  staffId: string;
}

export interface LoanEvent {
  id: string;
  day: Day;
  what: string;
  detail?: string;
  /** The name of the person, of the museum or of the borrower. */
  who?: string;
  tone?: "success" | "warning" | "danger" | "neutral";
}

export interface Alarm {
  day: Day;
  words: string;
}

export interface Loan {
  id: string;
  /** The exhibition for which the objects are asked. */
  title: string;
  borrowerId: string;
  email: string;
  staffId: string;
  objectIds: string[];
  from: Day;
  to: Day;
  /** What the borrower insures the objects for, in euros. */
  value: number;
  climate: Climate;
  notes: string;
  stage: Stage;
  requestedOn: Day;
  approvedOn?: Day;
  packedOn?: Day;
  left?: Day;
  arrived?: Day;
  returnedOn?: Day;
  /** The days on which the borrower's readings were outside the limits. */
  alarms: Alarm[];
  events: LoanEvent[];
  reports: Report[];
}

export interface Courier {
  id: string;
  name: string;
  email: string;
  phone: string;
  travels: "road" | "air" | "sea";
}

export interface Settings extends Climate {
  /** Days between the request and the first day of a loan. */
  notice: number;
  /** Months. */
  longest: number;
  /** Days within which a request is answered. */
  answer: number;
  remind: boolean;
  /** Days before the end of a loan. */
  remindBefore: number;
  weekly: boolean;
}
