import { type IconName, icons } from "./icons.ts";

/**
 * What people and models write first, because other sets have these names, and what each icon is
 * called here. They are no second names: they only make a message helpful.
 */
const otherWords: Readonly<Partial<Record<IconName, readonly string[]>>> = {
  add: ["plus", "new", "create"],
  agent: ["ai", "assistant", "bot", "robot", "sparkles"],
  alert: ["alarm", "bell", "incident", "siren"],
  api: ["endpoint", "webhook"],
  archive: ["box-archive"],
  attach: ["attachment", "paperclip"],
  back: ["arrow-left"],
  blocked: ["ban", "forbidden"],
  branch: ["git", "git-branch"],
  calendar: ["date"],
  certificate: ["ssl", "tls"],
  chart: ["analytics", "bar-chart", "graph", "line-chart", "metrics", "stats"],
  check: ["checkmark", "done", "ok", "tick"],
  "chevron-end": ["chevron-right"],
  "chevron-start": ["chevron-left"],
  clock: ["time", "timer"],
  close: ["cross", "x"],
  command: ["bolt", "lightning", "zap"],
  connect: ["plug"],
  container: ["cube", "docker"],
  copy: ["clipboard"],
  cpu: ["chip", "processor"],
  danger: ["error", "x-circle"],
  dark: ["moon"],
  dashboard: ["grid", "layout", "overview"],
  database: ["db"],
  delete: ["bin", "trash", "trash-2", "trash-can"],
  disk: ["drive", "hard-drive", "storage", "volume"],
  document: ["book", "docs", "file-text", "page"],
  down: ["arrow-down"],
  duplicate: ["clone"],
  edit: ["pen", "pencil"],
  emergency: ["break-glass", "life-buoy", "lifebuoy", "sos"],
  expand: ["fullscreen", "maximize"],
  external: ["external-link", "open"],
  favorite: ["favourite", "heart", "star"],
  filter: ["funnel"],
  folder: ["directory", "project"],
  forward: ["arrow-right"],
  help: ["question", "question-mark"],
  hide: ["eye-off", "eye-slash"],
  history: ["activity", "audit"],
  home: ["house"],
  image: ["photo", "picture"],
  info: ["information"],
  integration: ["plug", "puzzle"],
  job: ["cron", "task", "worker"],
  key: ["password", "secret", "token"],
  language: ["globe", "translate"],
  light: ["sun"],
  link: ["chain", "url"],
  location: ["map", "map-pin", "marker", "region"],
  log: ["file-text", "logs"],
  machine: ["computer", "desktop", "host", "laptop", "server"],
  mail: ["email", "envelope"],
  maintenance: ["tool", "wrench"],
  memory: ["ram"],
  menu: ["hamburger"],
  message: ["chat", "comment"],
  mixed: ["dash", "minus"],
  monitor: ["heartbeat", "pulse", "uptime"],
  more: ["dots", "ellipsis", "kebab", "more-horizontal", "more-vertical"],
  move: ["drag", "grip"],
  network: ["globe"],
  notification: ["bell"],
  organization: ["building", "company", "workspace"],
  package: ["box", "release"],
  payment: ["billing", "credit-card", "dollar"],
  people: ["group", "team", "users"],
  person: ["account", "profile", "user"],
  pin: ["bookmark"],
  play: ["run", "start"],
  power: ["shutdown"],
  refresh: ["reload", "restart", "retry", "rotate", "sync"],
  remove: ["minus"],
  reveal: ["eye", "view"],
  scan: ["barcode", "qr-code", "viewfinder"],
  schedule: ["cron"],
  search: ["find", "magnifier", "magnifying-glass"],
  security: ["firewall", "shield"],
  settings: ["cog", "config", "gear", "preferences", "sliders"],
  "sign-in": ["login"],
  "sign-out": ["logout"],
  success: ["check-circle"],
  table: ["columns", "rows"],
  tag: ["label"],
  terminal: ["console", "shell"],
  up: ["arrow-up"],
  vault: ["safe"],
  warning: ["alert-triangle", "triangle"],
  website: ["globe", "site", "web"],
};

/** The other words for an icon, for the documentation. */
export const otherWordsFor = (name: IconName): readonly string[] => otherWords[name] ?? [];

const words = Object.entries(otherWords) as [IconName, readonly string[]][];

/** The icons that a name from elsewhere can mean. More than one when the name says too little. */
export function iconsMeantBy(name: string): readonly IconName[] {
  const plain = name
    .replace(/([a-z\d])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .replace(/^icon-|-icon$/g, "");
  if (Object.hasOwn(icons, plain)) return [plain as IconName];
  return words.filter(([, others]) => others.includes(plain)).map(([icon]) => icon);
}

/** What to write instead of a name that no icon has. Nothing for one that is right. */
export function iconMistake(name: string): string | undefined {
  if (Object.hasOwn(icons, name)) return undefined;
  const meant = iconsMeantBy(name);
  const instead =
    meant.length > 0
      ? `Write ${meant.map((icon) => `“${icon}” (${icons[icon].use.replace(/\.$/, "")})`).join(" or ")}.`
      : "The page “Conventions” lists the names under “Icons”. When none fits, leave the icon out.";
  return `There is no icon “${name}”. ${instead}`;
}
