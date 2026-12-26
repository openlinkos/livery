/** What components are about, for the lists of the site and the documents. */
export const groups = {
  foundation: "Foundation",
  frame: "Frame and layout",
  fields: "Fields",
  data: "Showing and finding things",
  tables: "Tables and machine output",
  charts: "Figures, charts and time",
  overlays: "Overlays and feedback",
} as const;

export type GroupName = keyof typeof groups;

export interface CatalogueEntry {
  readonly group: GroupName;
  /** What the behaviour is built on. */
  readonly library: string;
  /** What was decided about it, and is not to be seen in its interface. */
  readonly note?: string;
}

const own = "own";
const base = (part: string) => `Base UI ${part}`;

export const catalogue = {
  Button: {
    group: "foundation",
    library: base("Button"),
  },
  Field: {
    group: "foundation",
    library: base("Field"),
    note: "Settings use it too, with the label beside the control. There is no SettingRow.",
  },
  Icon: {
    group: "foundation",
    library: own,
  },
  IconButton: {
    group: "foundation",
    library: base("Button"),
  },
  Link: {
    group: "foundation",
    library: own,
  },
  TextInput: {
    group: "foundation",
    library: base("Input"),
  },

  Stack: {
    group: "frame",
    library: own,
    note: "Layout. Its props are fixed in layout.md.",
  },
  Inline: {
    group: "frame",
    library: own,
    note: "Layout. Its props are fixed in layout.md.",
  },
  Grid: {
    group: "frame",
    library: own,
    note: "Layout. Its props are fixed in layout.md.",
  },
  Split: {
    group: "frame",
    library: own,
    note: "Layout. Its props are fixed in layout.md.",
  },
  ListDetail: {
    group: "frame",
    library: own,
    note: "For work that goes from one entry to the next. A `Split` would put the detail under a long list where there is no room, and a `Drawer` covers the list.",
  },
  Page: {
    group: "frame",
    library: own,
    note: "Layout. Its props are fixed in layout.md.",
  },
  AppShell: {
    group: "frame",
    library: base("Drawer"),
    note: "Below `medium` the sidebar opens over the page. A product in which different people use different parts has `areas` in the top bar. Has the link that skips to the content. The document scrolls, not a box in it, so that the browser keeps the place and hides its bars on a phone.",
  },
  NavList: {
    group: "frame",
    library: base("Collapsible"),
    note: "Sidebar, areas and settings menu are the same thing. Entries are data, with a count. In the bar of an `AppShell` it is a row, which it knows from its place.",
  },
  Breadcrumb: {
    group: "frame",
    library: own,
  },
  PageHeader: {
    group: "frame",
    library: own,
    note: "Also the head of an object's page. There is no ObjectHeader.",
  },
  Tabs: {
    group: "frame",
    library: base("Tabs"),
    note: "Entries are data, with a count. With panels it is one stop for Tab; with addresses it is a navigation, and every entry is a stop.",
  },
  Section: {
    group: "frame",
    library: own,
    note: "Whether it has a frame is up to the style. There is no SettingsGroup.",
  },
  Card: {
    group: "frame",
    library: own,
    note: "Not a frame around part of a page. That is a Section.",
  },

  Form: {
    group: "fields",
    library: own,
    note: "Not Base UI Form: that one does not call `onSubmit` while a field has an error, so a form could not be sent again after the server refused it.",
  },
  Textarea: { group: "fields", library: base("Field") },
  NumberInput: {
    group: "fields",
    library: base("NumberField"),
  },
  DurationInput: {
    group: "fields",
    library: base("NumberField"),
    note: "The value is a number of seconds.",
  },
  SearchInput: {
    group: "fields",
    library: base("Input"),
  },
  SecretInput: {
    group: "fields",
    library: base("PasswordField"),
    note: "Base UI marks PasswordField as a preview. If it falls short, build on Input. The strength is a word: how strong a secret is cannot be measured in parts of a whole.",
  },
  OneTimeCodeInput: {
    group: "fields",
    library: base("OTPField"),
    note: "Not input-otp: it adds a style element.",
  },
  FileInput: {
    group: "fields",
    library: "react-dropzone",
  },
  Select: {
    group: "fields",
    library: base("Select"),
    note: "Options are data.",
  },
  Combobox: {
    group: "fields",
    library: base("Combobox"),
    note: "Options are data. A server can find them while a person types.",
  },
  Checkbox: {
    group: "fields",
    library: base("Checkbox"),
    note: "Carries its own label. With options as data it is a group.",
  },
  RadioGroup: {
    group: "fields",
    library: base("RadioGroup"),
    note: "Options are data, with a line of help each. Also as cards.",
  },
  Switch: {
    group: "fields",
    library: base("Switch"),
    note: "Carries its own label unless it stands in a Field.",
  },
  SegmentedControl: {
    group: "fields",
    library: base("RadioGroup"),
  },

  StatusBadge: {
    group: "data",
    library: own,
  },
  Tag: {
    group: "data",
    library: own,
  },
  Identity: {
    group: "data",
    library: base("Avatar"),
    note: "Includes the mark alone, and nobody, for something without an owner.",
  },
  IdentityGroup: {
    group: "data",
    library: own,
  },
  FactList: {
    group: "data",
    library: own,
  },
  Code: {
    group: "data",
    library: own,
    note: "Not named Mono: that says how it looks.",
  },
  QrCode: {
    group: "data",
    library: "lean-qr",
    note: "Always black on white. The suite reads it back from a picture of the page, in light and dark.",
  },
  Shortcut: {
    group: "data",
    library: own,
  },
  CopyButton: {
    group: "data",
    library: own,
  },
  Timeline: {
    group: "data",
    library: own,
    note: "For steps and for history alike.",
  },
  Tree: {
    group: "data",
    library: own,
    note: "Follows the ARIA tree pattern, with one tab stop.",
  },
  Collapsible: {
    group: "data",
    library: base("Collapsible"),
  },
  CommandPalette: {
    group: "data",
    library: base("Dialog and Autocomplete"),
    note: "Not cmdk: it brings a second dialog library. It searches by itself, and what a server found is marked `always`.",
  },
  ObjectSwitcher: {
    group: "data",
    library: base("Combobox"),
    note: "The way to another object of the same kind. For a choice in a form there is Combobox.",
  },

  Table: {
    group: "tables",
    library: "TanStack Table and Virtual",
    note: "Generic over its row: `TableProps<Row = unknown>`. Columns take the width of what is in them and cannot be dragged.",
  },
  FilterBar: {
    group: "tables",
    library: base("Select"),
    note: "A filter is a control of its own: it stands in one line with its name and what is chosen, and is empty most of the time.",
  },
  BulkBar: {
    group: "tables",
    library: base("Toolbar"),
  },
  Pagination: {
    group: "tables",
    library: own,
  },
  CodeBlock: {
    group: "tables",
    library: own,
    note: "Without colours for syntax. They would need roles of their own.",
  },
  LogViewer: {
    group: "tables",
    library: "TanStack Virtual",
  },
  Diff: {
    group: "tables",
    library: "diff",
  },
  Terminal: {
    group: "tables",
    library: "xterm.js",
    note: "xterm.js is loaded when the first terminal is shown. It would add three style elements, which the policy forbids: `dress.ts` keeps them out, partly through fields that xterm.js does not promise. Therefore its version is pinned exactly, and a test fails when it changes.",
  },

  Stat: {
    group: "charts",
    library: own,
    note: "Does not take a figure without a reference.",
  },
  Amount: {
    group: "charts",
    library: "Intl",
    note: "In a line, where `Stat` is a tile. Before it, projects had to write units and digits themselves.",
  },
  Sparkline: {
    group: "charts",
    library: "d3-shape",
    note: "An image with a text that names the first, last, lowest and highest value. It has no table: it is the sign beside a figure, not a chart to read.",
  },
  LineChart: {
    group: "charts",
    library: "d3-scale, d3-shape",
    note: "There is no AreaChart: whether areas are filled follows from `figures`.",
  },
  BarChart: {
    group: "charts",
    library: "d3-scale",
    note: "The bars are boxes and not an `svg`, so that a style can round, fill and frame them, and so that long names wrap.",
  },
  StatusStrip: {
    group: "charts",
    library: own,
    note: "Every interval can be read with the arrow keys, so there is no table beside it.",
  },
  Meter: {
    group: "charts",
    library: base("Meter"),
  },
  Progress: {
    group: "charts",
    library: base("Progress"),
  },
  Time: {
    group: "charts",
    library: "Intl",
  },
  DateTimeInput: {
    group: "charts",
    library: "React Aria (react-aria-components), Base UI Popover",
    note: "The value is an ISO 8601 string. `LiveryProvider` keeps React Aria from adding a style element.",
  },
  TimeRangeInput: {
    group: "charts",
    library: "React Aria (react-aria-components), Base UI Popover",
  },

  Dialog: {
    group: "overlays",
    library: base("Dialog"),
  },
  ConfirmDialog: {
    group: "overlays",
    library: base("AlertDialog"),
  },
  Drawer: {
    group: "overlays",
    library: base("Drawer"),
  },
  Popover: {
    group: "overlays",
    library: base("Popover"),
  },
  Tooltip: {
    group: "overlays",
    library: base("Tooltip"),
  },
  Menu: {
    group: "overlays",
    library: base("Menu"),
    note: "Entries are data.",
  },
  Toasts: {
    group: "overlays",
    library: base("Toast"),
    note: "Rendered once. The function `toast` beside it shows a message. Not sonner: it adds a style element.",
  },
  Callout: {
    group: "overlays",
    library: own,
  },
  SaveBar: {
    group: "overlays",
    library: own,
  },
  EmptyState: {
    group: "overlays",
    library: own,
    note: "Nothing yet, nothing matches, no access, not found, failed. There is no ErrorState.",
  },
  Skeleton: {
    group: "overlays",
    library: own,
  },
  LiveIndicator: {
    group: "overlays",
    library: own,
  },
} as const satisfies Record<string, CatalogueEntry>;

export type CatalogueName = keyof typeof catalogue;
