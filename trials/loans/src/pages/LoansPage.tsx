import { Check, ChevronDown, Package, Plus, UserRound } from "lucide-react";
import { useMemo, useState } from "react";
import { useQuery } from "../app/router";
import { borrowerOf, known, objectOf, staffOf, store, useStore } from "../app/store";
import { KindMark } from "../components/KindMark";
import { LoanStateMark } from "../components/states";
import { Button, ButtonLink } from "../ledger/components/button";
import { Checkbox } from "../ledger/components/choice";
import { Field } from "../ledger/components/field";
import { Heartbeat } from "../ledger/components/heartbeat";
import { Menu } from "../ledger/components/menu";
import { Person } from "../ledger/components/person";
import { Select } from "../ledger/components/select";
import { BulkBar, type Column, Name, Table } from "../ledger/components/table";
import { toast } from "../ledger/components/toast";
import { ListPage } from "../ledger/recipes/list-page";
import { NoMatch } from "../ledger/recipes/states";
import { listLoans, loanCounts, loanFilters, sortOf } from "../logic/lists";
import { beatsInWords, loanBeats } from "../logic/loans";
import type { Loan } from "../logic/types";
import { loanStates, many, money, shortDay } from "../logic/words";
import { NewLoan } from "./NewLoan";

const { today, borrowers, staff } = known;

const columns: Column<Loan>[] = [
  {
    key: "loan",
    label: "Loan",
    width: "30%",
    sort: (loan) => loan.title,
    cell: (loan) => {
      const kind = objectOf(loan.objectIds[0] ?? "")?.kind;
      return (
        <Name
          name={loan.title}
          to={`/loans/${loan.id}`}
          mark={kind && <KindMark kind={kind} />}
          state={<LoanStateMark loan={loan} />}
          note={`${borrowerOf(loan.borrowerId)?.name}, ${loan.id}`}
        />
      );
    },
  },
  {
    key: "weeks",
    label: "Last 26 weeks",
    from: "narrow",
    phone: "under",
    cell: (loan) => {
      const beats = loanBeats(loan, today);
      return (
        <Heartbeat
          beats={beats}
          label={beatsInWords(beats, {
            fine: "away in order",
            partly: "outside the limits",
            wrong: "late",
            paused: "before it left",
          })}
        />
      );
    },
  },
  {
    key: "handler",
    label: "Handled by",
    from: "wide",
    phone: "hide",
    width: "13%",
    sort: (loan) => staffOf(loan.staffId)?.name ?? null,
    cell: (loan) => <Person name={staffOf(loan.staffId)?.name ?? "–"} />,
  },
  {
    key: "objects",
    label: "Objects",
    align: "end",
    from: "wide",
    phone: "hide",
    width: "6%",
    sort: (loan) => loan.objectIds.length,
    cell: (loan) => loan.objectIds.length,
  },
  {
    key: "insured",
    label: "Insured for",
    align: "end",
    from: "medium",
    phone: "hide",
    width: "9%",
    sort: (loan) => loan.value,
    cell: (loan) => money(loan.value),
  },
  {
    key: "begins",
    label: "Begins",
    align: "end",
    from: "medium",
    phone: "hide",
    width: "8%",
    sort: (loan) => loan.from,
    cell: (loan) => shortDay(loan.from, today),
  },
  {
    key: "ends",
    label: "Ends",
    align: "end",
    phone: "beside",
    width: "9%",
    sort: (loan) => loan.to,
    cell: (loan) => shortDay(loan.to, today),
  },
];

export function LoansPage({ adding = false }: { adding?: boolean }) {
  const { loans } = useStore();
  const [query, change] = useQuery("/loans");
  const [ticked, setTicked] = useState<string[]>([]);
  const filters = loanFilters(query);
  const { rows, counts } = useMemo(
    () => listLoans(loans, filters, known),
    [loans, query.toString()],
  );
  const sorted = sortOf(
    query,
    columns.filter((column) => column.sort).map((column) => column.key),
  );

  const chosen = ticked.filter((id) => rows.some((loan) => loan.id === id));
  const requested = rows.filter((loan) => chosen.includes(loan.id) && loan.stage === "requested");
  const on = [filters.borrower, filters.staff, filters.cancelled].filter(Boolean).length;
  const all = { state: null, q: null, borrower: null, staff: null, cancelled: null };

  const approve = () => {
    const { changed, undo } = store.take(
      requested.map((loan) => loan.id),
      "approve",
    );
    setTicked([]);
    toast(`${many(changed.length, "loan")} approved`, { undo: { label: "Undo", onUndo: undo } });
  };
  const handOver = (id: string, name: string) => {
    const { changed, undo } = store.handOver(chosen, id);
    setTicked([]);
    toast(`${many(changed.length, "loan")} handed over to ${name}`, {
      undo: { label: "Undo", onUndo: undo },
    });
  };

  return (
    <>
      <ListPage
        title="Loans"
        action={
          <ButtonLink kind="main" icon={Plus} to="/loans/new">
            New loan
          </ButtonLink>
        }
        search={{
          label: "Search loans",
          value: filters.typed,
          onChange: (typed) => change({ q: typed }, "replace"),
        }}
        filters={{
          label: "Filters",
          on,
          clear: {
            label: "Clear filters",
            onClear: () => change({ borrower: null, staff: null, cancelled: null }),
          },
          content: (
            <>
              <Field label="Borrower">
                <Select
                  options={[
                    { value: "", label: "All borrowers" },
                    ...borrowers.map((one) => ({ value: one.id, label: one.name })),
                  ]}
                  value={filters.borrower ?? ""}
                  onChange={(borrower) => change({ borrower })}
                />
              </Field>
              <Field label="Handled by">
                <Select
                  options={[
                    { value: "", label: "Everybody" },
                    ...staff.map((one) => ({ value: one.id, label: one.name })),
                  ]}
                  value={filters.staff ?? ""}
                  onChange={(id) => change({ staff: id })}
                />
              </Field>
              <Checkbox
                label="Show cancelled loans"
                checked={filters.cancelled}
                onChange={(shown) => change({ cancelled: shown ? "yes" : null })}
              />
            </>
          ),
        }}
        counts={{
          label: "Loans by state",
          chosen: filters.state,
          onChoose: (state) => change({ state }),
          counts: loanCounts.map((state) => ({
            key: state,
            label: loanStates[state].label,
            tone: loanStates[state].tone,
            value: counts[state],
          })),
        }}
      >
        {rows.length === 0 ? (
          <NoMatch
            icon={Package}
            title="No loan matches"
            what="The search and the filters leave nothing."
            clear={{ label: "Show all loans", onClear: () => change(all) }}
          />
        ) : (
          <Table
            label="Loans"
            rows={rows}
            rowId={(loan) => loan.id}
            columns={columns}
            open={(loan) => `/loans/${loan.id}`}
            sorted={sorted}
            onSort={(next) => change({ sort: next && `${next.down ? "-" : ""}${next.key}` })}
            chosen={{
              ids: chosen,
              onChange: setTicked,
              allLabel: "Tick all loans",
              label: (loan) => `Tick ${loan.title}`,
            }}
          />
        )}
        <BulkBar
          count={chosen.length}
          words={chosen.length === 1 ? "loan ticked" : "loans ticked"}
          clearLabel="Untick all"
          onClear={() => setTicked([])}
        >
          <Button icon={Check} disabled={requested.length === 0} onClick={approve}>
            {requested.length > 0 ? `Approve ${requested.length} requested` : "Approve"}
          </Button>
          <Menu
            trigger={
              <Button icon={UserRound}>
                Hand over
                <ChevronDown className="loans-caret" aria-hidden />
              </Button>
            }
            entries={staff.map((one) => ({
              label: one.name,
              note: one.role,
              onChoose: () => handOver(one.id, one.name),
            }))}
          />
        </BulkBar>
      </ListPage>
      <NewLoan open={adding} />
    </>
  );
}
