import {
  format,
  lastsOf,
  type Order,
  type OrderState,
  orders,
  personOf,
  type Stock,
  type StockKind,
  type StockState,
  setQuery,
  stock,
  stockStateOf,
  text,
  useQueryOf,
} from "@openlinkos/livery-example";
import { PackageCheck, PackageOpen, Plane, Plus, SearchX, ShoppingCart, Truck } from "lucide-react";
import { Button, IconButton } from "../components/button";
import { Field } from "../components/field";
import { Mark } from "../components/mark";
import { Meter } from "../components/meter";
import { Person } from "../components/person";
import { Select } from "../components/select";
import { State, type Tone } from "../components/state";
import { type Column, Name, Table } from "../components/table";
import { toast } from "../components/toast";
import { ListPage } from "../recipes/list-page";
import { NoMatch } from "../recipes/states";
import { stockKinds, stockTones } from "./kinds";

const words = text.stock;
const states = Object.keys(words.states) as StockState[];
const lasts = (item: Stock) => {
  const days = lastsOf(item);
  return days > 365 ? words.years : `${format.number(days)} ${words.days}`;
};

const columns: Column<Stock>[] = [
  {
    key: "item",
    label: words.columns.item,
    sort: (one) => one.name,
    cell: (one) => (
      <Name
        name={one.name}
        mark={<Mark {...stockKinds[one.kind]} label={words.kinds[one.kind]} />}
        state={
          <State
            tone={stockTones[stockStateOf(one)]}
            label={words.states[stockStateOf(one)]}
            dot={stockStateOf(one) === "enough"}
          />
        }
        note={one.expires ? `${one.place} · ${format.longDate(one.expires)}` : one.place}
      />
    ),
  },
  {
    key: "level",
    label: words.columns.level,
    width: "26%",
    from: "narrow",
    sort: (one) => one.amount / one.capacity,
    cell: (one) => (
      <Meter
        value={one.amount / one.capacity}
        limit={one.minimum / one.capacity}
        tone={
          { enough: "neutral", low: "warning", out: "danger", expiring: "neutral" }[
            stockStateOf(one)
          ] as Tone
        }
        label={one.name}
        words={`${format.number(one.amount)} ${text.flights.of} ${format.number(one.capacity)} ${one.unit}`}
      />
    ),
  },
  {
    key: "amount",
    label: words.columns.amount,
    align: "end",
    sort: (one) => one.amount,
    cell: (one) => `${format.number(one.amount)} ${one.unit}`,
  },
  { key: "lasts", label: words.columns.lasts, align: "end", sort: lastsOf, cell: lasts },
];

export function StockPage() {
  const query = useQueryOf("/stock");
  const typed = query.get("q") ?? "";
  const state = query.get("state") as StockState | null;
  const kind = query.get("kind") as StockKind | null;
  const found = stock.filter(
    (one) =>
      (!kind || one.kind === kind) &&
      `${one.name} ${one.place}`.toLowerCase().includes(typed.trim().toLowerCase()),
  );
  const rows = state ? found.filter((one) => stockStateOf(one) === state) : found;
  return (
    <ListPage
      title={words.title}
      action={
        <Button kind="main" icon={Plus}>
          {words.add}
        </Button>
      }
      search={{ label: words.search, value: typed, onChange: (value) => setQuery({ q: value }) }}
      filters={{
        label: text.filters,
        on: kind ? 1 : 0,
        clear: { label: text.clear, onClear: () => setQuery({ kind: null }) },
        content: (
          <Field label={words.columns.item} group>
            <Select
              value={kind ?? ""}
              onChange={(value) => setQuery({ kind: value })}
              options={[
                { value: "", label: text.all },
                ...(Object.keys(words.kinds) as StockKind[]).map((value) => ({
                  value,
                  label: words.kinds[value],
                  lead: <Mark bare {...stockKinds[value]} />,
                })),
              ]}
            />
          </Field>
        ),
      }}
      counts={{
        label: words.title,
        chosen: state,
        onChoose: (key) => setQuery({ state: key }),
        counts: states.map((key) => ({
          key,
          label: words.states[key],
          tone: stockTones[key],
          value: found.filter((one) => stockStateOf(one) === key).length,
        })),
      }}
    >
      {rows.length > 0 ? (
        <Table
          label={words.title}
          rows={rows}
          rowId={(one) => one.id}
          columns={columns}
          actions={() => (
            <IconButton
              label={words.order}
              icon={ShoppingCart}
              onClick={() => toast(words.ordered)}
            />
          )}
        />
      ) : (
        <NoMatch
          icon={SearchX}
          title={text.palette.empty}
          clear={{
            label: text.clear,
            onClear: () => setQuery({ q: null, state: null, kind: null }),
          }}
        />
      )}
    </ListPage>
  );
}

const orderTones: Record<OrderState, Tone> = {
  open: "neutral",
  packed: "neutral",
  arriving: "info",
  received: "neutral",
};
const orderIcons = {
  open: ShoppingCart,
  packed: PackageOpen,
  arriving: Truck,
  received: PackageCheck,
};

const orderColumns: Column<Order>[] = [
  {
    key: "order",
    label: text.orders.columns.order,
    sort: (one) => one.id,
    cell: (one) => (
      <Name
        name={one.what}
        mark={<Mark icon={orderIcons[one.state]} />}
        state={<State tone={orderTones[one.state]} label={text.orders.states[one.state]} />}
        note={one.id}
      />
    ),
  },
  {
    key: "by",
    label: text.orders.columns.by,
    from: "medium",
    phone: "hide",
    sort: (one) => personOf(one.by).name,
    cell: (one) => <Person name={personOf(one.by).name} />,
  },
  {
    key: "items",
    label: text.orders.columns.items,
    align: "end",
    from: "narrow",
    phone: "hide",
    sort: (one) => one.items,
    cell: (one) => one.items,
  },
  {
    key: "weight",
    label: text.orders.columns.weight,
    align: "end",
    sort: (one) => one.weight,
    cell: (one) => `${format.number(one.weight)} kg`,
  },
  {
    key: "arrives",
    label: text.orders.columns.arrives,
    align: "end",
    phone: "beside",
    sort: (one) => one.arrives,
    cell: (one) => (
      <span className="ledger-amount">
        {one.flight && <Mark bare icon={Plane} label={one.flight} />}
        <time>{format.date(one.arrives)}</time>
      </span>
    ),
  },
];

export function Orders() {
  const query = useQueryOf("/orders");
  const typed = query.get("q") ?? "";
  const state = query.get("state") as OrderState | null;
  const found = orders.filter((one) =>
    `${one.id} ${one.what}`.toLowerCase().includes(typed.trim().toLowerCase()),
  );
  const rows = state ? found.filter((one) => one.state === state) : found;
  return (
    <ListPage
      title={text.orders.title}
      action={
        <Button kind="main" icon={Plus}>
          {text.orders.add}
        </Button>
      }
      search={{
        label: text.orders.search,
        value: typed,
        onChange: (value) => setQuery({ q: value }),
      }}
      counts={{
        label: text.orders.title,
        chosen: state,
        onChoose: (key) => setQuery({ state: key }),
        counts: (Object.keys(orderTones) as OrderState[]).map((key) => ({
          key,
          label: text.orders.states[key],
          tone: orderTones[key],
          value: found.filter((one) => one.state === key).length,
        })),
      }}
    >
      {rows.length > 0 ? (
        <Table
          label={text.orders.title}
          rows={rows}
          rowId={(one) => one.id}
          columns={orderColumns}
        />
      ) : (
        <NoMatch
          icon={SearchX}
          title={text.palette.empty}
          clear={{ label: text.clear, onClear: () => setQuery({ q: null, state: null }) }}
        />
      )}
    </ListPage>
  );
}
