import { CSPProvider } from "@base-ui/react/csp-provider";
import {
  type Area,
  areas,
  currentAddress,
  experiments,
  format,
  go,
  href,
  now,
  onHistory,
  pageAt,
  pages,
  parties,
  text,
  toHandle,
  useAddress,
  useExperiments,
} from "@openlinkos/livery-example";
import {
  Bell,
  CloudSun,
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
import { CommandPalette } from "../components/command-palette";
import { Empty } from "../components/record";
import { Toasts } from "../components/toast";
import { type Mode, restoreMode, setMode, useMode } from "../lib/mode";
import { move } from "../lib/move";
import { connect, navigate, stepBetween } from "../lib/navigation";
import { AccountPanel, Frame } from "../recipes/frame";
import { StationMark } from "./brand";
import { Door } from "./door";
import { ExperimentForm } from "./experiment-form";
import { ExperimentPage, Experiments } from "./experiments";
import { FlightPage, Flights } from "./flights";
import { fieldKinds } from "./kinds";
import { Overview } from "./overview";
import { Part, Parts } from "./parts";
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

const counts: Record<string, number> = {
  experiments: experiments.filter((one) => one.state === "stopped").length,
  stock: toHandle.filter((one) => one.kind === "stock" && one.urgent).length,
  parties: parties.filter((one) => one.state === "late").length,
};

const frameAreas = areas.map((area: Area) => ({
  ...area,
  pages: area.pages.map((page) => ({
    ...page,
    icon: icons[page.key] ?? LayoutDashboard,
    count: counts[page.key],
  })),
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

function Desk() {
  const { path } = useAddress();
  const found = useExperiments();
  const [searching, setSearching] = useState(false);
  const page = pageAt(path);
  const inside = page && path !== page.path ? path.slice(page.path.length + 1) : "";
  const Page = page && screens[page.key];

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      setSearching((now) => !now);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);

  const object =
    page?.key === "experiments" && inside && inside !== "new" ? (
      <ExperimentPage key={inside} id={inside} />
    ) : page?.key === "flights" && inside ? (
      <FlightPage key={inside} id={inside} />
    ) : undefined;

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
        objectAt={object ? path : undefined}
      >
        {Page ? (
          <Page />
        ) : (
          <Empty
            icon={MapPinOff}
            title={text.missing.title}
            action={<Button onClick={() => navigate("/")}>{text.missing.action}</Button>}
          />
        )}
      </Frame>
      <ExperimentForm open={path === "/experiments/new"} />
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
            heading: text.palette.experiments,
            onlyFound: true,
            entries: found.map((one) => ({
              id: one.id,
              label: one.name,
              note: one.code,
              words: [one.place],
              icon: fieldKinds[one.field].icon,
              onChoose: () => navigate(`/experiments/${one.id}`),
            })),
          },
          {
            heading: text.palette.commands,
            entries: [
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
      <Toasts closeLabel={text.close}>
        <Screen />
      </Toasts>
    </CSPProvider>
  );
}
