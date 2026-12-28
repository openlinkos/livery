import { useState } from "react";
import { kindMarks } from "../app/kinds";
import { borrowerOf, known, objectOf, useStore } from "../app/store";
import { BarChart } from "../ledger/components/charts";
import {
  Courses,
  Ranking,
  OverviewPage as Recipe,
  ShortList,
} from "../ledger/recipes/overview-page";
import { dayOf, daysBetween, timeOf } from "../logic/days";
import { isAway, whereIs } from "../logic/loans";
import { journeys, needs, type Week, weeksOf } from "../logic/overview";
import { fromToday, money, shortDay } from "../logic/words";

const { today, objects } = known;

const charts: Record<
  string,
  { parts: string[]; values: (week: Week) => number[]; write: (value: number) => string }
> = {
  objects: {
    parts: ["At a borrower", "On its way"],
    values: (week) => [week.atBorrowers, week.underWay],
    write: String,
  },
  loans: { parts: ["Loans out"], values: (week) => [week.loansOut], write: String },
  value: {
    parts: ["Insured value away"],
    values: (week) => [week.value],
    write: (value) => (value === 0 ? "0" : `€${Math.round(value / 1000)}k`),
  },
  requests: { parts: ["Requests"], values: (week) => [week.requests], write: String },
};

export function OverviewPage() {
  const { loans, settings, couriers } = useStore();
  const [chosen, setChosen] = useState("objects");
  const weeks = weeksOf(loans, today);
  const now = weeks.at(-1);
  const before = weeks.at(-5);
  const chart = charts[chosen] ?? charts.objects;
  if (!now || !before || !chart) return null;

  const all = needs(loans, today, settings);
  const waiting = all.filter((need) => need.tone);
  const soon = journeys(loans, today, 14);
  const requests = (from: number, to: number) =>
    weeks.slice(from, to).reduce((sum, week) => sum + week.requests, 0);

  const away = loans.filter(isAway);
  const byBorrower = known.borrowers
    .map((borrower) => ({
      borrower,
      amount: away
        .filter((loan) => loan.borrowerId === borrower.id)
        .reduce((sum, loan) => sum + loan.objectIds.length, 0),
    }))
    .filter((one) => one.amount > 0)
    .sort((one, other) => other.amount - one.amount)
    .slice(0, 5);
  const dearest = [...away].sort((one, other) => other.value - one.value).slice(0, 5);
  const states = objects.map((object) => whereIs(object, loans, today).state);

  const objectsOf = (loan: (typeof loans)[number]) => {
    const kind = objectOf(loan.objectIds[0] ?? "")?.kind;
    return kind && kindMarks[kind].icon;
  };

  return (
    <Recipe
      title="Overview"
      main={
        <>
          <Courses
            label="What the chart shows"
            chosen={chosen}
            onChoose={setChosen}
            courses={[
              {
                key: "objects",
                label: "Objects away",
                value: now.atBorrowers + now.underWay,
                before: `${before.atBorrowers + before.underWay} four weeks ago`,
              },
              {
                key: "loans",
                label: "Loans out",
                value: now.loansOut,
                before: `${before.loansOut} four weeks ago`,
              },
              {
                key: "value",
                label: "Insured value away",
                value: Math.round(now.value / 1000),
                unit: "thousand €",
              },
              {
                key: "requests",
                label: "Requests in four weeks",
                value: requests(-4, weeks.length),
                before: `${requests(-8, -4)} before`,
              },
            ]}
          >
            <BarChart
              key={chosen}
              label={`${chart.parts.join(" and ")} for each of the last ${weeks.length} weeks`}
              parts={chart.parts}
              bars={weeks.map((week) => ({
                from: timeOf(week.monday),
                values: chart.values(week),
              }))}
              write={chart.write}
              writeTime={(time) => `Week of ${shortDay(dayOf(time), today)}`}
              writeTick={(time) => shortDay(dayOf(time), today)}
            />
          </Courses>
          <div className="ledger-overview-pair">
            <Ranking
              title="Borrowers with the most"
              unit="objects now"
              items={byBorrower.map(({ borrower, amount }) => ({
                id: borrower.id,
                to: `/loans?borrower=${borrower.id}`,
                name: borrower.name,
                amount,
                value: String(amount),
              }))}
            />
            <Ranking
              title="Highest sums away"
              unit="insured for"
              items={dearest.map((loan) => ({
                id: loan.id,
                to: `/loans/${loan.id}`,
                name: loan.title,
                amount: loan.value,
                value: money(loan.value),
              }))}
            />
          </div>
        </>
      }
      now={
        <>
          <ShortList
            title="Needs somebody"
            count={waiting.length}
            none="Nothing. Everything is where it should be."
            items={waiting.map(({ loan, what, tone, day }) => ({
              id: `${loan.id} ${what}`,
              to: `/loans/${loan.id}`,
              icon: objectsOf(loan),
              name: loan.title,
              what: `${what}, ${borrowerOf(loan.borrowerId)?.city}`,
              tone,
              end: shortDay(day, today),
            }))}
          />
          <ShortList
            title="The next two weeks"
            count={soon.length}
            none="Nothing leaves and nothing comes back."
            items={soon.map(({ loan, what, day }) => ({
              id: loan.id,
              to: `/loans/${loan.id}`,
              icon: objectsOf(loan),
              name: loan.title,
              what,
              end: daysBetween(today, day) === 0 ? "today" : fromToday(day, today),
            }))}
          />
        </>
      }
      foot={[
        {
          label: "In their place",
          value: states.filter((state) => state === "home").length,
          note: `of ${objects.length} objects`,
          to: "/objects?state=home",
        },
        {
          label: "In treatment",
          value: states.filter((state) => state === "treatment").length,
          note: "objects",
          to: "/objects?state=treatment",
        },
        {
          label: "Waiting for an answer",
          value: loans.filter((loan) => loan.stage === "requested").length,
          note: "requests",
          to: "/loans?state=requested",
        },
        { label: "Couriers", value: couriers.length, to: "/couriers" },
      ]}
    />
  );
}
