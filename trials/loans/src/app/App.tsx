import { Archive, LayoutDashboard, Package, Settings, Truck } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { SegmentedControl } from "../ledger/components/choice";
import { type Mode, setMode, useMode } from "../ledger/lib/mode";
import { AccountPanel, Frame, type FrameArea } from "../ledger/recipes/frame";
import { stateOf } from "../logic/loans";
import { fullDay } from "../logic/words";
import { CouriersPage } from "../pages/CouriersPage";
import { LoanPage } from "../pages/LoanPage";
import { LoansPage } from "../pages/LoansPage";
import { MissingPage } from "../pages/MissingPage";
import { ObjectPage } from "../pages/ObjectPage";
import { ObjectsPage } from "../pages/ObjectsPage";
import { OverviewPage } from "../pages/OverviewPage";
import { SettingsPage } from "../pages/SettingsPage";
import { Palette } from "./Palette";
import { useAddress } from "./router";
import { known, objectOf, user, useStore } from "./store";

interface Shown {
  title: string;
  page?: string;
  list: ReactNode;
  object?: ReactNode;
}

const modes: { value: Mode; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

const keys = [
  ["/", "Search this list"],
  ["⌘K", "Search everything"],
  ["↑ ↓", "From row to row"],
] as const;

export function App() {
  const [path = "/"] = useAddress().split("?");
  const { loans } = useStore();
  const [searching, setSearching] = useState(false);
  const mode = useMode();
  const shown = show(path, loans);

  useEffect(() => {
    document.title = shown.title === "Loans" ? "Loans" : `${shown.title} – Loans`;
  }, [shown.title]);
  // When one object takes the place of another, it begins at its top.
  useEffect(() => {
    document.querySelector("[data-ledger-object]")?.scrollTo(0, 0);
  }, [path]);
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      setSearching((now) => !now);
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);

  const late = loans.filter((loan) => stateOf(loan, known.today) === "late").length;
  const areas: FrameArea[] = [
    {
      key: "overview",
      label: "Overview",
      pages: [{ path: "/", label: "Overview", icon: LayoutDashboard }],
    },
    {
      key: "lending",
      label: "Lending",
      pages: [
        { path: "/loans", label: "Loans", icon: Package, count: late },
        { path: "/couriers", label: "Couriers", icon: Truck },
      ],
    },
    {
      key: "collection",
      label: "Collection",
      pages: [{ path: "/objects", label: "Objects", icon: Archive }],
    },
    {
      key: "settings",
      label: "Settings",
      upkeep: true,
      pages: [{ path: "/settings", label: "Settings", icon: Settings }],
    },
  ];

  return (
    <>
      <Frame
        brand={{ name: "Overview of the loan desk", mark: <Anchor />, to: "/" }}
        areas={areas}
        page={shown.page}
        search={{ label: "Search", hint: "⌘K", onOpen: () => setSearching(true) }}
        fact={<time dateTime={known.today}>{fullDay(known.today)}</time>}
        account={{
          name: user.name,
          label: "Account",
          content: (
            <AccountPanel
              name={user.name}
              role={user.role}
              mode={{
                label: "Colours",
                control: (
                  <SegmentedControl
                    small
                    label="Colours"
                    options={modes}
                    value={mode}
                    onChange={(next) => setMode(next as Mode)}
                  />
                ),
              }}
            >
              <dl className="loans-keys">
                {keys.map(([key, what]) => (
                  <div key={key}>
                    <dt>{key}</dt>
                    <dd>{what}</dd>
                  </div>
                ))}
              </dl>
            </AccountPanel>
          ),
        }}
        words={{
          skip: "Skip to the page",
          functions: "Functions",
          fold: "Fold the menu",
          unfold: "Unfold the menu",
        }}
        object={shown.object}
      >
        {shown.list}
      </Frame>
      <Palette open={searching} onClose={() => setSearching(false)} />
    </>
  );
}

const Anchor = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3v12M12 5l6 8h-6M12 7l-5 6h5" />
    <path d="M3.5 17h17l-2.2 3.5H5.7z" />
  </svg>
);

function show(path: string, loans: ReturnType<typeof useStore>["loans"]): Shown {
  const [, area = "", id, ...rest] = path.split("/");
  const missing = { title: "Page not found", list: <MissingPage /> };
  if (rest.length > 0) return missing;
  switch (area) {
    case "":
      return { title: "Overview", page: "/", list: <OverviewPage /> };
    case "loans": {
      if (id === undefined) return { title: "Loans", page: "/loans", list: <LoansPage /> };
      if (id === "new")
        return {
          title: "New loan",
          page: "/loans",
          list: <LoansPage adding />,
        };
      const loan = loans.find((one) => one.id === id);
      return {
        title: loan ? loan.title : "Loan not found",
        page: "/loans",
        list: <LoansPage />,
        object: loan ? <LoanPage key={id} loan={loan} /> : <MissingPage what="loan" id={id} />,
      };
    }
    case "objects": {
      if (id === undefined) return { title: "Objects", page: "/objects", list: <ObjectsPage /> };
      const object = objectOf(id);
      return {
        title: object ? object.name : "Object not found",
        page: "/objects",
        list: <ObjectsPage />,
        object: object ? (
          <ObjectPage key={id} object={object} />
        ) : (
          <MissingPage what="object" id={id} />
        ),
      };
    }
    case "couriers":
      if (id === undefined || id === "new")
        return {
          title: id ? "Add courier" : "Couriers",
          page: "/couriers",
          list: <CouriersPage adding={id === "new"} />,
        };
      return missing;
    case "settings":
      return id === undefined
        ? { title: "Settings", page: "/settings", list: <SettingsPage /> }
        : missing;
    default:
      return missing;
  }
}
