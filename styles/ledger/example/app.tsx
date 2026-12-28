import { CSPProvider } from "@base-ui/react/csp-provider";
import {
  type Area,
  areas,
  currentAddress,
  exportReadings,
  format,
  go,
  href,
  now,
  onHistory,
  pageAt,
  pages,
  text,
  useAddress,
  useExperiments,
  useFlights,
  useOrders,
  useParties,
  usePeople,
  useStock,
  useWaiting,
} from "@openlinkos/livery-example";
import {
  Bell,
  CloudSun,
  Download,
  FlaskConical,
  Globe,
  LayoutDashboard,
  LogOut,
  type LucideIcon,
  MapPinOff,
  Monitor,
  Moon,
  Package,
  Plane,
  Plus,
  RadioTower,
  Sun,
  TestTubes,
  Truck,
  UsersRound,
  Warehouse,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "../components/button";
import { SegmentedControl } from "../components/choice";
import { CommandPalette, type PaletteEntry } from "../components/command-palette";
import { Empty } from "../components/record";
import { Toasts } from "../components/toast";
import { type Mode, restoreMode, setMode, useMode } from "../lib/mode";
import { move } from "../lib/move";
import { connect, navigate, stepBetween } from "../lib/navigation";
import { AccountPanel, Frame } from "../recipes/frame";
import { StationMark } from "./brand";
import { Door } from "./door";
import { ExperimentForm } from "./experiment-form";
import { ExperimentPage, Experiments, NoRecord } from "./experiments";
import { FlightPage, Flights } from "./flights";
import { craftKinds, fieldKinds, orderIcons, stockKinds } from "./kinds";
import { Overview } from "./overview";
import { Part, Parts } from "./parts";
import { Parties, PartyPage, Team } from "./people";
import { Public } from "./public";
import { RecordForm } from "./record-form";
import { Samples } from "./samples";
import { Notices, StationSettings } from "./settings";
import { OrderPage, Orders, StockItemPage, StockPage } from "./supplies";
import { Weather } from "./weather";

restoreMode();
connect({
  href,
  go,
  current: currentAddress,
  order: areas.map((area) => area.pages.map((page) => page.path)),
});

const icons: Record<string, LucideIcon> = {
  overview: LayoutDashboard,
  experiments: FlaskConical,
  samples: TestTubes,
  flights: Plane,
  weather: CloudSun,
  stock: Package,
  orders: Truck,
  team: UsersRound,
  parties: RadioTower,
  station: Warehouse,
  notices: Bell,
};

const screens: Record<string, () => React.ReactNode> = {
  overview: Overview,
  experiments: Experiments,
  samples: Samples,
  flights: Flights,
  weather: Weather,
  stock: StockPage,
  orders: Orders,
  team: Team,
  parties: Parties,
  station: StationSettings,
  notices: Notices,
};
/** The pages of the objects that have one. A person has none and unfolds in the list. */
const objects: Record<string, (props: { id: string }) => React.ReactNode> = {
  experiments: ExperimentPage,
  flights: FlightPage,
  stock: StockItemPage,
  orders: OrderPage,
  parties: PartyPage,
};

const adding = [
  { to: "/experiments/new", label: text.experiments.add },
  { to: "/samples/new", label: text.samples.add },
  { to: "/flights/new", label: text.flights.add },
  { to: "/stock/new", label: text.stock.add },
  { to: "/orders/new", label: text.orders.add },
  { to: "/team/new", label: text.team.add },
  { to: "/field-parties/new", label: text.parties.add },
];

function ModeChoice() {
  const mode = useMode();
  return (
    <SegmentedControl
      small
      label={text.account.mode}
      value={mode}
      onChange={(value) => setMode(value as Mode)}
      options={[
        { value: "light", label: text.account.light, icon: Sun, iconOnly: true },
        { value: "dark", label: text.account.dark, icon: Moon, iconOnly: true },
        { value: "system", label: text.account.system, icon: Monitor, iconOnly: true },
      ]}
    />
  );
}

/** Every record that can be found by typing, each with the drawing of its kind. */
function useRecords(): PaletteEntry[] {
  const [experiments, flights, stock, orders, parties, people] = [
    useExperiments(),
    useFlights(),
    useStock(),
    useOrders(),
    useParties(),
    usePeople(),
  ];
  const entry = (
    page: string,
    id: string,
    label: string,
    note: string,
    icon: LucideIcon,
    words: string[] = [],
  ): PaletteEntry => ({
    id: `${page}/${id}`,
    label,
    note,
    icon,
    words,
    onChoose: () => navigate(`${page}/${id}`),
  });
  return [
    ...experiments.map((one) =>
      entry("/experiments", one.id, one.name, one.code, fieldKinds[one.field].icon, [one.place]),
    ),
    ...flights.map((one) =>
      entry("/flights", one.id, one.id, `${one.from} – ${one.to}`, craftKinds[one.craft].icon),
    ),
    ...stock.map((one) => entry("/stock", one.id, one.name, one.place, stockKinds[one.kind].icon)),
    ...orders.map((one) => entry("/orders", one.id, one.what, one.id, orderIcons[one.state])),
    ...parties.map((one) =>
      entry("/field-parties", one.id, one.name, one.place, RadioTower, [one.purpose]),
    ),
    ...people.map((one) => entry("/team", one.id, one.name, one.role, UsersRound, [one.callSign])),
  ];
}

function Desk() {
  const { path } = useAddress();
  const experiments = useExperiments();
  const people = usePeople();
  const records = useRecords();
  const waiting = useWaiting();
  const [searching, setSearching] = useState(false);
  const page = pageAt(path);
  const [id = "", ...rest] =
    page && path !== page.path ? path.slice(page.path.length + 1).split("/") : [];
  const Page = page && screens[page.key];
  const ObjectOf = page && objects[page.key];
  const frameAreas = areas.map((area: Area) => ({
    ...area,
    pages: area.pages.map((one) => ({
      ...one,
      icon: icons[one.key] ?? LayoutDashboard,
      count: waiting[one.key],
    })),
  }));

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      setSearching((now) => !now);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);

  // Under the address of a record there is only its form.
  const known = rest.length === 0 || (rest.length === 1 && rest[0] === "edit");
  let object: React.ReactNode;
  if (page && id && (id !== "new" || !known)) {
    if (known && ObjectOf) object = <ObjectOf key={id} id={id} />;
    else if (!known || !people.some((one) => one.id === id)) object = <NoRecord page={page.path} />;
  }

  return (
    <>
      <Frame
        brand={{ name: text.desk, mark: <StationMark />, to: "/" }}
        areas={frameAreas}
        page={page?.path}
        search={{ label: text.search, hint: "⌘K", onOpen: () => setSearching(true) }}
        fact={`${format.time(now)} UTC`}
        account={{
          name: text.account.name,
          label: text.account.name,
          content: (
            <AccountPanel
              name={text.account.name}
              role={text.account.role}
              mode={{ label: text.account.mode, control: <ModeChoice /> }}
            >
              <Button kind="quiet" icon={Globe} onClick={() => navigate("/about")}>
                {text.account.about}
              </Button>
              <Button kind="quiet" icon={LogOut} onClick={() => navigate("/sign-in")}>
                {text.account.signOut}
              </Button>
            </AccountPanel>
          ),
        }}
        words={text.frame}
        object={object}
        objectAt={object && page ? `${page.path}/${id}` : undefined}
      >
        {Page ? (
          <Page />
        ) : (
          <Empty
            whole
            icon={MapPinOff}
            title={text.missing.title}
            action={<Button onClick={() => navigate("/")}>{text.missing.action}</Button>}
          />
        )}
      </Frame>
      <ExperimentForm />
      <RecordForm />
      <CommandPalette
        open={searching}
        onClose={() => setSearching(false)}
        label={text.search}
        placeholder={text.palette.placeholder}
        empty={text.palette.empty}
        groups={[
          {
            heading: text.palette.pages,
            entries: pages.map((one) => ({
              id: one.path,
              label: one.label,
              icon: icons[one.key],
              onChoose: () => navigate(one.path),
            })),
          },
          {
            heading: text.palette.records,
            onlyFound: true,
            entries: records,
          },
          {
            heading: text.palette.commands,
            entries: [
              ...adding.map(({ to, label }) => ({
                id: to,
                label,
                icon: Plus,
                onChoose: () => navigate(to),
              })),
              {
                id: "export",
                label: text.experiments.export,
                icon: Download,
                onChoose: () => exportReadings(experiments, "readings"),
              },
              {
                id: "light",
                label: text.account.light,
                icon: Sun,
                words: [text.account.mode],
                onChoose: () => setMode("light"),
              },
              {
                id: "dark",
                label: text.account.dark,
                icon: Moon,
                words: [text.account.mode],
                onChoose: () => setMode("dark"),
              },
              {
                id: "system",
                label: text.account.system,
                icon: Monitor,
                words: [text.account.mode],
                onChoose: () => setMode("system"),
              },
              {
                id: "sign-out",
                label: text.account.signOut,
                icon: LogOut,
                onChoose: () => navigate("/sign-in"),
              },
            ],
          },
        ]}
      />
    </>
  );
}

function Screen() {
  const { path } = useAddress();
  if (path === "/sign-in") return <Door />;
  if (path === "/about") return <Public />;
  if (path === "/parts") return <Parts />;
  if (path.startsWith("/parts/")) return <Part key={path} name={path.slice(7)} />;
  return <Desk />;
}

let shownAt = "";

export function App() {
  const { address } = useAddress();
  useEffect(() => {
    shownAt = address;
  }, [address]);
  useEffect(
    () => onHistory((change) => move(stepBetween(shownAt || "/", currentAddress()), change)),
    [],
  );
  return (
    // Without this Base UI writes style elements of its own into the page.
    <CSPProvider disableStyleElements>
      <Toasts label={text.messages} closeLabel={text.close}>
        <Screen />
      </Toasts>
    </CSPProvider>
  );
}
