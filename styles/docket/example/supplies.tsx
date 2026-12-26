import {
  format,
  lastsOf,
  type Order,
  orders,
  personOf,
  type Stock,
  type StockKind,
  setQuery,
  stock,
  stockStateOf,
  text,
  useQueryOf,
} from "@openlinkos/livery-example";
import { Button } from "../components/button";
import { Search } from "../components/field";
import { Turn } from "../components/foot";
import { type Column, inOrder, Large, List, Queue, RowName } from "../components/list";
import { Meter } from "../components/meter";
import { Figures } from "../components/number";
import { Person } from "../components/person";
import { Plane, Planes } from "../components/plane";
import { Select } from "../components/select";
import { toast } from "../components/toast";
import { ListPage } from "../recipes/list-page";
import { MatterPage } from "../recipes/matter-page";
import { Poster } from "../recipes/single-page";
import { NoMatch } from "../recipes/states";
import { groupOf, orderGroups, shareOf, stockGroups } from "./kinds";
import { openOn } from "./open";

const words = text.stock;
const turnWords = {
  previousLabel: text.frame.previous,
  nextLabel: text.frame.next,
  of: text.flights.of,
};
const lasts = (item: Stock) => {
  const days = lastsOf(item);
  return days > 365 ? words.years : `${format.number(days)} ${words.days}`;
};
const amount = (item: Stock) =>
  `${format.number(item.amount)} ${text.flights.of} ${format.number(item.capacity)} ${item.unit}`;
const toneOf = (item: Stock) => {
  const state = stockStateOf(item);
  return state === "enough" ? undefined : groupOf(stockGroups, state).tone;
};
const stateOf = (item: Stock): string => stockStateOf(item);
const addressOf = (item: Stock) => openOn("/stock", item.id);

const columns: Column<Stock>[] = [
  {
    key: "item",
    label: words.columns.item,
    sort: (one) => one.name,
    cell: (one) => (
      <RowName
        to={addressOf(one)}
        with={words.kinds[one.kind]}
        note={one.expires ? `${one.place}, ${format.longDate(one.expires)}` : one.place}
      >
        {one.name}
      </RowName>
    ),
  },
  {
    key: "level",
    label: words.columns.level,
    width: "24%",
    phone: "under",
    sort: shareOf,
    cell: (one) => (
      <Meter
        value={shareOf(one)}
        limit={one.minimum / one.capacity}
        tone={toneOf(one)}
        label={one.name}
        words={amount(one)}
      />
    ),
  },
  {
    key: "amount",
    label: words.columns.amount,
    width: "150px",
    end: true,
    from: "medium",
    sort: (one) => one.amount,
    cell: (one) => `${format.number(one.amount)} ${one.unit}`,
  },
  {
    key: "lasts",
    label: words.columns.lasts,
    width: "168px",
    end: true,
    phone: "end",
    sort: lastsOf,
    cell: (one) =>
      lastsOf(one) > 365 ? (
        words.years
      ) : (
        <Large>
          {format.number(lastsOf(one))}
          <small>{words.days}</small>
        </Large>
      ),
  },
];

export function StockPage() {
  const query = useQueryOf("/stock");
  const typed = query.get("q") ?? "";
  const state = query.get("state");
  const kind = query.get("kind") as StockKind | null;
  const found = stock.filter(
    (one) =>
      (!kind || one.kind === kind) &&
      `${one.name} ${one.place}`.toLowerCase().includes(typed.trim().toLowerCase()),
  );
  const open = stock.find((one) => one.id === query.get("open"));
  const group = open && groupOf(stockGroups, stockStateOf(open));
  return (
    <ListPage
      title={words.title}
      find={
        <Search
          hint="/"
          label={words.search}
          value={typed}
          onChange={(value) => setQuery({ q: value })}
        />
      }
      filters={{
        label: text.filters,
        content: (
          <Select
            before={words.columns.item}
            value={kind ?? ""}
            onChange={(value) => setQuery({ kind: value })}
            options={[
              { value: "", label: text.all },
              ...(Object.keys(words.kinds) as StockKind[]).map((value) => ({
                value,
                label: words.kinds[value],
              })),
            ]}
          />
        ),
      }}
      answers={<Button kind="main">{words.add}</Button>}
      queue={
        <Queue
          label={words.title}
          rows={found}
          rowId={(one) => one.id}
          groups={stockGroups}
          groupOf={stateOf}
          to={addressOf}
          current={open?.id ?? ""}
          name={(one) => one.name}
          brief={lasts}
        />
      }
      open={
        open &&
        group && (
          <MatterPage
            key={open.id}
            back={{ to: openOn("/stock", null), label: words.title }}
            tone={group.tone}
            state={group.label}
            since={open.expires ? format.longDate(open.expires) : lasts(open)}
            name={open.name}
            facts={[
              { name: text.experiments.field, value: words.kinds[open.kind] },
              { name: words.columns.place, value: open.place },
            ]}
            turn={
              <Turn
                {...turnWords}
                order={inOrder(found, stockGroups, stateOf).map(addressOf)}
                current={addressOf(open)}
              />
            }
            answers={
              <Button kind="main" onClick={() => toast(words.ordered)}>
                {words.order}
              </Button>
            }
          >
            <Planes>
              <Plane ground="evidence">
                <Poster name={words.columns.amount} unit={open.unit} with={amount(open)}>
                  {format.number(open.amount)}
                </Poster>
              </Plane>
              <Plane ground="case" title={words.columns.level}>
                <Meter
                  value={shareOf(open)}
                  limit={open.minimum / open.capacity}
                  tone={toneOf(open)}
                  label={open.name}
                  words={amount(open)}
                />
              </Plane>
            </Planes>
          </MatterPage>
        )
      }
    >
      {found.length > 0 ? (
        <List
          label={words.title}
          rows={found}
          rowId={(one) => one.id}
          groups={stockGroups}
          groupOf={stateOf}
          columns={columns}
          to={addressOf}
          only={state}
          onOnly={(key) => setQuery({ state: key })}
        />
      ) : (
        <NoMatch
          title={text.palette.empty}
          clear={text.clear}
          onClear={() => setQuery({ q: null, state: null, kind: null })}
        >
          {words.search}
        </NoMatch>
      )}
    </ListPage>
  );
}

const orderWords = text.orders;
const orderAddress = (one: Order) => openOn("/orders", one.id);
const orderState = (one: Order): string => one.state;

const orderColumns: Column<Order>[] = [
  {
    key: "order",
    label: orderWords.columns.order,
    sort: (one) => one.id,
    cell: (one) => (
      <RowName to={orderAddress(one)} with={one.id} note={one.flight ?? undefined}>
        {one.what}
      </RowName>
    ),
  },
  {
    key: "by",
    label: orderWords.columns.by,
    width: "190px",
    from: "medium",
    sort: (one) => personOf(one.by).name,
    cell: (one) => <Person name={personOf(one.by).name} />,
  },
  {
    key: "items",
    label: orderWords.columns.items,
    width: "90px",
    end: true,
    from: "wide",
    sort: (one) => one.items,
    cell: (one) => one.items,
  },
  {
    key: "weight",
    label: orderWords.columns.weight,
    width: "120px",
    end: true,
    from: "medium",
    sort: (one) => one.weight,
    cell: (one) => `${format.number(one.weight)} kg`,
  },
  {
    key: "arrives",
    label: orderWords.columns.arrives,
    width: "150px",
    end: true,
    phone: "end",
    sort: (one) => one.arrives,
    cell: (one) => <Large>{format.date(one.arrives)}</Large>,
  },
];

export function Orders() {
  const query = useQueryOf("/orders");
  const typed = query.get("q") ?? "";
  const state = query.get("state");
  const found = orders.filter((one) =>
    `${one.id} ${one.what}`.toLowerCase().includes(typed.trim().toLowerCase()),
  );
  const open = orders.find((one) => one.id === query.get("open"));
  const group = open && groupOf(orderGroups, open.state);
  return (
    <ListPage
      title={orderWords.title}
      find={
        <Search
          hint="/"
          label={orderWords.search}
          value={typed}
          onChange={(value) => setQuery({ q: value })}
        />
      }
      answers={<Button kind="main">{orderWords.add}</Button>}
      queue={
        <Queue
          label={orderWords.title}
          rows={found}
          rowId={(one) => one.id}
          groups={orderGroups}
          groupOf={orderState}
          to={orderAddress}
          current={open?.id ?? ""}
          name={(one) => one.what}
          brief={(one) => `${one.id}, ${format.date(one.arrives)}`}
        />
      }
      open={
        open &&
        group && (
          <MatterPage
            key={open.id}
            back={{ to: openOn("/orders", null), label: orderWords.title }}
            tone={group.tone}
            state={group.label}
            since={format.relative(open.arrives)}
            name={open.what}
            code={open.id}
            facts={[
              { name: orderWords.columns.by, value: personOf(open.by).name },
              { name: text.flights.columns.flight, value: open.flight ?? text.none },
            ]}
            turn={
              <Turn
                {...turnWords}
                order={inOrder(found, orderGroups, orderState).map(orderAddress)}
                current={orderAddress(open)}
              />
            }
          >
            <Figures
              figures={[
                { name: orderWords.columns.items, value: `${open.items}` },
                { name: orderWords.columns.weight, value: format.number(open.weight), unit: "kg" },
                {
                  name: orderWords.columns.arrives,
                  value: format.date(open.arrives),
                  with: format.weekday(open.arrives),
                },
              ]}
            />
          </MatterPage>
        )
      }
    >
      {found.length > 0 ? (
        <List
          label={orderWords.title}
          rows={found}
          rowId={(one) => one.id}
          groups={orderGroups}
          groupOf={orderState}
          columns={orderColumns}
          to={orderAddress}
          only={state}
          onOnly={(key) => setQuery({ state: key })}
        />
      ) : (
        <NoMatch
          title={text.palette.empty}
          clear={text.clear}
          onClear={() => setQuery({ q: null, state: null })}
        >
          {orderWords.search}
        </NoMatch>
      )}
    </ListPage>
  );
}
