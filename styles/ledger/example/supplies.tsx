import {
  actions,
  format,
  lastAddress,
  lastsOf,
  type Order,
  type OrderState,
  orderCourse,
  personOf,
  type Stock,
  type StockKind,
  type StockState,
  setQuery,
  stockStateOf,
  text,
  useOrders,
  useStock,
} from "@openlinkos/livery-example";
import { ArrowRight, Pencil, Plane, Plus, SearchX, ShoppingCart } from "lucide-react";
import { useState } from "react";
import { Button, ButtonLink, IconButton } from "../components/button";
import { Field } from "../components/field";
import { Link } from "../components/link";
import { Mark } from "../components/mark";
import { Meter } from "../components/meter";
import { Figures } from "../components/numbers";
import { Person } from "../components/person";
import { Copy, Panel, PanelRow } from "../components/record";
import { Select } from "../components/select";
import { State, type Tone } from "../components/state";
import { Steps } from "../components/steps";
import { BulkBar, type Column, Name, Table } from "../components/table";
import { toast } from "../components/toast";
import { ListPage } from "../recipes/list-page";
import { ObjectPage } from "../recipes/object-page";
import { NoMatch } from "../recipes/states";
import { NoRecord } from "./experiments";
import { orderIcons, orderTones, stockKinds, stockTones } from "./kinds";
import { useRows } from "./rows";

const words = text.stock;
const states = Object.keys(words.states) as StockState[];
const lasts = (item: Stock) => {
  const days = lastsOf(item);
  return days > 365 ? words.years : `${format.number(days)} ${words.days}`;
};
const levelTones: Record<StockState, Tone> = {
  enough: "neutral",
  low: "warning",
  out: "danger",
  expiring: "neutral",
};

const StockWord = ({ item, dot }: { item: Stock; dot?: boolean }) => (
  <State
    tone={stockTones[stockStateOf(item)]}
    label={words.states[stockStateOf(item)]}
    dot={dot && stockStateOf(item) === "enough"}
  />
);
/** How much of an item goes in a day. */
const usedUp = (item: Stock) => format.number(item.use, item.use < 10 ? 2 : 0);
const Level = ({ item }: { item: Stock }) => (
  <Meter
    value={item.amount / item.capacity}
    limit={item.minimum / item.capacity}
    tone={levelTones[stockStateOf(item)]}
    label={item.name}
    words={`${format.number(item.amount)} ${text.flights.of} ${format.number(item.capacity)} ${item.unit}`}
  />
);

const columns: Column<Stock>[] = [
  {
    key: "item",
    label: words.columns.item,
    sort: (one) => one.name,
    cell: (one) => (
      <Name
        to={`/stock/${one.id}`}
        name={one.name}
        mark={<Mark {...stockKinds[one.kind]} label={words.kinds[one.kind]} />}
        state={<StockWord item={one} dot />}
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
    cell: (one) => <Level item={one} />,
  },
  {
    key: "amount",
    label: words.columns.amount,
    align: "end",
    sort: (one) => one.amount,
    cell: (one) => `${format.number(one.amount)} ${one.unit}`,
  },
  {
    key: "use",
    label: words.use,
    width: "9%",
    align: "end",
    from: "wide",
    phone: "hide",
    sort: (one) => one.use,
    cell: (one) => usedUp(one),
  },
  { key: "lasts", label: words.columns.lasts, align: "end", sort: lastsOf, cell: lasts },
];

const useStockRows = () =>
  useRows("/stock", useStock(), columns, {
    words: (one) => `${one.name} ${one.place}`,
    stateOf: stockStateOf,
    keeps: (one, query) => !query.get("kind") || one.kind === query.get("kind"),
  });

/** Orders more of a few items. The message says so and takes it back. */
export function orderMore(ids: string[]) {
  const { order, undo } = actions.orderStock(ids);
  toast(`${words.ordered}, ${order.id}`, { undo: { label: text.undo, onUndo: undo } });
}

export function StockPage() {
  const list = useStockRows();
  const [ticked, setTicked] = useState<string[]>([]);
  const chosen = ticked.filter((id) => list.rows.some((one) => one.id === id));
  const kind = list.query.get("kind") as StockKind | null;
  return (
    <ListPage
      title={words.title}
      action={
        <ButtonLink kind="main" icon={Plus} to="/stock/new">
          {words.add}
        </ButtonLink>
      }
      search={{ label: words.search, value: list.typed, onChange: list.setTyped }}
      filters={{
        label: text.filters,
        on: kind ? 1 : 0,
        clear: { label: text.clear, onClear: () => setQuery({ kind: null }) },
        content: (
          <Field label={text.forms.kind} group>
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
        chosen: list.state,
        onChoose: list.choose,
        counts: states.map((key) => ({
          key,
          label: words.states[key],
          tone: stockTones[key],
          value: list.found.filter((one) => stockStateOf(one) === key).length,
        })),
      }}
    >
      {list.rows.length > 0 ? (
        <Table
          label={words.title}
          rows={list.rows}
          rowId={(one) => one.id}
          columns={columns}
          {...list.order}
          open={(one) => `/stock/${one.id}`}
          chosen={{
            ids: chosen,
            onChange: setTicked,
            allLabel: text.all,
            label: (one) => one.name,
          }}
          actions={(one) => (
            <IconButton
              label={one.ordered ? `${words.onOrder}, ${one.ordered}` : words.order}
              icon={ShoppingCart}
              disabled={Boolean(one.ordered)}
              onClick={() => orderMore([one.id])}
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
      <BulkBar
        count={chosen.length}
        words={text.experiments.selected}
        clearLabel={text.clear}
        onClear={() => setTicked([])}
      >
        <Button
          kind="quiet"
          icon={ShoppingCart}
          onClick={() => {
            orderMore(chosen);
            setTicked([]);
          }}
        >
          {words.order}
        </Button>
      </BulkBar>
    </ListPage>
  );
}

export function StockItemPage({ id }: { id: string }) {
  const item = useStock().find((one) => one.id === id);
  const order = useOrders().find((one) => one.id === item?.ordered);
  const { beside } = useStockRows();
  if (!item) return <NoRecord page="/stock" />;
  return (
    <ObjectPage
      back={{ to: lastAddress("/stock"), label: words.title }}
      beside={beside(id)}
      mark={<Mark {...stockKinds[item.kind]} size="large" />}
      name={item.name}
      state={<StockWord item={item} />}
      actions={
        <>
          <Button
            kind="main"
            icon={ShoppingCart}
            disabled={Boolean(item.ordered)}
            onClick={() => orderMore([id])}
          >
            {words.order}
          </Button>
          <ButtonLink icon={Pencil} to={`/stock/${id}/edit`}>
            {words.edit}
          </ButtonLink>
        </>
      }
      facts={[
        { label: text.forms.kind, value: words.kinds[item.kind] },
        { label: words.columns.place, value: item.place },
        ...(item.expires
          ? [{ label: words.states.expiring, value: format.longDate(item.expires) }]
          : []),
        ...(order
          ? [{ label: words.onOrder, value: <Link to={`/orders/${order.id}`}>{order.id}</Link> }]
          : []),
      ]}
    >
      <Panel flush>
        <PanelRow title={words.columns.level}>
          <Level item={item} />
        </PanelRow>
        <Figures
          figures={[
            { label: words.columns.amount, value: format.number(item.amount), unit: item.unit },
            { label: words.columns.lasts, value: lasts(item) },
            { label: words.use, value: usedUp(item), unit: item.unit },
            { label: words.minimum, value: format.number(item.minimum), unit: item.unit },
          ]}
        />
      </Panel>
    </ObjectPage>
  );
}

const OrderWord = ({ order }: { order: Order }) => (
  <State tone={orderTones[order.state]} label={text.orders.states[order.state]} />
);

const orderColumns: Column<Order>[] = [
  {
    key: "order",
    label: text.orders.columns.order,
    sort: (one) => one.what,
    cell: (one) => (
      <Name
        to={`/orders/${one.id}`}
        name={one.what}
        mark={<Mark icon={orderIcons[one.state]} />}
        state={<OrderWord order={one} />}
        note={one.id}
      />
    ),
  },
  {
    key: "by",
    label: text.orders.columns.by,
    width: "18%",
    from: "medium",
    phone: "hide",
    sort: (one) => personOf(one.by).name,
    cell: (one) => <Person name={personOf(one.by).name} />,
  },
  {
    key: "items",
    label: text.orders.columns.items,
    width: "8%",
    align: "end",
    from: "narrow",
    phone: "hide",
    sort: (one) => one.items,
    cell: (one) => one.items,
  },
  {
    key: "weight",
    label: text.orders.columns.weight,
    width: "11%",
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

const useOrderRows = () =>
  useRows("/orders", useOrders(), orderColumns, {
    words: (one) => `${one.id} ${one.what}`,
    stateOf: (one) => one.state,
  });

function moveOn(ids: string[]) {
  const undo = actions.moveOrders(ids);
  toast(text.orders.moved, { undo: { label: text.undo, onUndo: undo } });
}

export function Orders() {
  const list = useOrderRows();
  const [ticked, setTicked] = useState<string[]>([]);
  const chosen = ticked.filter((id) => list.rows.some((one) => one.id === id));
  return (
    <ListPage
      title={text.orders.title}
      action={
        <ButtonLink kind="main" icon={Plus} to="/orders/new">
          {text.orders.add}
        </ButtonLink>
      }
      search={{ label: text.orders.search, value: list.typed, onChange: list.setTyped }}
      counts={{
        label: text.orders.title,
        chosen: list.state,
        onChoose: list.choose,
        counts: orderCourse.map((key: OrderState) => {
          const inIt = list.found.filter((one) => one.state === key);
          const weight = inIt.reduce((sum, one) => sum + one.weight, 0);
          return {
            key,
            label: text.orders.states[key],
            tone: orderTones[key],
            value: inIt.length,
            sum: `${format.number(weight)} kg`,
          };
        }),
      }}
    >
      {list.rows.length > 0 ? (
        <Table
          label={text.orders.title}
          rows={list.rows}
          rowId={(one) => one.id}
          columns={orderColumns}
          {...list.order}
          open={(one) => `/orders/${one.id}`}
          chosen={{
            ids: chosen,
            onChange: setTicked,
            allLabel: text.all,
            label: (one) => one.what,
          }}
        />
      ) : (
        <NoMatch
          icon={SearchX}
          title={text.palette.empty}
          clear={{ label: text.clear, onClear: () => setQuery({ q: null, state: null }) }}
        />
      )}
      <BulkBar
        count={chosen.length}
        words={text.experiments.selected}
        clearLabel={text.clear}
        onClear={() => setTicked([])}
      >
        <Button
          kind="quiet"
          icon={ArrowRight}
          onClick={() => {
            moveOn(chosen);
            setTicked([]);
          }}
        >
          {text.orders.moveOn}
        </Button>
      </BulkBar>
    </ListPage>
  );
}

export function OrderPage({ id }: { id: string }) {
  const order = useOrders().find((one) => one.id === id);
  const { beside } = useOrderRows();
  if (!order) return <NoRecord page="/orders" />;
  const next = text.orders.next[order.state];
  return (
    <ObjectPage
      back={{ to: lastAddress("/orders"), label: text.orders.title }}
      beside={beside(id)}
      mark={<Mark icon={orderIcons[order.state]} size="large" />}
      name={order.what}
      state={<OrderWord order={order} />}
      code={<Copy value={order.id} label={text.frame.copy} copied={text.frame.copied} />}
      actions={
        <>
          {next && (
            <Button kind="main" icon={ArrowRight} onClick={() => moveOn([id])}>
              {next}
            </Button>
          )}
          <ButtonLink icon={Pencil} to={`/orders/${id}/edit`}>
            {text.orders.edit}
          </ButtonLink>
        </>
      }
      facts={[
        {
          label: text.orders.columns.by,
          value: <Person name={personOf(order.by).name} />,
        },
        ...(order.flight
          ? [
              {
                label: text.flights.columns.flight,
                value: <Link to={`/flights/${order.flight}`}>{order.flight}</Link>,
              },
            ]
          : []),
      ]}
    >
      <Panel title={text.orders.course}>
        <Steps
          label={text.orders.course}
          current={order.state}
          steps={orderCourse.map((key) => ({
            key,
            label: text.orders.states[key],
            time: order.reached[key] && format.date(order.reached[key]),
          }))}
        />
      </Panel>
      <Panel flush>
        <Figures
          figures={[
            { label: text.orders.columns.items, value: order.items },
            { label: text.orders.columns.weight, value: format.number(order.weight), unit: "kg" },
            {
              label: text.orders.columns.arrives,
              value: format.date(order.arrives),
              note: format.relative(order.arrives),
            },
          ]}
        />
      </Panel>
    </ObjectPage>
  );
}
