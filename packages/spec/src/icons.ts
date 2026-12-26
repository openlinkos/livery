interface IconDefinition {
  readonly group: "action" | "direction" | "state" | "object";
  /** What it stands for. */
  readonly use: string;
  /** It points along the text, so it is mirrored where text runs from right to left. */
  readonly directional?: true;
}

/**
 * Every icon a component or a project can ask for, by what it stands for. The style decides how each
 * one looks. In one style no two of them look the same.
 */
export const icons = {
  add: { group: "action", use: "Make a new one, or add one to a list." },
  archive: { group: "action", use: "Put away without deleting." },
  attach: { group: "action", use: "Add a file to something." },
  close: { group: "action", use: "Close or dismiss." },
  connect: { group: "action", use: "Open a connection." },
  copy: { group: "action", use: "Copy to the clipboard." },
  delete: { group: "action", use: "Delete for good." },
  disconnect: { group: "action", use: "End a connection." },
  download: { group: "action", use: "Save a file from the product, exports included." },
  duplicate: { group: "action", use: "Make a second one with the same content." },
  edit: { group: "action", use: "Change it." },
  expand: { group: "action", use: "Show it on the whole screen." },
  favorite: { group: "action", use: "Mark as a favourite, or: is one." },
  filter: { group: "action", use: "Show only some." },
  generate: { group: "action", use: "Let the product make a value." },
  hide: { group: "action", use: "Cover a secret again." },
  lock: { group: "action", use: "Lock, or: is locked." },
  menu: { group: "action", use: "Open the navigation." },
  more: { group: "action", use: "Open the menu with further actions." },
  move: { group: "action", use: "Drag to another place." },
  mute: { group: "action", use: "Stop notifications." },
  pause: { group: "action", use: "Stop for a while." },
  pin: { group: "action", use: "Keep in reach." },
  play: { group: "action", use: "Start or go on." },
  power: { group: "action", use: "Switch on or off." },
  redo: { group: "action", use: "Do again what was undone.", directional: true },
  refresh: { group: "action", use: "Load again, try again." },
  remove: { group: "action", use: "Take off a list. The thing itself stays." },
  reveal: { group: "action", use: "Show a secret." },
  save: { group: "action", use: "Save." },
  scan: { group: "action", use: "Read a code with the camera." },
  search: { group: "action", use: "Search." },
  send: { group: "action", use: "Send.", directional: true },
  settings: { group: "action", use: "Change how something works." },
  share: { group: "action", use: "Give others access." },
  "sign-in": { group: "action", use: "Sign in.", directional: true },
  "sign-out": { group: "action", use: "Sign out.", directional: true },
  sort: { group: "action", use: "Can be sorted." },
  stop: { group: "action", use: "End something that runs." },
  undo: { group: "action", use: "Take back.", directional: true },
  unlock: { group: "action", use: "Unlock, or: is not locked." },
  upload: { group: "action", use: "Give the product a file, imports included." },

  back: { group: "direction", use: "To where one came from.", directional: true },
  "chevron-down": { group: "direction", use: "Opens below, or: is open." },
  "chevron-end": { group: "direction", use: "The next page or level.", directional: true },
  "chevron-start": { group: "direction", use: "The previous page or level.", directional: true },
  "chevron-up": { group: "direction", use: "Closes upwards." },
  down: { group: "direction", use: "Falling, sorted from high to low, or: to the end." },
  external: { group: "direction", use: "Leads out of the product.", directional: true },
  forward: {
    group: "direction",
    use: "Leads on, or from one thing to another.",
    directional: true,
  },
  up: { group: "direction", use: "Rising, sorted from low to high, or: to the start." },

  blocked: { group: "state", use: "Not allowed." },
  check: { group: "state", use: "Chosen, or done." },
  danger: { group: "state", use: "The status danger." },
  dark: { group: "state", use: "Dark mode." },
  help: { group: "state", use: "An explanation." },
  info: { group: "state", use: "The status info." },
  light: { group: "state", use: "Light mode." },
  mixed: { group: "state", use: "Some of them are chosen." },
  neutral: { group: "state", use: "The status neutral." },
  offline: { group: "state", use: "No connection." },
  success: { group: "state", use: "The status success." },
  system: { group: "state", use: "The mode follows the system." },
  warning: { group: "state", use: "The status warning." },

  agent: { group: "object", use: "A program that acts by itself." },
  alert: { group: "object", use: "Something that calls for a person." },
  api: { group: "object", use: "An interface for programs." },
  branch: { group: "object", use: "A branch of a repository." },
  calendar: { group: "object", use: "A date." },
  certificate: { group: "object", use: "A certificate." },
  chart: { group: "object", use: "Figures over time." },
  clock: { group: "object", use: "A time or a duration." },
  cloud: { group: "object", use: "A provider or a region." },
  cluster: { group: "object", use: "Machines that work as one." },
  code: { group: "object", use: "Source code." },
  command: { group: "object", use: "A command that is run at once." },
  container: { group: "object", use: "A container." },
  cpu: { group: "object", use: "Processing power." },
  dashboard: { group: "object", use: "An overview." },
  database: { group: "object", use: "A database." },
  disk: { group: "object", use: "Storage." },
  document: { group: "object", use: "A text to read." },
  emergency: { group: "object", use: "The way in when no other is open." },
  file: { group: "object", use: "A file." },
  folder: { group: "object", use: "A folder or a collection." },
  history: { group: "object", use: "What happened before." },
  home: { group: "object", use: "The first page." },
  image: { group: "object", use: "A picture." },
  integration: { group: "object", use: "A connection to another product." },
  job: { group: "object", use: "Work that runs by itself." },
  key: { group: "object", use: "A key or a token." },
  language: { group: "object", use: "The language." },
  link: { group: "object", use: "An address." },
  list: { group: "object", use: "A list." },
  location: { group: "object", use: "A place." },
  log: { group: "object", use: "A log." },
  machine: { group: "object", use: "A computer or a server." },
  mail: { group: "object", use: "E-mail." },
  maintenance: { group: "object", use: "Planned work on something." },
  memory: { group: "object", use: "Working memory." },
  message: { group: "object", use: "A message or a comment." },
  monitor: { group: "object", use: "A check that repeats." },
  network: { group: "object", use: "A network." },
  notification: { group: "object", use: "Notifications." },
  organization: { group: "object", use: "A company or a workspace." },
  package: { group: "object", use: "A package or a release." },
  payment: { group: "object", use: "Money." },
  people: { group: "object", use: "A group of people." },
  person: { group: "object", use: "One person." },
  phone: { group: "object", use: "A phone." },
  schedule: { group: "object", use: "When something runs." },
  security: { group: "object", use: "Protection, rules." },
  table: { group: "object", use: "A table." },
  tag: { group: "object", use: "A tag." },
  terminal: { group: "object", use: "A terminal." },
  vault: { group: "object", use: "Where secrets are kept." },
  website: { group: "object", use: "A site on the web." },
} as const satisfies Record<string, IconDefinition>;

/** One of the names in `icons`. They say what is meant, not what is drawn: `delete`, not `trash`. */
export type IconName = Extract<keyof typeof icons, string>;

export const iconNames = Object.keys(icons) as IconName[];

/**
 * How an icon is drawn: outlines as SVG path data. A string is drawn the way the set is drawn. The
 * object form is for a shape that differs, such as a dot in a set of lines.
 */
export type IconShape =
  string | { readonly d: string; readonly draw?: "stroke" | "fill"; readonly opacity?: number };

export interface IconSet {
  /** Where the icons are from: the name of the set, or "own". */
  readonly source: string;
  readonly licence: string;
  /** Width and height of the square they are drawn on. */
  readonly grid: number;
  readonly draw: "stroke" | "fill";
  readonly glyphs: Readonly<Record<IconName, readonly IconShape[]>>;
}
