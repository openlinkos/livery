import { addDays, type Day } from "../logic/days";
import type {
  Alarm,
  Climate,
  Finding,
  Kind,
  Loan,
  LoanEvent,
  Occasion,
  Report,
  Stage,
} from "../logic/types";
import { objects } from "./objects";
import { borrowers, staff } from "./people";

interface Written {
  id: string;
  title: string;
  borrower: string;
  staff: string;
  objects: string[];
  from: Day;
  to: Day;
  stage: Stage;
  requested: Day;
  approved?: Day;
  packed?: Day;
  left?: Day;
  arrived?: Day;
  returned?: Day;
  cancelled?: Day;
  climate?: Partial<Climate>;
  notes: string;
  alarms?: Alarm[];
  more?: Omit<LoanEvent, "id">[];
}

const finding = (loan: string, object: string, occasion: Occasion, what: Finding, remark: string) =>
  [`${loan}/${object}/${occasion}`, { finding: what, remark }] as const;

/** The reports in which something had changed. In all others the object is as it was. */
const found = new Map([
  finding(
    "2026-018",
    "1908-14",
    "On arrival",
    "changed",
    "Two ratlines of the mizzen have come loose. Tied back with thread by the borrower, after a call.",
  ),
  finding(
    "2026-022",
    "1904-16",
    "On arrival",
    "unchanged",
    "The crack in the third shade glass is as long as before, 11 mm.",
  ),
  finding(
    "2026-024",
    "1955-30",
    "On arrival",
    "unchanged",
    "All 24 plates there. Plate 17 lies as it was packed.",
  ),
  finding(
    "2026-012",
    "1934-07",
    "On arrival",
    "damaged",
    "One oar broken at the blade, in transit. Both parts are kept with the model.",
  ),
  finding(
    "2026-031",
    "1986-07",
    "Before departure",
    "changed",
    "Another two threads loose at the left cuff. Secured on a net before packing.",
  ),
  finding("2026-003", "1902-03", "After return", "unchanged", "No fading against the grey scale."),
  finding(
    "2025-051",
    "1915-27",
    "After return",
    "changed",
    "A new wave at the upper edge, 3 cm. Pressed for two weeks, now flat.",
  ),
  finding(
    "2026-007",
    "1920-15",
    "After return",
    "unchanged",
    "Frame scratched at the lower right, retouched the same day.",
  ),
  finding(
    "2026-015",
    "1960-04",
    "After return",
    "changed",
    "The engine turns stiffly. Cleaned and oiled.",
  ),
]);

const asItWas: Record<Kind, string> = {
  model: "Rigging complete, no loose parts.",
  chart: "Lies flat, colours as in the photograph.",
  instrument: "Runs freely, nothing missing.",
  painting: "Canvas taut, no loss of paint.",
  fitting: "Surface firm, old cracks unchanged.",
  textile: "No new wear at the folds.",
  photograph: "Surface clean, corners sound.",
};

const written: Written[] = [
  {
    id: "2026-018",
    title: "Salt and Sail",
    borrower: "skerrow",
    staff: "tobias",
    objects: ["1908-14"],
    from: "2026-06-08",
    to: "2026-10-04",
    stage: "on-display",
    requested: "2026-02-19",
    approved: "2026-03-05",
    packed: "2026-06-01",
    left: "2026-06-03",
    arrived: "2026-06-04",
    notes:
      "The ferry does not take a crate over 1.2 metres in a wind above 7. Two crossings were cancelled last week.",
    more: [
      {
        day: "2026-10-07",
        what: "Reminder sent",
        detail: "To Fiona Baird, by e-mail",
        who: "Tobias Renn",
      },
      {
        day: "2026-10-12",
        what: "Called the borrower",
        detail: "The ferry is booked for 15 October, if the wind allows",
        who: "Tobias Renn",
      },
    ],
  },
  {
    id: "2026-022",
    title: "Reading the Stars",
    borrower: "kelmouth",
    staff: "ines",
    objects: ["1904-16", "1904-17"],
    from: "2026-05-11",
    to: "2026-10-09",
    stage: "on-display",
    requested: "2026-01-23",
    approved: "2026-02-04",
    packed: "2026-05-04",
    left: "2026-05-06",
    arrived: "2026-05-06",
    notes:
      "Both in one case. The octant came with a copy of its ivory licence, which goes back with it.",
    alarms: [{ day: "2026-07-29", words: "Humidity 58 % for nine hours" }],
    more: [
      {
        day: "2026-10-12",
        what: "Reminder sent",
        detail: "To Harriet Sloane, by e-mail",
        who: "Ines Halvard",
      },
    ],
  },
  {
    id: "2026-024",
    title: "Whalers of the North",
    borrower: "tromvik",
    staff: "callum",
    objects: ["1955-30", "1974-25"],
    from: "2026-06-22",
    to: "2026-10-21",
    stage: "on-display",
    requested: "2026-01-12",
    approved: "2026-01-30",
    packed: "2026-06-11",
    left: "2026-06-15",
    arrived: "2026-06-18",
    climate: { dampFrom: 35, dampTo: 48 },
    notes: "The plates come back in a cooled van. It is booked for 22 October.",
  },
  {
    id: "2026-027",
    title: "Colour on the Quay",
    borrower: "ostermoor",
    staff: "shirin",
    objects: ["1919-08", "1995-18"],
    from: "2026-07-13",
    to: "2027-01-17",
    stage: "on-display",
    requested: "2025-11-20",
    approved: "2025-12-09",
    packed: "2026-07-02",
    left: "2026-07-06",
    arrived: "2026-07-08",
    notes: "Hung at 150 cm. The museum prints Dock Strike on the cover of its catalogue.",
  },
  {
    id: "2026-029",
    title: "Small Ships",
    borrower: "vlierhaven",
    staff: "tobias",
    objects: ["1923-31", "1949-08"],
    from: "2026-08-03",
    to: "2026-11-29",
    stage: "on-display",
    requested: "2026-03-30",
    approved: "2026-04-14",
    packed: "2026-07-27",
    left: "2026-07-29",
    arrived: "2026-07-30",
    notes: "The plan is shown under a cloth that visitors lift.",
    alarms: [
      { day: "2026-09-02", words: "Humidity 58 % for four hours" },
      { day: "2026-10-12", words: "Humidity 63 % since the morning" },
    ],
  },
  {
    id: "2026-031",
    title: "Women at Sea",
    borrower: "saint-aubrec",
    staff: "shirin",
    objects: ["1890-05", "1920-15", "1986-07"],
    from: "2026-08-17",
    to: "2027-02-14",
    stage: "on-display",
    requested: "2025-12-01",
    approved: "2026-01-08",
    packed: "2026-08-06",
    left: "2026-08-10",
    arrived: "2026-08-12",
    notes: "The jacket is changed for a photograph after three months, on 16 November.",
  },
  {
    id: "2026-033",
    title: "Signals",
    borrower: "fenwick",
    staff: "pieter",
    objects: ["1969-02", "1989-03"],
    from: "2026-09-07",
    to: "2026-12-20",
    stage: "on-display",
    requested: "2026-05-04",
    approved: "2026-05-15",
    packed: "2026-09-01",
    left: "2026-09-03",
    arrived: "2026-09-03",
    notes: "Twelve of the forty flags are hung at a time, for three weeks each.",
  },
  {
    id: "2026-012",
    title: "Two Centuries of Rescue",
    borrower: "ballyrone",
    staff: "maud",
    objects: ["1934-07", "1979-41"],
    from: "2026-03-02",
    to: "2026-12-06",
    stage: "on-display",
    requested: "2025-10-16",
    approved: "2025-11-03",
    packed: "2026-02-20",
    left: "2026-02-23",
    arrived: "2026-02-25",
    notes:
      "The broken oar is mended here after the return. The borrower's insurer has agreed to pay.",
    alarms: [
      { day: "2026-06-24", words: "26 °C for a day, the cooling was off" },
      { day: "2026-06-30", words: "25 °C for six hours" },
    ],
  },
  {
    id: "2026-036",
    title: "The Long Haul",
    borrower: "hallesund",
    staff: "callum",
    objects: ["1911-02", "1958-11", "1972-06"],
    from: "2026-10-19",
    to: "2027-03-28",
    stage: "under-way",
    requested: "2026-04-27",
    approved: "2026-05-18",
    packed: "2026-10-08",
    left: "2026-10-12",
    notes: "By lorry and ferry. The driver calls when the ferry has landed.",
  },
  {
    id: "2026-038",
    title: "Harbour Light",
    borrower: "porto-cerasa",
    staff: "ines",
    objects: ["1896-02", "1963-09"],
    from: "2026-10-20",
    to: "2027-01-31",
    stage: "under-way",
    requested: "2026-05-11",
    approved: "2026-06-02",
    packed: "2026-10-09",
    left: "2026-10-13",
    notes: "Two drivers, no night stop outside a guarded depot.",
  },
  {
    id: "2026-039",
    title: "Carved to Go to Sea",
    borrower: "vila-arenosa",
    staff: "pieter",
    objects: ["1890-06", "1953-14"],
    from: "2026-10-26",
    to: "2027-04-11",
    stage: "packed",
    requested: "2026-03-09",
    approved: "2026-04-02",
    packed: "2026-10-13",
    notes: "The Black Prince needs the crane at the west door, on a dry day.",
  },
  {
    id: "2026-041",
    title: "Dazzle",
    borrower: "ostermoor",
    staff: "callum",
    objects: ["1978-22"],
    from: "2026-10-19",
    to: "2027-02-28",
    stage: "packed",
    requested: "2026-06-15",
    approved: "2026-06-29",
    packed: "2026-10-12",
    notes: "Collected on 16 October, between 9 and 11.",
  },
  {
    id: "2026-042",
    title: "Rope, Tar and Canvas",
    borrower: "dunmarsh",
    staff: "tobias",
    objects: ["1999-12"],
    from: "2026-11-02",
    to: "2027-03-07",
    stage: "approved",
    requested: "2026-07-06",
    approved: "2026-07-21",
    notes: "Owen Pryce fetches it himself.",
  },
  {
    id: "2026-043",
    title: "Steam on the Estuary",
    borrower: "fenwick",
    staff: "pieter",
    objects: ["1960-04"],
    from: "2026-10-19",
    to: "2027-02-21",
    stage: "approved",
    requested: "2026-06-22",
    approved: "2026-07-10",
    notes: "The plinth goes with the model.",
  },
  {
    id: "2026-045",
    title: "The Ice Route",
    borrower: "tromvik",
    staff: "shirin",
    objects: ["1966-33"],
    from: "2026-12-07",
    to: "2027-05-30",
    stage: "approved",
    requested: "2026-08-17",
    approved: "2026-09-08",
    notes: "Both sides are to be seen, so it is hung in a double frame.",
  },
  {
    id: "2026-046",
    title: "Mapping the Flats",
    borrower: "kelmouth",
    staff: "ines",
    objects: ["1902-03", "1915-27"],
    from: "2027-01-11",
    to: "2027-05-02",
    stage: "requested",
    requested: "2026-09-28",
    notes: "Asks whether the survey may be shown without its glass. It may not.",
  },
  {
    id: "2026-047",
    title: "Storm Warning",
    borrower: "skerrow",
    staff: "tobias",
    objects: ["1944-01"],
    from: "2027-02-01",
    to: "2027-06-27",
    stage: "requested",
    requested: "2026-10-05",
    notes: "The doors at Skerrow are 118 cm wide. The frame is 126 cm.",
  },
  {
    id: "2026-048",
    title: "Launch Day",
    borrower: "hallesund",
    staff: "maud",
    objects: ["2003-16", "2011-05"],
    from: "2027-03-08",
    to: "2027-08-29",
    stage: "requested",
    requested: "2026-10-09",
    notes: "Six months are too long for the silver prints. Offer copies for the second half.",
  },
  {
    id: "2026-049",
    title: "Home from the Banks",
    borrower: "ballyrone",
    staff: "maud",
    objects: ["1931-05"],
    from: "2027-01-25",
    to: "2027-04-25",
    stage: "requested",
    requested: "2026-10-12",
    notes: "",
  },
  {
    id: "2026-003",
    title: "Under Northern Skies",
    borrower: "tromvik",
    staff: "shirin",
    objects: ["1937-20", "1926-12"],
    from: "2026-01-19",
    to: "2026-05-17",
    stage: "returned",
    requested: "2025-08-25",
    approved: "2025-09-11",
    packed: "2026-01-09",
    left: "2026-01-12",
    arrived: "2026-01-15",
    returned: "2026-05-15",
    notes: "",
  },
  {
    id: "2025-051",
    title: "Paper Seas",
    borrower: "vlierhaven",
    staff: "ines",
    objects: ["1902-03", "1915-27"],
    from: "2025-11-10",
    to: "2026-04-26",
    stage: "returned",
    requested: "2025-06-02",
    approved: "2025-06-20",
    packed: "2025-11-03",
    left: "2025-11-05",
    arrived: "2025-11-06",
    returned: "2026-05-06",
    notes: "Ten days late, because the van was in a workshop.",
  },
  {
    id: "2026-007",
    title: "The Captain's Table",
    borrower: "ballyrone",
    staff: "tobias",
    objects: ["1904-16", "1920-15"],
    from: "2026-02-02",
    to: "2026-04-28",
    stage: "returned",
    requested: "2025-09-29",
    approved: "2025-10-13",
    packed: "2026-01-23",
    left: "2026-01-26",
    arrived: "2026-01-28",
    returned: "2026-04-27",
    notes: "",
  },
  {
    id: "2026-015",
    title: "Lines of a Hull",
    borrower: "hallesund",
    staff: "callum",
    objects: ["1911-02", "1960-04"],
    from: "2026-04-13",
    to: "2026-08-30",
    stage: "returned",
    requested: "2025-12-15",
    approved: "2026-01-19",
    packed: "2026-04-02",
    left: "2026-04-07",
    arrived: "2026-04-09",
    returned: "2026-08-28",
    alarms: [{ day: "2026-07-15", words: "24 °C for three days" }],
    notes: "",
  },
  {
    id: "2026-035",
    title: "Deep Water",
    borrower: "porto-cerasa",
    staff: "callum",
    objects: ["1972-06"],
    from: "2026-11-09",
    to: "2027-02-07",
    stage: "cancelled",
    requested: "2026-06-08",
    approved: "2026-06-26",
    cancelled: "2026-09-21",
    notes: "The exhibition was given up. The sounding machine went to Hallesund instead.",
  },
];

const nameOf = (id: string) => staff.find((one) => one.id === id)?.name ?? "";
const objectOf = (id: string) => {
  const object = objects.find((one) => one.id === id);
  if (!object) throw new Error(`There is no object ${id}`);
  return object;
};

/** Limits that all the objects of a loan bear. */
export function commonClimate(ids: string[]): Climate {
  const all = ids.map((id) => objectOf(id).climate);
  return {
    dampFrom: Math.max(...all.map((one) => one.dampFrom)),
    dampTo: Math.min(...all.map((one) => one.dampTo)),
    warmFrom: Math.max(...all.map((one) => one.warmFrom)),
    warmTo: Math.min(...all.map((one) => one.warmTo)),
  };
}

function reportsOf(loan: Written): Report[] {
  const made: Report[] = [];
  const add = (day: Day | undefined, occasion: Occasion, staffId: string) => {
    if (!day) return;
    for (const objectId of loan.objects) {
      const special = found.get(`${loan.id}/${objectId}/${occasion}`);
      made.push({
        id: `${loan.id}-${made.length + 1}`,
        day,
        objectId,
        occasion,
        finding: special?.finding ?? "unchanged",
        remark: special?.remark ?? asItWas[objectOf(objectId).kind],
        staffId,
      });
    }
  };
  add(loan.packed, "Before departure", "maud");
  add(loan.arrived, "On arrival", loan.staff === "callum" ? "pieter" : "maud");
  add(loan.returned && addDays(loan.returned, 1), "After return", "maud");
  return made;
}

function eventsOf(loan: Written): LoanEvent[] {
  const borrower = borrowers.find((one) => one.id === loan.borrower);
  const steps: (Omit<LoanEvent, "id" | "day"> & { day?: Day })[] = [
    {
      day: loan.requested,
      what: "Requested",
      detail: `By ${borrower?.contact}, ${borrower?.name}`,
      who: nameOf(loan.staff),
    },
    {
      day: loan.approved,
      what: "Approved",
      detail: "The agreement was sent",
      who: "Shirin Adeyemi",
      tone: "success",
    },
    {
      day: loan.packed,
      what: "Packed",
      detail: "Condition written down before the lids were closed",
      who: "Pieter Lund",
    },
    { day: loan.left, what: "Left the museum", detail: `To ${borrower?.city}`, who: "Callum Weir" },
    {
      day: loan.arrived,
      what: "Arrived",
      detail: `Received by ${borrower?.contact}`,
      who: nameOf(loan.staff),
      tone: "success",
    },
    {
      day: loan.returned,
      what: "Returned",
      detail: "Unpacked after a day of rest",
      who: "Pieter Lund",
      tone: "success",
    },
    {
      day: loan.cancelled,
      what: "Cancelled",
      detail: "By the borrower",
      who: nameOf(loan.staff),
      tone: "neutral",
    },
    ...(loan.alarms ?? []).map((alarm) => ({
      day: alarm.day,
      what: "Outside the limits",
      detail: alarm.words,
      tone: "warning" as const,
    })),
    ...(loan.more ?? []),
  ];
  return steps
    .filter((step): step is Omit<LoanEvent, "id"> => step.day !== undefined)
    .sort((one, other) => one.day.localeCompare(other.day))
    .map((step, index) => ({ ...step, id: `${loan.id}-e${index + 1}` }));
}

const roundUp = (value: number) => Math.ceil(value / 1000) * 1000;

export const loans: Loan[] = written.map((loan) => ({
  id: loan.id,
  title: loan.title,
  borrowerId: loan.borrower,
  email: borrowers.find((one) => one.id === loan.borrower)?.email ?? "",
  staffId: loan.staff,
  objectIds: loan.objects,
  from: loan.from,
  to: loan.to,
  value: roundUp(loan.objects.reduce((sum, id) => sum + objectOf(id).value, 0) * 1.1),
  climate: { ...commonClimate(loan.objects), ...loan.climate },
  notes: loan.notes,
  stage: loan.stage,
  requestedOn: loan.requested,
  approvedOn: loan.approved,
  packedOn: loan.packed,
  left: loan.left,
  arrived: loan.arrived,
  returnedOn: loan.returned,
  alarms: loan.alarms ?? [],
  events: eventsOf(loan),
  reports: reportsOf(loan),
}));
