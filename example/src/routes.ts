import { text } from "./text.ts";

export interface Page {
  key: string;
  path: string;
  label: string;
}

/** One function of the application, with its pages. */
export interface Area {
  key: string;
  label: string;
  pages: Page[];
  /** Functions for the running of the station stand apart from those for the work. */
  upkeep?: boolean;
}

export const areas: Area[] = [
  {
    key: "overview",
    label: text.overview.title,
    pages: [{ key: "overview", path: "/", label: text.overview.title }],
  },
  {
    key: "science",
    label: text.areas.science,
    pages: [
      { key: "experiments", path: "/experiments", label: text.experiments.title },
      { key: "samples", path: "/samples", label: text.samples.title },
    ],
  },
  {
    key: "flights",
    label: text.flights.title,
    pages: [
      { key: "flights", path: "/flights", label: text.flights.title },
      { key: "weather", path: "/weather", label: text.weather.title },
    ],
  },
  {
    key: "supplies",
    label: text.areas.supplies,
    pages: [
      { key: "stock", path: "/stock", label: text.stock.title },
      { key: "orders", path: "/orders", label: text.orders.title },
    ],
  },
  {
    key: "people",
    label: text.areas.people,
    upkeep: true,
    pages: [
      { key: "team", path: "/team", label: text.team.title },
      { key: "parties", path: "/field-parties", label: text.parties.title },
    ],
  },
  {
    key: "settings",
    label: text.areas.settings,
    upkeep: true,
    pages: [
      { key: "station", path: "/settings", label: text.settings.station.title },
      { key: "notices", path: "/settings/notices", label: text.settings.notices.title },
    ],
  },
];

export const pages = areas.flatMap((area) => area.pages);

/** The page that a path belongs to: the longest one that contains it. */
export function pageAt(path: string): Page | undefined {
  return pages
    .filter((page) => path === page.path || (page.path !== "/" && path.startsWith(`${page.path}/`)))
    .sort((one, other) => other.path.length - one.path.length)[0];
}

export const areaOf = (page: Page | undefined) =>
  areas.find((area) => page && area.pages.includes(page));

/** The recipes of the specification. Every style draws at least one screen of each. */
export type Recipe =
  | "frame"
  | "overview"
  | "list"
  | "object"
  | "single"
  | "form"
  | "settings"
  | "sign-in"
  | "public"
  | "empty"
  | "no-match"
  | "loading"
  | "error";

export interface Screen {
  id: string;
  recipe: Recipe;
  title: string;
  address: string;
}

/** The screens that the preview, the pictures and the checks go through, in this order. */
export const screens: Screen[] = [
  { id: "overview", recipe: "overview", title: "Overview", address: "/" },
  { id: "experiments", recipe: "list", title: "Experiments", address: "/experiments" },
  {
    id: "experiment",
    recipe: "object",
    title: "One experiment",
    address: "/experiments/firn-temperature",
  },
  {
    id: "experiment-stopped",
    recipe: "object",
    title: "One that stopped",
    address: "/experiments/seismometer-array",
  },
  {
    id: "experiment-form",
    recipe: "form",
    title: "Add an experiment",
    address: "/experiments/new",
  },
  { id: "flights", recipe: "list", title: "Flights", address: "/flights" },
  { id: "flight", recipe: "object", title: "One flight", address: "/flights/FS-214" },
  { id: "weather", recipe: "single", title: "Weather", address: "/weather" },
  { id: "stock", recipe: "list", title: "Stock", address: "/stock" },
  { id: "orders", recipe: "list", title: "Orders", address: "/orders" },
  { id: "team", recipe: "list", title: "Team", address: "/team" },
  { id: "parties", recipe: "list", title: "Field parties", address: "/field-parties" },
  { id: "settings", recipe: "settings", title: "Settings", address: "/settings" },
  { id: "notices", recipe: "settings", title: "Notices", address: "/settings/notices" },
  { id: "samples", recipe: "empty", title: "Nothing there yet", address: "/samples" },
  { id: "no-match", recipe: "no-match", title: "Nothing found", address: "/experiments?q=whale" },
  { id: "loading", recipe: "loading", title: "Loading", address: "/experiments?show=loading" },
  {
    id: "failed",
    recipe: "error",
    title: "Could not be loaded",
    address: "/experiments?show=failed",
  },
  { id: "sign-in", recipe: "sign-in", title: "Sign in", address: "/sign-in" },
  { id: "public", recipe: "public", title: "Public page", address: "/about" },
];
