import type { Gathered, Place } from "./gather.ts";
import type { ProjectFile } from "./project.ts";
import { count, short } from "./say.ts";
import { desktop } from "./visit.ts";

/** A page of the project, the recipe that it becomes, and what is on it now and needs a place there. */
export interface PagePlan {
  /** Its address, or the file in which it is written when nobody has opened it. */
  page: string;
  recipe?: string;
  holds: string[];
}

const pathOf = (address: string) => address.split("?")[0] || "/";
const parentOf = (path: string) => path.replace(/\/[^/]*$/, "") || "/";
/** "Members 3" is the same as "Members 0" on the page of another group. */
const withoutNumber = (name: string) => name.replace(/\s+[\d.,]+$/, "");
const labels = (all: { label: string }[]) => [...new Set(all.map((one) => one.label))];
/** What a table can be sorted by, or what more than one record has a value for. */
const columnsOf = ({ census: { sorts, values } }: Place) =>
  labels(sorts.length > 1 ? sorts : values.filter((one) => one.values.length > 1));
/** The forms that are sent, with the name of their button. What narrows a list is sent by none. */
const sentOf = ({ census: { forms, fields } }: Place) =>
  forms
    .map(({ submit }, at) => ({
      name: submit?.name ?? "",
      of: fields.filter((one) => one.form === at).length,
    }))
    .filter((one) => one.name && one.of > 0);
const filtersOf = ({ census: { forms, fields, search } }: Place) =>
  fields.filter((one) => !forms[one.form]?.submit && one.path !== search).map((one) => one.label);

/** Which recipe a page is that no style has drawn, from what stands on it. Nothing when it does not show. */
function guess(
  path: string,
  one: Place,
  below?: { page: Place; recipe?: string },
): string | undefined {
  const columns = columnsOf(one);
  const sent = sentOf(one).find((form) => form.of > 2);
  const isNew = /\/(new|add|create|edit)$/.test(path);
  const isBelow = (recipe: string) => below?.recipe === recipe;
  if (path === "/") return "overview";
  if (/\/(settings|preferences|account|profile)(\/|$)/.test(path)) return "settings";
  if (sent && !isNew && !below && !path.includes(":one") && /^(save|\u4fdd\u5b58)/i.test(sent.name))
    return "settings";
  if (sent || isNew) return "form";
  if (path.includes(":one") || isBelow("object")) return "object";
  // An object can open beside the list that it came from.
  if (below && isBelow("list") && columns.join("\n") === columnsOf(below.page).join("\n"))
    return "object";
  if (columns.length > 1 || one.census.rows.length > 3 || one.census.search) return "list";
  if (isBelow("list")) return "object";
  if (filtersOf(one).length > 1) return "list";
  return one.names.buttons.length + one.names.fields.length > 0 ? "single" : undefined;
}

const some = (names: string[], most: number) =>
  `${names
    .slice(0, most)
    .map((one) => short(one, 32))
    .join(", ")}${names.length > most ? ` and ${names.length - most} more` : ""}`;

/** What a page has that the new one needs a place for: how something is found, what is read and what can be done. */
function holdsOf(one: Place, isOwn: (name: string) => boolean, below?: Place): string[] {
  const own = (all: string[]) =>
    [...new Set(all.map(withoutNumber))].filter(
      // The day or the hour of a record is no part of the page.
      (name) => isOwn(name) && !/\d:\d\d|\b\d{4}\b/.test(name),
    );
  const columns = columnsOf(one);
  const facts = columns.length > 0 ? [] : labels(one.census.values);
  const isNewTable = columns.join("\n") !== (below ? columnsOf(below).join("\n") : "");
  const [, ...parts] = own(one.names.headings);
  const sent = sentOf(one);
  const filters = filtersOf(one);
  const done = new Set([...columns, ...facts, ...parts, ...sent.map((form) => form.name)]);
  const buttons = own(one.names.buttons).filter((name) => !done.has(name));
  return [
    ...(one.census.search && !below?.census.search ? ["a search"] : []),
    ...(filters.length > 0 && filters.length < 9 ? [`filters: ${some(filters, 4)}`] : []),
    ...(columns.length > 0 && isNewTable ? [`columns: ${some(columns, 9)}`] : []),
    ...(facts.length > 0 ? [`facts: ${some(facts, 9)}`] : []),
    ...sent.map((form) => `a form with ${count(form.of, "field")} and "${short(form.name, 32)}"`),
    ...(parts.length > 0 ? [`parts: ${some(parts, 6)}`] : []),
    ...(buttons.length > 0 ? [`buttons: ${some(buttons, 8)}`] : []),
  ];
}

/** Every page once, with the recipe that it becomes and what stands on it. */
export function pagesOf(
  places: Gathered["places"],
  /** The recipes of the new style. */
  recipes: string[],
  project: ProjectFile,
  /** The pages are drawn with a style, so their components say which recipe each of them is. */
  isDrawn: boolean,
): PagePlan[] {
  const wide = places.filter((one) => one.kind === "page" && one.width === desktop.width);
  // The address without a query shows everything, so it stands for the page.
  const pages = new Map<string, Place>();
  for (const one of wide.toSorted((a, b) => a.shape.length - b.shape.length))
    if (!pages.has(pathOf(one.shape))) pages.set(pathOf(one.shape), one);
  // What stands on many pages belongs to the frame.
  const namesOf = ({ names }: Place) =>
    new Set([...names.buttons, ...names.headings].map(withoutNumber));
  const times = new Map<string, number>();
  for (const one of pages.values())
    for (const name of namesOf(one)) times.set(name, (times.get(name) ?? 0) + 1);
  const isOwn = (name: string) => {
    const on = times.get(name) ?? 0;
    return name !== "" && (on < 4 || on * 4 < pages.size);
  };
  const known = new Map<string, string | undefined>();
  const signIn = project.signIn && pathOf(project.signIn.at);
  return [...pages]
    .sort(([one], [other]) => (one < other ? -1 : 1))
    .flatMap(([path, one]): PagePlan[] => {
      const above = path === "/" ? undefined : pages.get(parentOf(path));
      const recipe = known.get(parentOf(path));
      const below =
        above && parentOf(path) !== "/" ? { page: above, ...(recipe && { recipe }) } : undefined;
      // Somebody who is signed in sees another page at this address.
      const isSignIn = path !== "/" && signIn?.endsWith(path);
      const own =
        project.kinds?.[one.address] ??
        (isSignIn ? "sign-in" : isDrawn ? one.recipe : guess(path, one, below));
      known.set(path, own);
      const behind =
        own === "object" || own === "form"
          ? new Set(above && below ? namesOf(above) : [])
          : new Set();
      const plan = (page: string, name: string | undefined, holds: string[]) => ({
        page,
        ...(name && recipes.includes(name) && { recipe: name }),
        holds,
      });
      return [
        plan(
          path,
          own,
          isSignIn
            ? []
            : holdsOf(
                one,
                (name) => isOwn(name) && !behind.has(name),
                behind.size > 0 ? above : undefined,
              ),
        ),
        // The same address can show another page, such as a form, when the query asks for it.
        ...(isDrawn
          ? wide
              .filter(
                (it, at) =>
                  pathOf(it.shape) === path &&
                  it.recipe &&
                  it.recipe !== own &&
                  wide.findIndex((other) => other.shape === it.shape) === at,
              )
              .map((it) => plan(it.shape, it.recipe, []))
          : []),
      ];
    });
}

/** The pages as lines, below the recipe that they become. Pages of one kind with the same on them share a line. */
export function composeText(all: PagePlan[]): string[] {
  const recipes = [...new Set(all.map((one) => one.recipe))].sort(
    (one, other) => Number(!one) - Number(!other),
  );
  return recipes.flatMap((recipe) => {
    const of = all.filter((one) => one.recipe === recipe);
    const rows = new Map<string, string[]>();
    for (const { page, holds } of of) {
      const said = holds.join("; ");
      const key = said ? `${parentOf(page)}\n${said}` : "";
      rows.set(key, [...(rows.get(key) ?? []), page]);
    }
    return [
      recipe
        ? `  ${recipe} (${count(of.length, "page")})${recipe === "empty" ? ", and the recipe of the page as it is once something stands there" : ""}`
        : `  no proposal (${count(of.length, "page")}): open each, and choose its recipe`,
      ...[...rows].map(
        ([key, pages]) => `    ${pages.join(", ")}${key ? `  ${key.split("\n")[1]}` : ""}`,
      ),
    ];
  });
}
