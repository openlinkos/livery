import { Plus } from "lucide-react";
import { listAddress } from "../app/router";
import { borrowerOf, known, useStore } from "../app/store";
import { KindMark } from "../components/KindMark";
import { LoanStateMark, ObjectStateMark } from "../components/states";
import { ButtonLink } from "../ledger/components/button";
import { Heartbeat } from "../ledger/components/heartbeat";
import { Figures } from "../ledger/components/numbers";
import { Callout, Copy, Facts, Panel, PanelRow } from "../ledger/components/record";
import { type Column, Name, Table } from "../ledger/components/table";
import { ObjectPage as Recipe } from "../ledger/recipes/object-page";
import { daysBetween } from "../logic/days";
import { beatsInWords, loansOf, objectBeats, stateOf, whereIs } from "../logic/loans";
import type { CollectionObject, Loan } from "../logic/types";
import { kinds, longDay, money, shortDay } from "../logic/words";

const { today } = known;

const columns: Column<Loan>[] = [
  {
    key: "loan",
    label: "Loan",
    cell: (loan) => (
      <Name
        name={loan.title}
        to={`/loans/${loan.id}`}
        state={<LoanStateMark loan={loan} />}
        note={`${borrowerOf(loan.borrowerId)?.name}, ${loan.id}`}
      />
    ),
  },
  {
    key: "city",
    label: "Place",
    from: "medium",
    phone: "hide",
    width: "22%",
    cell: (loan) => {
      const borrower = borrowerOf(loan.borrowerId);
      return `${borrower?.city}, ${borrower?.country}`;
    },
  },
  {
    key: "from",
    label: "Begins",
    align: "end",
    from: "narrow",
    phone: "hide",
    width: "14%",
    sort: (loan) => loan.from,
    cell: (loan) => longDay(loan.from),
  },
  {
    key: "to",
    label: "Ends",
    align: "end",
    phone: "beside",
    width: "14%",
    sort: (loan) => loan.to,
    cell: (loan) => longDay(loan.to),
  },
];

export function ObjectPage({ object }: { object: CollectionObject }) {
  const { loans } = useStore();
  const { state, loan } = whereIs(object, loans, today);
  const own = loansOf(object.id, loans);
  const lent = own.filter((one) => one.left);
  const away = lent.reduce(
    (sum, one) => sum + daysBetween(one.left ?? one.from, one.returnedOn ?? today),
    0,
  );
  const beats = objectBeats(object, loans, today);
  const borrower = loan && borrowerOf(loan.borrowerId);
  const where =
    loan && borrower && state !== "packed"
      ? `${borrower.name}, ${borrower.city}`
      : state === "packed"
        ? "Packing room"
        : object.place;
  const { climate } = object;
  return (
    <Recipe
      back={{ to: listAddress("/objects"), label: "Objects" }}
      mark={<KindMark kind={object.kind} size="large" />}
      name={object.name}
      state={<ObjectStateMark object={object} loans={loans} />}
      code={<Copy value={object.id} label="Copy the number" copied="Copied" />}
      facts={[
        { label: "Where it is", value: where },
        { label: "Kind", value: kinds[object.kind] },
        { label: "Made", value: `${object.made}, ${object.maker}` },
        { label: "Size", value: object.size },
      ]}
      actions={
        !object.kept && (
          <ButtonLink kind="main" icon={Plus} to={`/loans/new?object=${object.id}`}>
            Lend this object
          </ButtonLink>
        )
      }
    >
      {object.kept && <Callout>Not lent. {object.kept}</Callout>}
      {state === "treatment" && object.treatment && (
        <Callout tone="warning">
          {object.treatment.what}, until {longDay(object.treatment.until)}.
        </Callout>
      )}
      <Panel flush>
        <PanelRow title="Last 26 weeks">
          <Heartbeat
            large
            beats={beats}
            label={beatsInWords(beats, {
              fine: "in its place",
              away: "lent",
              partly: "in treatment",
              wrong: "late",
            })}
            ends={[shortDay(String(beats[0]?.id), today), "This week"]}
          />
        </PanelRow>
        <Figures
          figures={[
            { label: "Lent", value: lent.length, unit: lent.length === 1 ? "time" : "times" },
            { label: "Away in all", value: away, unit: away === 1 ? "day" : "days" },
            {
              label: "Back in",
              value: loan
                ? stateOf(loan, today) === "late"
                  ? "–"
                  : daysBetween(today, loan.to)
                : "–",
              unit: "days",
              note:
                loan &&
                (stateOf(loan, today) === "late"
                  ? `Was due ${shortDay(loan.to, today)}`
                  : longDay(loan.to)),
            },
            { label: "Valued at", value: money(object.value) },
            { label: "Humidity", value: `${climate.dampFrom}–${climate.dampTo}`, unit: "%" },
            { label: "Light", value: object.light, unit: "lux", note: "at most" },
          ]}
        />
      </Panel>
      <Panel title="Loans" note={own.length > 0 ? undefined : "none yet"} flush={own.length > 0}>
        {own.length === 0 ? (
          <p className="loans-note">It has not left the museum since records are kept here.</p>
        ) : (
          <Table
            label="Loans of this object"
            rows={own}
            rowId={(one) => one.id}
            columns={columns}
            open={(one) => `/loans/${one.id}`}
          />
        )}
      </Panel>
      <Panel title="Handling">
        <Facts
          facts={[
            { label: "To note", value: object.note },
            { label: "Condition", value: object.condition },
            { label: "Temperature", value: `${climate.warmFrom} to ${climate.warmTo} °C` },
            { label: "Usual place", value: object.place },
          ]}
        />
      </Panel>
    </Recipe>
  );
}
