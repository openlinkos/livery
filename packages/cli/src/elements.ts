import type { JSXOpeningElement } from "oxc-parser";
import { attributeOf, nameOf, wordOf } from "./source.ts";

/** What a person enters something in. Each has a `name` for its `Form`, and `onValueChange`. */
export const controls: ReadonlySet<string> = new Set([
  "Checkbox",
  "Combobox",
  "DateTimeInput",
  "DurationInput",
  "FileInput",
  "NumberInput",
  "OneTimeCodeInput",
  "RadioGroup",
  "SearchInput",
  "SecretInput",
  "SegmentedControl",
  "Select",
  "Switch",
  "TextInput",
  "Textarea",
  "TimeRangeInput",
]);

/** What a project uses instead of an element of HTML. Elements that are not here have no component. */
export const componentsFor: Readonly<Record<string, readonly string[]>> = {
  a: ["Link", "Button"],
  article: ["Card", "Section"],
  aside: ["Split", "Drawer"],
  button: ["Button", "IconButton"],
  code: ["Code"],
  dd: ["FactList"],
  details: ["Collapsible"],
  dialog: ["Dialog", "ConfirmDialog", "Drawer"],
  div: ["Stack", "Inline", "Grid", "Split"],
  dl: ["FactList"],
  dt: ["FactList"],
  fieldset: ["Section", "RadioGroup"],
  figure: ["Section"],
  footer: ["Section"],
  form: ["Form"],
  h1: ["PageHeader"],
  h2: ["Section"],
  h3: ["Section"],
  h4: ["Section"],
  h5: ["Section"],
  h6: ["Section"],
  header: ["PageHeader"],
  hr: ["Section"],
  i: ["Icon"],
  input: ["TextInput", "NumberInput", "Checkbox", "Switch"],
  kbd: ["Shortcut"],
  label: ["Field"],
  legend: ["Section"],
  li: ["Table", "FactList", "Timeline"],
  main: ["Page", "AppShell"],
  meter: ["Meter"],
  nav: ["NavList", "Breadcrumb", "Tabs"],
  ol: ["Table", "FactList", "Timeline"],
  optgroup: ["Select"],
  option: ["Select"],
  output: ["Amount"],
  pre: ["CodeBlock"],
  progress: ["Progress"],
  section: ["Section"],
  select: ["Select", "Combobox"],
  small: ["Section", "Field"],
  span: ["Inline", "StatusBadge", "Tag"],
  summary: ["Collapsible"],
  svg: ["Icon", "LineChart", "BarChart"],
  table: ["Table"],
  tbody: ["Table"],
  td: ["Table"],
  textarea: ["Textarea"],
  tfoot: ["Table"],
  th: ["Table"],
  thead: ["Table"],
  time: ["Time"],
  tr: ["Table"],
  ul: ["Table", "FactList", "Timeline"],
};

/** An `<input>` says itself what it takes. */
const inputs: Readonly<Record<string, readonly string[]>> = {
  button: ["Button"],
  checkbox: ["Checkbox", "Switch"],
  date: ["DateTimeInput"],
  "datetime-local": ["DateTimeInput"],
  file: ["FileInput"],
  number: ["NumberInput"],
  password: ["SecretInput"],
  radio: ["RadioGroup"],
  search: ["SearchInput"],
  submit: ["Button"],
  tel: ["TextInput"],
  text: ["TextInput"],
  email: ["TextInput"],
  url: ["TextInput"],
};

/** What a `<div>` is that was given a role, because HTML had no element for it. */
const roles: Readonly<Record<string, readonly string[]>> = {
  alert: ["Callout", "Toasts"],
  alertdialog: ["ConfirmDialog"],
  button: ["Button", "IconButton"],
  checkbox: ["Checkbox"],
  combobox: ["Combobox"],
  dialog: ["Dialog", "ConfirmDialog", "Drawer"],
  link: ["Link"],
  list: ["Table", "FactList", "Timeline"],
  listbox: ["Select", "Combobox"],
  menu: ["Menu"],
  menuitem: ["Menu"],
  navigation: ["NavList", "Breadcrumb", "Tabs"],
  progressbar: ["Progress", "Meter"],
  radiogroup: ["RadioGroup", "SegmentedControl"],
  search: ["FilterBar", "SearchInput"],
  status: ["StatusBadge", "Toasts"],
  switch: ["Switch"],
  tab: ["Tabs"],
  table: ["Table"],
  tablist: ["Tabs"],
  tooltip: ["Tooltip"],
  tree: ["Tree"],
};

/** What to use for an element whose attributes say more than its name does. */
export function componentFor(element: JSXOpeningElement): readonly string[] | undefined {
  const word = (name: string) => wordOf(attributeOf(element.attributes, name)) ?? "";
  if (nameOf(element) === "input") {
    const type = word("type");
    return Object.hasOwn(inputs, type) ? inputs[type] : undefined;
  }
  const role = word("role");
  return Object.hasOwn(roles, role) ? roles[role] : undefined;
}
