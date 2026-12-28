import { CSPProvider } from "@base-ui/react/csp-provider";
import {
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
  stockStateOf,
  text,
  useAddress,
  useExperiments,
  useFlights,
  useOrders,
  useParties,
  usePeople,
  useSamples,
  useStock,
  useWaiting,
} from "@openlinkos/livery-example";
import {
  AirplaneTiltIcon,
  BellIcon,
  BroadcastIcon,
  CloudSunIcon,
  DownloadSimpleIcon,
  FlaskIcon,
  GearSixIcon,
  type Icon,
  MapPinLineIcon,
  MonitorIcon,
  MoonIcon,
  PackageIcon,
  PlusIcon,
  SignOutIcon,
  SquaresFourIcon,
  SunIcon,
  TestTubeIcon,
  TruckIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { Button } from "../components/button";
import { SegmentedControl } from "../components/choice";
import { CommandPalette, type PaletteEntry } from "../components/command-palette";
import { Empty } from "../components/empty";
import type { Group } from "../components/list";
import { State } from "../components/state";
import { Toasts } from "../components/toast";
import { type Mode, restoreMode, setMode, useMode } from "../lib/mode";
import { connect, navigate, travel } from "../lib/route";
import { AccountPanel, Frame, type FrameArea } from "../recipes/frame";
import { SinglePage } from "../recipes/single-page";
import { StationMark } from "./brand";
import { Door } from "./door";
import { Experiments } from "./experiments";
import { Flights } from "./flights";
import {
  craftSigns,
  experimentGroups,
  fieldSigns,
  flightGroups,
  groupOf,
  orderGroups,
  partyGroups,
  sampleSigns,
  stockGroups,
  stockSigns,
} from "./kinds";
import { Overview } from "./overview";
import { Parts } from "./parts";
import { Parties, Team } from "./people";
import { Public } from "./public";
import { Samples } from "./samples";
import { Notices, StationSettings } from "./settings";
import { Orders, StockPage } from "./supplies";
import { Weather } from "./weather";

restoreMode();
connect({
  href,
  go,
  current: currentAddress,
  order: areas.map((area) => area.pages.map((page) => page.path)),
});

const signs: Record<string, Icon> = {
  overview: SquaresFourIcon,
  science: FlaskIcon,
  experiments: FlaskIcon,
  samples: TestTubeIcon,
  flights: AirplaneTiltIcon,
  weather: CloudSunIcon,
  supplies: PackageIcon,
  stock: PackageIcon,
  orders: TruckIcon,
  people: UsersThreeIcon,
  team: UsersThreeIcon,
  parties: BroadcastIcon,
  settings: GearSixIcon,
  station: GearSixIcon,
  notices: BellIcon,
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

const adding = [
  { to: "/experiments/new", label: text.experiments.add },
  { to: "/samples/new", label: text.samples.add },
  { to: "/flights/new", label: text.flights.add },
  { to: "/stock/new", label: text.stock.add },
  { to: "/orders/new", label: text.orders.add },
  { to: "/team/new", label: text.team.add },
  { to: "/field-parties/new", label: text.parties.add },
];

/** Every record of the desk, with its state unless that is the ordinary one. */
function useRecords(): PaletteEntry[] {
  const at = (to: string) => ({ id: to, onChoose: () => navigate(to) });
  const stateOf = (groups: Group[], key: string, ordinary?: string) => {
    const group = groupOf(groups, key);
    return key === ordinary ? undefined : <State tone={group.tone}>{group.label}</State>;
  };
  return [
    ...useExperiments().map((one) => ({
      ...at(`/experiments/${one.id}`),
      label: one.name,
      note: `${one.code} ${one.place}`,
      icon: fieldSigns[one.field],
      state: stateOf(experimentGroups, one.state, "recording"),
    })),
    ...useFlights().map((one) => ({
      ...at(`/flights/${one.id}`),
      label: one.id,
      note: `${one.from} – ${one.to}`,
      icon: craftSigns[one.craft],
      state: stateOf(flightGroups, one.state, "landed"),
    })),
    ...useStock().map((one) => ({
      ...at(`/stock/${one.id}`),
      label: one.name,
      note: one.place,
      icon: stockSigns[one.kind],
      state: stateOf(stockGroups, stockStateOf(one), "enough"),
    })),
    ...useOrders().map((one) => ({
      ...at(`/orders/${one.id}`),
      label: one.what,
      note: one.id,
      icon: TruckIcon,
      state: stateOf(orderGroups, one.state, "received"),
    })),
    ...useParties().map((one) => ({
      ...at(`/field-parties/${one.id}`),
      label: one.name,
      note: one.place,
      words: [one.purpose],
      icon: BroadcastIcon,
      state: stateOf(partyGroups, one.state, "well"),
    })),
    ...usePeople().map((one) => ({
      ...at(`/team/${one.id}`),
      label: one.name,
      note: one.role,
      words: [one.callSign],
      icon: UsersThreeIcon,
    })),
    ...useSamples().map((one) => ({
      ...at("/samples"),
      id: `/samples/${one.id}`,
      label: one.name,
      note: one.id,
      icon: sampleSigns[one.kind],
    })),
  ];
}

function ModeChoice() {
  const mode = useMode();
  return (
    <SegmentedControl
      label={text.account.mode}
      value={mode}
      onChange={(value) => setMode(value as Mode)}
      options={[
        { value: "light", label: text.account.light, icon: SunIcon },
        { value: "dark", label: text.account.dark, icon: MoonIcon },
        { value: "system", label: text.account.system, icon: MonitorIcon },
      ]}
    />
  );
}

function Desk() {
  const { path } = useAddress();
  const experiments = useExperiments();
  const records = useRecords();
  const waiting = useWaiting();
  const [searching, setSearching] = useState(false);
  const page = pageAt(path);
  const frameAreas: FrameArea[] = areas.map((area) => ({
    key: area.key,
    label: area.label,
    icon: signs[area.key] ?? SquaresFourIcon,
    count: area.pages.reduce((sum, one) => sum + (waiting[one.key] ?? 0), 0),
    pages: area.pages.map((one) => ({
      key: one.key,
      label: one.label,
      to: one.path,
      count: waiting[one.key],
    })),
  }));
  const Page = page && screens[page.key];

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      setSearching((open) => !open);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);

  return (
    <>
      <Frame
        brand={{ name: text.desk, mark: <StationMark />, to: "/" }}
        areas={frameAreas}
        page={page?.key}
        search={{ label: `${text.search} ⌘K`, onOpen: () => setSearching(true) }}
        fact={
          <>
            {format.time(now)}
            <br /> UTC
          </>
        }
        account={{
          name: text.account.name,
          initials: "IS",
          content: (
            <AccountPanel
              name={text.account.name}
              role={text.account.role}
              links={[
                { label: text.account.about, to: "/about" },
                { label: text.account.signOut, to: "/sign-in" },
              ]}
            >
              <ModeChoice />
            </AccountPanel>
          ),
        }}
        words={text.frame}
      >
        {Page ? (
          <Page />
        ) : (
          <SinglePage title={text.missing.title}>
            <Empty
              icon={MapPinLineIcon}
              title={path}
              action={<Button to="/">{text.missing.action}</Button>}
            />
          </SinglePage>
        )}
      </Frame>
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
              icon: signs[one.key],
              onChoose: () => navigate(one.path),
            })),
          },
          { heading: text.palette.records, onlyFound: true, entries: records },
          {
            heading: text.palette.commands,
            entries: [
              ...adding.map(({ to, label }) => ({
                id: to,
                label,
                icon: PlusIcon,
                onChoose: () => navigate(to),
              })),
              {
                id: "export",
                label: text.experiments.export,
                icon: DownloadSimpleIcon,
                onChoose: () => exportReadings(experiments, "readings"),
              },
              ...(["light", "dark", "system"] as const).map((mode) => ({
                id: mode,
                label: text.account[mode],
                words: [text.account.mode],
                icon: { light: SunIcon, dark: MoonIcon, system: MonitorIcon }[mode],
                onChoose: () => setMode(mode),
              })),
              {
                id: "sign-out",
                label: text.account.signOut,
                icon: SignOutIcon,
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
  if (path === "/parts" || path.startsWith("/parts/"))
    return <Parts only={path.slice("/parts/".length) || undefined} />;
  return <Desk />;
}

let shownAt = "";

export function App() {
  const { address } = useAddress();
  useEffect(() => {
    shownAt = address;
  }, [address]);
  useEffect(() => onHistory((change) => travel(shownAt || "/", currentAddress(), change)), []);
  return (
    // Without this Base UI writes style elements of its own into the page.
    <CSPProvider disableStyleElements>
      <Toasts label={text.messages} closeLabel={text.close}>
        <Screen />
      </Toasts>
    </CSPProvider>
  );
}
