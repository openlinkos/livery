import {
  CircleX,
  ClipboardPlus,
  Ellipsis,
  Landmark,
  PackageCheck,
  PackageOpen,
  Stamp,
  Truck,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { listAddress } from "../app/router";
import { borrowerOf, known, objectOf, staffOf, store, useStore } from "../app/store";
import { KindMark } from "../components/KindMark";
import { Passage, type PassageStep } from "../components/Passage";
import { LoanStateMark } from "../components/states";
import { Button, IconButton } from "../ledger/components/button";
import { Confirm } from "../ledger/components/dialog";
import { Heartbeat } from "../ledger/components/heartbeat";
import { Menu } from "../ledger/components/menu";
import { Figures } from "../ledger/components/numbers";
import { Person } from "../ledger/components/person";
import { Panel, PanelRow, Timeline } from "../ledger/components/record";
import { State } from "../ledger/components/state";
import { type Column, Name, Table } from "../ledger/components/table";
import { toast } from "../ledger/components/toast";
import { ObjectPage } from "../ledger/recipes/object-page";
import { addDays, daysBetween } from "../logic/days";
import { beatsInWords, canCancel, daysLate, loanBeats, nextStep, stateOf } from "../logic/loans";
import type { CollectionObject, Loan, Report } from "../logic/types";
import { days, findings, fromToday, longDay, money, shortDay } from "../logic/words";
import { NewReport } from "./NewReport";

const { today } = known;

const steps = {
  approve: { label: "Approve", icon: Stamp, done: "approved" },
  pack: { label: "Record packing", icon: PackageCheck, done: "packed" },
  depart: { label: "Record departure", icon: Truck, done: "on its way" },
  arrive: { label: "Record arrival", icon: Landmark, done: "on display" },
  return: { label: "Record return", icon: PackageOpen, done: "returned" },
};

const objectColumns: Column<CollectionObject>[] = [
  {
    key: "object",
    label: "Object",
    cell: (object) => (
      <Name
        name={object.name}
        to={`/objects/${object.id}`}
        mark={<KindMark kind={object.kind} />}
        note={`${object.id}, ${object.maker}, ${object.made}`}
      />
    ),
  },
  {
    key: "place",
    label: "Place in the museum",
    from: "medium",
    phone: "under",
    width: "24%",
    cell: (object) => object.place,
  },
  {
    key: "climate",
    label: "Bears",
    from: "wide",
    phone: "hide",
    width: "24%",
    cell: ({ climate, light }) =>
      `${climate.dampFrom}–${climate.dampTo} %, ${climate.warmFrom}–${climate.warmTo} °C, ${light} lux`,
  },
  {
    key: "value",
    label: "Valued at",
    align: "end",
    phone: "beside",
    width: "12%",
    cell: (object) => money(object.value),
  },
];

const reportColumns: Column<Report>[] = [
  {
    key: "object",
    label: "Object",
    cell: (report) => {
      const { label, tone } = findings[report.finding];
      return (
        <Name
          name={objectOf(report.objectId)?.name ?? report.objectId}
          state={<State tone={tone} label={label} dot={report.finding === "unchanged"} />}
          note={report.occasion}
        />
      );
    },
  },
  {
    key: "remark",
    label: "Remark",
    from: "medium",
    phone: "hide",
    cell: (report) => <span className="loans-cut">{report.remark}</span>,
  },
  {
    key: "who",
    label: "Written by",
    from: "wide",
    phone: "hide",
    width: "16%",
    cell: (report) => <Person name={staffOf(report.staffId)?.name ?? "–"} />,
  },
  {
    key: "day",
    label: "Day",
    align: "end",
    phone: "beside",
    width: "11%",
    cell: (report) => shortDay(report.day, today),
  },
];

/** The six stages with the day of each. What has not happened shows the day that was agreed. */
function passageOf(loan: Loan): PassageStep[] {
  const order = ["requested", "approved", "packed", "under-way", "on-display", "returned"] as const;
  const at = order.indexOf(loan.stage as (typeof order)[number]);
  const late = daysLate(loan, today) > 0;
  const day = {
    requested: loan.requestedOn,
    approved: loan.approvedOn,
    packed: loan.packedOn,
    "under-way": loan.left,
    "on-display": loan.arrived ?? loan.from,
    returned: loan.returnedOn ?? loan.to,
  };
  const labels = {
    requested: "Requested",
    approved: "Approved",
    packed: "Packed",
    "under-way": "Left",
    "on-display": "On display",
    returned: "Back",
  };
  return order.map((stage, index) => ({
    label: labels[stage],
    day: day[stage] && shortDay(day[stage], today),
    at:
      stage === "returned" && late
        ? "wrong"
        : index < at || loan.stage === "returned"
          ? "done"
          : index === at
            ? "now"
            : "next",
  }));
}

export function LoanPage({ loan }: { loan: Loan }) {
  const { settings } = useStore();
  const [asking, setAsking] = useState(false);
  const [reporting, setReporting] = useState(false);
  const borrower = borrowerOf(loan.borrowerId);
  const handler = staffOf(loan.staffId);
  const objects = loan.objectIds.flatMap((id) => objectOf(id) ?? []);
  const state = stateOf(loan, today);
  const late = daysLate(loan, today);
  const beats = loanBeats(loan, today);
  const next = nextStep(loan);
  const alarm = loan.alarms.at(-1);
  const kind = objects[0]?.kind;

  const take = () => {
    if (!next) return;
    const { undo } = store.take([loan.id], next);
    toast(`${loan.title}: ${steps[next].done}`, { undo: { label: "Undo", onUndo: undo } });
  };
  const handOver = (id: string, name: string) => {
    const { undo } = store.handOver([loan.id], id);
    toast(`${loan.title} handed over to ${name}`, { undo: { label: "Undo", onUndo: undo } });
  };

  const time = () => {
    if (late)
      return {
        label: "Late by",
        value: late,
        unit: late === 1 ? "day" : "days",
        tone: "danger" as const,
        note: `Ended ${shortDay(loan.to, today)}`,
      };
    if (state === "returned" || state === "cancelled")
      return {
        label: "Lasted",
        value:
          state === "returned" && loan.left && loan.returnedOn
            ? daysBetween(loan.left, loan.returnedOn)
            : "–",
        unit: "days",
      };
    if (state === "on-display")
      return {
        label: "Ends in",
        value: daysBetween(today, loan.to),
        unit: "days",
        note: longDay(loan.to),
      };
    return {
      label: "Begins in",
      value: daysBetween(today, loan.from),
      unit: "days",
      note: longDay(loan.from),
    };
  };

  return (
    <>
      <ObjectPage
        back={{ to: listAddress("/loans"), label: "Loans" }}
        mark={kind && <KindMark kind={kind} size="large" />}
        name={loan.title}
        state={<LoanStateMark loan={loan} />}
        code={`${loan.id}, ${borrower?.name}`}
        facts={[
          { label: "Place", value: `${borrower?.city}, ${borrower?.country}` },
          { label: "Period", value: `${longDay(loan.from)} to ${longDay(loan.to)}` },
          {
            label: "Contact",
            value: (
              <a className="loans-mail" href={`mailto:${loan.email}`}>
                {loan.email}
              </a>
            ),
          },
          { label: "Handled by", value: <Person name={handler?.name ?? "–"} /> },
        ]}
        actions={
          <>
            {next && (
              <Button kind="main" icon={steps[next].icon} onClick={take}>
                {steps[next].label}
              </Button>
            )}
            <Menu
              trigger={<Button icon={UserRound}>Hand over</Button>}
              entries={known.staff
                .filter((one) => one.id !== loan.staffId)
                .map((one) => ({
                  label: one.name,
                  note: one.role,
                  onChoose: () => handOver(one.id, one.name),
                }))}
            />
            <Menu
              trigger={<IconButton edged label="More actions" icon={Ellipsis} />}
              entries={[
                { label: "Add report", icon: ClipboardPlus, onChoose: () => setReporting(true) },
                "line",
                {
                  label: "Cancel loan",
                  icon: CircleX,
                  danger: true,
                  disabled: !canCancel(loan),
                  onChoose: () => setAsking(true),
                },
              ]}
            />
          </>
        }
      >
        <Panel flush>
          <PanelRow
            title="Last 26 weeks"
            note={late ? `Late since ${shortDay(addDays(loan.to, 1), today)}` : undefined}
          >
            <Heartbeat
              large
              beats={beats}
              label={beatsInWords(beats, {
                fine: "away in order",
                partly: "outside the limits",
                wrong: "late",
                paused: "before it left",
              })}
              ends={[shortDay(String(beats[0]?.id), today), "This week"]}
            />
          </PanelRow>
          <Figures
            figures={[
              time(),
              { label: "Objects", value: objects.length },
              { label: "Insured for", value: money(loan.value) },
              {
                label: "Humidity",
                value: `${loan.climate.dampFrom}–${loan.climate.dampTo}`,
                unit: "%",
                note:
                  alarm && daysBetween(alarm.day, today) <= 7
                    ? `Exceeded ${fromToday(alarm.day, today)}`
                    : "agreed",
                tone:
                  alarm && daysBetween(alarm.day, today) <= 7 && late === 0 ? "warning" : undefined,
              },
              {
                label: "Temperature",
                value: `${loan.climate.warmFrom}–${loan.climate.warmTo}`,
                unit: "°C",
                note: "agreed",
              },
              {
                label: state === "requested" ? "Waits for" : "Reports",
                value:
                  state === "requested"
                    ? daysBetween(loan.requestedOn, today)
                    : loan.reports.length,
                unit: state === "requested" ? "days" : undefined,
                note: state === "requested" ? `Answer within ${days(settings.answer)}` : undefined,
              },
            ]}
          />
          {loan.stage !== "cancelled" && (
            <PanelRow title="Course">
              <Passage label="Course of the loan" steps={passageOf(loan)} />
            </PanelRow>
          )}
        </Panel>
        {loan.notes && (
          <Panel title="Notes">
            <p className="loans-note">{loan.notes}</p>
          </Panel>
        )}
        <Panel title="Objects" flush>
          <Table
            label="Objects of this loan"
            rows={objects}
            rowId={(object) => object.id}
            columns={objectColumns}
            open={(object) => `/objects/${object.id}`}
          />
        </Panel>
        <Panel
          title="Condition reports"
          flush
          actions={
            <Button small icon={ClipboardPlus} onClick={() => setReporting(true)}>
              Add report
            </Button>
          }
        >
          {loan.reports.length === 0 ? (
            <p className="loans-none">
              No report yet. The first is written when the objects are packed.
            </p>
          ) : (
            <Table
              label="Condition reports"
              rows={[...loan.reports].reverse()}
              rowId={(report) => report.id}
              columns={reportColumns}
              unfold={{
                label: (report) =>
                  `Report on ${objectOf(report.objectId)?.name}, ${report.occasion.toLowerCase()}`,
                content: (report) => <p className="loans-note">{report.remark}</p>,
              }}
            />
          )}
        </Panel>
        <Panel title="What happened">
          <Timeline
            entries={[...loan.events].reverse().map((event) => ({
              id: event.id,
              time: shortDay(event.day, today),
              what: event.what,
              detail: event.detail,
              who: event.who,
              tone: event.tone,
            }))}
          />
        </Panel>
      </ObjectPage>
      <Confirm
        open={asking}
        onClose={() => setAsking(false)}
        title={`Cancel ${loan.title}?`}
        what={`${borrower?.name} is told at once, and the objects are free for others. This cannot be taken back.`}
        confirm="Cancel loan"
        cancel="Keep loan"
        onConfirm={() => {
          store.take([loan.id], "cancel");
          toast(`${loan.title} cancelled`);
        }}
      />
      <NewReport loan={loan} open={reporting} onClose={() => setReporting(false)} />
    </>
  );
}
