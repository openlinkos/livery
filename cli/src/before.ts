import { execFileSync } from "node:child_process";
import { basename, join, posix } from "node:path";
import { unpack } from "./archive.ts";
import { changedIn } from "./changes.ts";
import type { FileFinding } from "./check.ts";
import { declared, isSource, type Source, sources, withoutComments } from "./files.ts";
import { type Lock, packageOf, paths } from "./project.ts";
import { type Manifest, styleAt } from "./styles.ts";
import { importsIn, namesFrom } from "./uses.ts";

const git = (root: string, ...words: string[]) =>
  execFileSync("git", words, {
    cwd: root,
    maxBuffer: 2 ** 28,
    stdio: ["ignore", "pipe", "ignore"],
  });

const isTest = /(^|\/)(tests?|e2e|__tests__)\/|\.(test|spec|stories)\./;
const isSheet = (one: Source) => /\.(css|scss|less)$/.test(one.path);

/**
 * The source as it was before Livery came into the project, from Git: before the commit that brought the lock, because
 * a whole change of style can be put together into that one. What the project wrote beside an earlier style of Livery
 * is not the interface before, so nothing is said about it. Without the commit nobody can say.
 */
export function sourceBefore(root: string, lock: Lock): Source[] | undefined {
  const say = (...words: string[]) =>
    git(root, ...words)
      .toString("utf8")
      .trim();
  try {
    const prefix = say("rev-parse", "--show-prefix");
    // A lock that is not in Git yet stands beside the last commit, which still has the interface before.
    const isKept = say("ls-tree", "--name-only", "HEAD", "--", paths.lock) !== "";
    const commit = isKept
      ? `${say("log", "-1", "--diff-filter=A", "--format=%H", "--", paths.lock)}^`
      : "HEAD";
    // From a folder below, Git would look for that folder in the tree once more.
    const top = join(root, ...prefix.split("/").map((one) => (one ? ".." : "")));
    const files = lock.source.flatMap((folder) => {
      const at = folder.replace(/^\.(\/|$)|\/$/g, "");
      const all = unpack(git(top, "archive", "--format=tar.gz", `${commit}:${prefix}${at}`));
      return [...all].map(([path, data]) => ({ path: posix.join(at, path), data }));
    });
    // The style was there before the lock, from a time in which it was written down in another way.
    if (files.some((one) => one.path === `${lock.path}/style.json`)) return [];
    return files
      .filter(({ path }) => isSource(path) && !isTest.test(path))
      .map(({ path, data }) => ({ path, text: data.toString("utf8") }));
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------- style sheets

/** The classes that a style sheet has rules for, and the values that it declares. */
function namesIn(one: Source): string[] {
  const rules = withoutComments(one.text).replace(/"[^"\n]*"|'[^'\n]*'|url\([^)]*\)/g, "");
  const classes = [...rules.matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)].map((match) => match[1] ?? "");
  return [...new Set([...classes, ...declared([one])])];
}

/** The style sheets that the application loads, from its source and through one another. */
export function sheetsIn(files: Source[]): Source[] {
  const found = new Set<Source>();
  const follow = (from: Source[]) => {
    const names = from.flatMap(({ text }) =>
      [...withoutComments(text).matchAll(/["'(]([^"'()\s]+\.(?:css|scss|less))\b/g)].map((match) =>
        (match[1] ?? "").replace(/^(\.{1,2}\/|[@~]\/|\/)+/, ""),
      ),
    );
    const more = files.filter(
      (one) =>
        isSheet(one) &&
        !found.has(one) &&
        names.some((name) => one.path === name || one.path.endsWith(`/${name}`)),
    );
    for (const one of more) found.add(one);
    if (more.length > 0) follow(more);
  };
  follow(files.filter((one) => !isSheet(one)));
  return [...found].sort((one, other) => (one.path < other.path ? -1 : 1));
}

/** Style sheets that still have rules of the interface before, whatever values they were given since. */
function oldSheets(now: Source[], before: Source[]): FileFinding[] {
  const known = new Set(before.filter(isSheet).flatMap(namesIn));
  const texts = new Map(before.map((one) => [one.path, one.text]));
  return sheetsIn(now).flatMap((one): FileFinding[] => {
    const names = namesIn(one);
    const left = names.filter((name) => known.has(name)).length;
    // A new sheet can have a word in common with an old one. One that was there has nothing left when it is new.
    const isOld = texts.has(one.path) ? left > 0 : left * 2 > names.length;
    if (texts.get(one.path) !== one.text && !isOld) return [];
    const words =
      left > 0
        ? `${left} of the ${names.length} classes and values in it are from the interface before`
        : "it is as it was";
    return [{ rule: "old-sheet", path: one.path, line: 1, words }];
  });
}

// ---------------------------------------------------------------- components

/**
 * What projects call a component of their own, by the part of a style that does the same. Only names that never are
 * a thing of somebody's trade stand here: an `Alert` can be one of a monitor, and `People` can be a page.
 */
const called: Record<string, string> = {
  button: "Button",
  "icon-button": "IconButton",
  menu: "Menu DropdownMenu ContextMenu",
  popover: "Popover",
  tooltip: "Tooltip",
  dialog: "Dialog Modal Drawer",
  confirm: "ConfirmDialog AlertDialog",
  toast: "Toast Toasts Toaster Snackbar",
  "command-palette": "CommandPalette CommandMenu",
  kbd: "Kbd",
  field: "Field FormField",
  "text-field": "TextField TextInput Input",
  "text-area": "TextArea Textarea",
  "number-field": "NumberField NumberInput",
  "password-field": "PasswordField PasswordInput",
  "date-field": "DateField DatePicker",
  "file-field": "FileField FileInput FileUpload",
  search: "SearchField SearchInput SearchBox",
  select: "Select Dropdown",
  combobox: "Combobox Autocomplete",
  checkbox: "Checkbox",
  "radio-group": "RadioGroup",
  switch: "Switch Toggle",
  slider: "Slider",
  "segmented-control": "SegmentedControl ToggleGroup ButtonGroup",
  tabs: "Tabs TabBar",
  table: "Table DataTable DataGrid",
  "bulk-bar": "BulkBar BulkActions",
  pagination: "Pagination Pager",
  person: "Avatar",
  people: "AvatarGroup",
  state: "Badge Pill StatusBadge StatusPill StatusDot",
  tag: "Tag Chip",
  figures: "StatCard",
  meter: "Meter Gauge",
  progress: "ProgressBar",
  "line-chart": "LineChart",
  "bar-chart": "BarChart",
  panel: "Card Panel",
  facts: "DescriptionList",
  steps: "Stepper",
  disclosure: "Disclosure Accordion Collapsible",
  callout: "Callout Banner",
  "empty-state": "EmptyState",
  skeleton: "Skeleton",
  "back-link": "BackLink Breadcrumb Breadcrumbs",
  copy: "CopyButton",
};
const partCalled = new Map(
  Object.entries(called).flatMap(([part, names]) => names.split(" ").map((one) => [one, part])),
);

interface Component {
  name: string;
  path: string;
  line: number;
  body: string;
}

/** The components of a file, each from its name to the next declaration that stands at the beginning of a line. */
function componentsIn({ path, text }: Source): Component[] {
  if (!/\.(tsx|jsx)$/.test(path)) return [];
  const clean = withoutComments(text);
  const all = [
    ...clean.matchAll(
      /^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function|const|let|var|class|type|interface|enum)\s+(\w+)/gm,
    ),
  ];
  return all
    .map((match, at) => ({
      name: match[1] ?? "",
      path,
      line: clean.slice(0, match.index).split("\n").length,
      body: clean.slice(match.index, all[at + 1]?.index),
    }))
    .filter((one) => /^[A-Z]/.test(one.name) && /<\w[^<]*>/.test(one.body));
}
const tagsIn = (text: string) =>
  new Set([...text.matchAll(/<([A-Z]\w*)(?=[\s/><])/g)].map((match) => match[1] ?? ""));

export interface OwnPart {
  name: string;
  path: string;
  line: number;
  /** The part of the style that does the same. */
  part: string;
}

/**
 * Components of the project that draw themselves and are used, although the style has a part that does the same. One
 * that draws with a part of the style is none of them, whatever it is called.
 */
export function ownParts(
  root: string,
  files: Source[],
  { manifest, folders }: { manifest: Manifest; folders: string[] },
): OwnPart[] {
  const all = files.flatMap(componentsIn);
  const ofStyle = new Map(
    files.map((one) => [
      one.path,
      new Set(folders.flatMap((folder) => [...namesFrom(one.text, basename(folder)).keys()])),
    ]),
  );
  // What a component draws with can draw with the style in its turn.
  const styled = new Set<string>();
  for (let size = -1; size < styled.size; ) {
    size = styled.size;
    for (const one of all)
      if ([...tagsIn(one.body)].some((tag) => ofStyle.get(one.path)?.has(tag) || styled.has(tag)))
        styled.add(one.name);
  }
  const { dependencies, devDependencies } = packageOf(root) ?? {};
  const packages = Object.keys({ ...dependencies, ...devDependencies });
  const isOwn = (from: string) =>
    !folders.some((one) => from.split("/").includes(basename(one))) &&
    !packages.some((one) => from === one || from.startsWith(`${one}/`));
  const isUsed = ({ name, path, body }: Component) =>
    files.some((one) =>
      one.path === path
        ? tagsIn(withoutComments(one.text).replace(body, "")).has(name)
        : importsIn(one.text).some(
            ({ own, given, from }) =>
              (given === name || (given === "default" && own === name)) &&
              isOwn(from) &&
              tagsIn(one.text).has(own),
          ),
    );
  return all.flatMap((one): OwnPart[] => {
    const part = partCalled.get(one.name);
    const draws = /<[a-z][\w-]*\s[^>]*\b(className|class|style)=/.test(one.body);
    if (!part || !(part in manifest.components) || !draws) return [];
    return styled.has(one.name) || !isUsed(one)
      ? []
      : [{ name: one.name, path: one.path, line: one.line, part }];
  });
}

// ---------------------------------------------------------------- what is left

export interface Left {
  found: FileFinding[];
  /** Git does not have the interface before, so nobody could look for what is left of it. */
  isUnknown: boolean;
}

/** What a change of style has not reached yet. In a project that had no interface there is nothing of the kind. */
export function leftBefore(root: string, lock: Lock): Left {
  if (lock.new) return { found: [], isUnknown: false };
  const folders = [lock.path, ...(lock.old ? [lock.old] : [])];
  const { manifest } = styleAt(join(root, lock.path));
  const now = sources(root, lock.source, folders).filter((one) => !isTest.test(one.path));
  const before = sourceBefore(root, lock)?.filter(
    ({ path }) => !folders.some((one) => path.startsWith(`${one}/`)),
  );
  const known = new Set(before?.flatMap(componentsIn).map((one) => one.name));
  // Without a hash of any file nobody has written down how the style was copied.
  const changed = Object.keys(lock.files).length > 0 ? changedIn(root, lock) : [];
  return {
    found: [
      ...oldSheets(now, before ?? []),
      ...ownParts(root, now, { manifest, folders })
        .filter((one) => known.has(one.name))
        .map(({ name, path, line, part }) => ({
          rule: "old-component" as const,
          path,
          line,
          words: `${name} in ${path}:${line} (${part})`,
        })),
      // A part that nothing needs can be removed. What is another one than before can be there for an old page.
      ...changed
        .filter((one) => one.how !== "removed")
        .map(({ path, how }) => ({
          rule: "changed-style" as const,
          path: `${lock.path}/${path}`,
          line: 1,
          words: how,
        })),
    ],
    isUnknown: before === undefined,
  };
}
