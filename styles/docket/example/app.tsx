import { CSPProvider } from "@base-ui/react/csp-provider";
import {
  areas,
  currentAddress,
  format,
  go,
  href,
  now,
  onHistory,
  pageAt,
  pages,
  text,
  toHandle,
  useAddress,
  useExperiments,
} from "@openlinkos/livery-example";
import {
  AirplaneTiltIcon,
  BellIcon,
  BroadcastIcon,
  CloudSunIcon,
  FlaskIcon,
  GearSixIcon,
  type Icon,
  MapPinLineIcon,
  MonitorIcon,
  MoonIcon,
  PackageIcon,
  SquaresFourIcon,
  SunIcon,
  TestTubeIcon,
  TruckIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { Button } from "../components/button";
import { SegmentedControl } from "../components/choice";
import { CommandPalette } from "../components/command-palette";
import { Empty } from "../components/empty";
import { State } from "../components/state";
import { Toasts } from "../components/toast";
import { type Mode, restoreMode, setMode, useMode } from "../lib/mode";
import { move } from "../lib/move";
import { connect, navigate, stepBetween } from "../lib/route";
import { AccountPanel, Frame, type FrameArea } from "../recipes/frame";
import { SinglePage } from "../recipes/single-page";
import { StationMark } from "./brand";
import { Door } from "./door";
import { Experiments } from "./experiments";
import { Flights } from "./flights";
import { experimentGroups, fieldSigns, groupOf } from "./kinds";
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

const urgent = (kind: string) => toHandle.filter((one) => one.urgent && one.kind === kind).length;
const counts: Record<string, number> = {
  science: urgent("experiment"),
  supplies: urgent("stock"),
  people: urgent("party"),
};

const frameAreas: FrameArea[] = areas.map((area) => ({
  key: area.key,
  label: area.label,
  icon: signs[area.key] ?? SquaresFourIcon,
  count: counts[area.key],
  pages: area.pages.map((page) => ({ key: page.key, label: page.label, to: page.path })),
}));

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
  const [searching, setSearching] = useState(false);
  const page = pageAt(path);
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
          {
            heading: text.palette.experiments,
            onlyFound: true,
            entries: experiments.map((one) => {
              const group = groupOf(experimentGroups, one.state);
              return {
                id: one.id,
                label: one.name,
                note: `${one.code} ${one.place}`,
                icon: fieldSigns[one.field],
                state:
                  one.state === "recording" ? undefined : (
                    <State tone={group.tone}>{group.label}</State>
                  ),
                onChoose: () => navigate(`/experiments/${one.id}`),
              };
            }),
          },
          {
            heading: text.account.mode,
            entries: (["light", "dark", "system"] as const).map((mode) => ({
              id: mode,
              label: text.account[mode],
              icon: { light: SunIcon, dark: MoonIcon, system: MonitorIcon }[mode],
              onChoose: () => setMode(mode),
            })),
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
  useEffect(
    () => onHistory((change) => move(stepBetween(shownAt || "/", currentAddress()), change)),
    [],
  );
  return (
    // Without this Base UI writes style elements of its own into the page.
    <CSPProvider disableStyleElements>
      <Toasts closeLabel={text.close}>
        <Screen />
      </Toasts>
    </CSPProvider>
  );
}
