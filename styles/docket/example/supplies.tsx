import {
  actions,
  format,
  lastsOf,
  type Order,
  orderCourse,
  personOf,
  type Stock,
  type StockKind,
  setQuery,
  stockStateOf,
  text,
  useOrders,
  useStock,
} from "@openlinkos/livery-example";
import { Button } from "../components/button";
import { Copy } from "../components/copy";
import { Search } from "../components/field";
import { Turn, type TurnProps } from "../components/foot";
import { Link } from "../components/link";
import { BulkBar, type Column, Large, List, Queue, RowName } from "../components/list";
import { Mark } from "../components/mark";
import { Meter } from "../components/meter";
import { Figures } from "../components/number";
import { Person } from "../components/person";
import { Plane, Planes } from "../components/plane";
import { Select } from "../components/select";
import { Steps } from "../components/steps";
import { toast } from "../components/toast";
import { ListPage } from "../recipes/list-page";
import { MatterPage } from "../recipes/matter-page";
import { Poster } from "../recipes/single-page";
import { NoMatch } from "../recipes/states";
import { groupOf, orderGroups, shareOf, stockGroups, stockSigns } from "./kinds";
import { NoRecord } from "./no-record";
import { RecordForm } from "./record-form";
import { useRows } from "./rows";

const words = text.stock;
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
interface OpenProps {
  back: { to: string; label: string };
  turn: TurnProps;
}

const columns: Column<Stock>[] = [
  {
    key: "item",
    label: words.columns.item,
    sort: (one) => one.name,
    cell: (one) => (
      <RowName
        to={`/stock/${one.id}`}
        mark={<Mark icon={stockSigns[one.kind]} label={words.kinds[one.kind]} />}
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
    phone: "no",
    sort: (one) => one.amount,
    cell: (one) => `${format.number(one.amount)} ${one.unit}`,
  },
  {
    key: "use",
    label: words.use,
    width: "92px",
    end: true,
    from: "wide",
    phone: "no",
    sort: (one) => one.use,
    cell: (one) => format.number(one.use, one.use < 10 ? 2 : 0),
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

/** Orders more of a few items. The message says which order it is, and takes it back. */
export function orderMore(ids: string[]) {
  const { order, undo } = actions.orderStock(ids);
  toast(`${words.ordered}, ${order.id}`, { undo: { label: text.undo, onUndo: undo } });
}

export function StockPage() {
  const rows = useRows({
    page: "/stock",
    label: words.title,
    all: useStock(),
    columns,
    groups: stockGroups,
    groupOf: stockStateOf,
    words: (one) => `${one.name} ${one.place}`,
    keeps: (one, query) => !query.get("kind") || one.kind === query.get("kind"),
    name: (one) => one.name,
    brief: lasts,
  });
  const kind = rows.query.get("kind") as StockKind | null;
  return (
    <ListPage
      title={words.title}
      find={<Search label={words.search} {...rows.find} />}
      filters={{
        label: text.filters,
        on: kind ? 1 : 0,
        content: (
          <Select
            before={text.forms.kind}
            value={kind ?? ""}
            onChange={(value) => setQuery({ kind: value })}
            options={[
              { value: "", label: text.all },
              ...(Object.keys(words.kinds) as StockKind[]).map((value) => ({
                value,
                label: words.kinds[value],
                lead: <Mark icon={stockSigns[value]} />,
              })),
            ]}
          />
        ),
      }}
      answers={
        <Button kind="main" to="/stock/new">
          {words.add}
        </Button>
      }
      bulk={
        rows.ticked.length > 0 && (
          <BulkBar
            count={rows.ticked.length}
            words={text.experiments.selected}
            clear={text.clear}
            onClear={rows.untick}
          >
            <Button
              kind="main"
              onClick={() => {
                orderMore(rows.ticked);
                rows.untick();
              }}
            >
              {words.order}
            </Button>
          </BulkBar>
        )
      }
      queue={<Queue {...rows.queue} />}
      open={
        rows.form ? (
          <RecordForm key={rows.form.key} form={rows.form} back={words.title} />
        ) : rows.open ? (
          <StockItemPage key={rows.id} item={rows.open} back={rows.back} turn={rows.turn} />
        ) : (
          rows.id && <NoRecord page="/stock" />
        )
      }
    >
      {rows.found.length > 0 ? (
        <List {...rows.list} ticked={rows.ticks} />
      ) : (
        <NoMatch title={text.palette.empty} clear={text.clear} onClear={rows.clear}>
          {words.search}
        </NoMatch>
      )}
    </ListPage>
  );
}

function StockItemPage({ item, back, turn }: OpenProps & { item: Stock }) {
  const group = groupOf(stockGroups, stockStateOf(item));
  const order = useOrders().find((one) => one.id === item.ordered);
  return (
    <MatterPage
      back={back}
      tone={group.tone}
      state={group.label}
      since={item.expires ? format.longDate(item.expires) : lasts(item)}
      name={item.name}
      facts={[
        { name: text.forms.kind, value: words.kinds[item.kind] },
        { name: words.columns.place, value: item.place },
        ...(order
          ? [{ name: words.onOrder, value: <Link to={`/orders/${order.id}`}>{order.id}</Link> }]
          : []),
      ]}
      turn={<Turn {...turn} />}
      answers={
        <>
          <Button to={`/stock/${item.id}/edit`}>{words.edit}</Button>
          <Button kind="main" disabled={Boolean(order)} onClick={() => orderMore([item.id])}>
            {words.order}
          </Button>
        </>
      }
    >
      <Planes>
        <Plane ground="evidence">
          <Poster name={words.columns.amount} unit={item.unit} with={amount(item)}>
            {format.number(item.amount)}
          </Poster>
        </Plane>
        <Plane ground="case" title={words.columns.level}>
          <Meter
            value={shareOf(item)}
            limit={item.minimum / item.capacity}
            tone={toneOf(item)}
            label={item.name}
            words={amount(item)}
          />
        </Plane>
      </Planes>
      <Figures
        figures={[
          { name: words.columns.lasts, value: lasts(item) },
          {
            name: words.use,
            value: format.number(item.use, item.use < 10 ? 2 : 0),
            unit: item.unit,
          },
          { name: words.minimum, value: format.number(item.minimum), unit: item.unit },
        ]}
      />
    </MatterPage>
  );
}

const orderWords = text.orders;

const orderColumns: Column<Order>[] = [
  {
    key: "order",
    label: orderWords.columns.order,
    sort: (one) => one.what,
    cell: (one) => (
      <RowName to={`/orders/${one.id}`} with={one.id} note={one.flight ?? undefined}>
        {one.what}
      </RowName>
    ),
  },
  {
    key: "by",
    label: orderWords.columns.by,
    width: "190px",
    from: "medium",
    phone: "no",
    sort: (one) => personOf(one.by).name,
    cell: (one) => <Person name={personOf(one.by).name} />,
  },
  {
    key: "items",
    label: orderWords.columns.items,
    width: "90px",
    end: true,
    from: "wide",
    phone: "no",
    sort: (one) => one.items,
    cell: (one) => one.items,
  },
  {
    key: "weight",
    label: orderWords.columns.weight,
    width: "120px",
    end: true,
    from: "medium",
    phone: "no",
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

/** Each order goes one step on, and the message takes it back. */
function moveOn(ids: string[]) {
  const undo = actions.moveOrders(ids);
  toast(orderWords.moved, { undo: { label: text.undo, onUndo: undo } });
}

export function Orders() {
  const orders = useOrders();
  const rows = useRows({
    page: "/orders",
    label: orderWords.title,
    all: orders,
    columns: orderColumns,
    groups: orderGroups,
    groupOf: (one) => one.state,
    words: (one) => `${one.id} ${one.what}`,
    name: (one) => one.what,
    brief: (one) => `${one.id}, ${format.date(one.arrives)}`,
  });
  // What the orders of a state weigh together, of those that the search found.
  const groups = orderGroups.map((group) => {
    const own = rows.found.filter((one) => one.state === group.key);
    return { ...group, sum: `${format.number(own.reduce((sum, one) => sum + one.weight, 0))} kg` };
  });
  return (
    <ListPage
      title={orderWords.title}
      find={<Search label={orderWords.search} {...rows.find} />}
      answers={
        <Button kind="main" to="/orders/new">
          {orderWords.add}
        </Button>
      }
      bulk={
        rows.ticked.length > 0 && (
          <BulkBar
            count={rows.ticked.length}
            words={text.experiments.selected}
            clear={text.clear}
            onClear={rows.untick}
          >
            <Button
              kind="main"
              onClick={() => {
                moveOn(rows.ticked);
                rows.untick();
              }}
            >
              {orderWords.moveOn}
            </Button>
          </BulkBar>
        )
      }
      queue={<Queue {...rows.queue} />}
      open={
        rows.form ? (
          <RecordForm key={rows.form.key} form={rows.form} back={orderWords.title} />
        ) : rows.open ? (
          <OrderPage key={rows.id} order={rows.open} back={rows.back} turn={rows.turn} />
        ) : (
          rows.id && <NoRecord page="/orders" />
        )
      }
    >
      {rows.found.length > 0 ? (
        <List {...rows.list} groups={groups} ticked={rows.ticks} />
      ) : (
        <NoMatch title={text.palette.empty} clear={text.clear} onClear={rows.clear}>
          {orderWords.search}
        </NoMatch>
      )}
    </ListPage>
  );
}

function OrderPage({ order, back, turn }: OpenProps & { order: Order }) {
  const group = groupOf(orderGroups, order.state);
  const next = orderWords.next[order.state];
  const reached = order.reached[order.state];
  return (
    <MatterPage
      back={back}
      tone={group.tone}
      state={group.label}
      since={reached && format.relative(reached)}
      name={order.what}
      code={<Copy value={order.id} label={text.frame.copy} done={text.frame.copied} />}
      facts={[
        {
          name: orderWords.columns.by,
          value: <Link to={`/team/${order.by}`}>{personOf(order.by).name}</Link>,
        },
        ...(order.flight
          ? [
              {
                name: text.flights.columns.flight,
                value: <Link to={`/flights/${order.flight}`}>{order.flight}</Link>,
              },
            ]
          : []),
      ]}
      turn={<Turn {...turn} />}
      answers={
        <>
          <Button to={`/orders/${order.id}/edit`}>{orderWords.edit}</Button>
          {next && (
            <Button kind="main" onClick={() => moveOn([order.id])}>
              {next}
            </Button>
          )}
        </>
      }
    >
      <Steps
        label={orderWords.course}
        current={order.state}
        tone={group.tone}
        steps={orderCourse.map((key) => {
          const at = order.reached[key];
          return { key, label: orderWords.states[key], at: at && format.date(at) };
        })}
      />
      <Figures
        figures={[
          { name: orderWords.columns.items, value: `${order.items}` },
          { name: orderWords.columns.weight, value: format.number(order.weight), unit: "kg" },
          {
            name: orderWords.columns.arrives,
            value: format.date(order.arrives),
            with: format.relative(order.arrives),
          },
        ]}
      />
    </MatterPage>
  );
}
