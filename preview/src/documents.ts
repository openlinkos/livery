/** What the pages without a style and `pnpm progress` read from the documents of this repository. */

/** The text under a heading, up to the next heading of the same depth or above it. */
export function under(markdown: string, heading: string): string {
  const [, depth = "", rest = ""] =
    new RegExp(`^(#+) (?:\\d+\\. )?${heading}$([\\s\\S]*)`, "m").exec(markdown) ?? [];
  if (!depth) return "";
  return rest.split(new RegExp(`^#{1,${depth.length}} `, "m"))[0]?.trim() ?? "";
}

/** The cells of the tables in a text, without the heads. */
export const rowsIn = (markdown: string): string[][] =>
  markdown
    .split("\n")
    .filter((line, at, all) => {
      const next = all[at + 1] ?? "";
      return line.startsWith("|") && !/^\|\s*-{3}/.test(line) && !/^\|\s*-{3}/.test(next);
    })
    .map((line) =>
      line
        .slice(1, line.trimEnd().lastIndexOf("|"))
        .split("|")
        .map((cell) => cell.trim()),
    );

/** A heading in a file of changes, such as `1.0.0, 29 December 2026`. Nothing when it has another form. */
export function releaseIn(title: string): { version: string; date: string } | undefined {
  const [, version = "", day = ""] =
    /^(?:Version )?(\S+), (\d{1,2} [A-Z][a-z]+ \d{4})$/.exec(title.trim()) ?? [];
  const at = new Date(`${day} UTC`);
  return version && !Number.isNaN(at.valueOf())
    ? { version, date: at.toISOString().slice(0, 10) }
    : undefined;
}

/** What is wrong with a heading that `releaseIn` cannot read, and how it is written. */
export const wrongRelease = (path: string, title: string) =>
  `${path}: the heading "## ${title}" needs the version and the day, as in "## 1.0.0, 29 December 2026"`;

/** The headings in a file of changes from which nobody can tell the version and the day. */
export const wrongReleases = (path: string, markdown: string): string[] =>
  [...markdown.replace(/^```[\s\S]*?^```/gm, "").matchAll(/^## (.+)$/gm)]
    .map((match) => match[1] ?? "")
    .filter((title) => !releaseIn(title))
    .map((title) => wrongRelease(path, title));

/** The words between backticks. */
export const codesIn = (markdown: string): string[] =>
  [...markdown.matchAll(/`([^`]+)`/g)].map((match) => match[1] ?? "");

/** The lines of a list. */
export const pointsIn = (markdown: string): string[] =>
  markdown.split("\n").flatMap((line) => /^- (.+)$/.exec(line)?.[1] ?? []);

/** The questions of spec/recipes.md for one recipe. */
export const questionsOf = (recipes: string, recipe: string): string[] =>
  /^(empty|no-match|loading|error)$/.test(recipe)
    ? pointsIn(under(recipes, "empty, no-match, loading, error")).filter((one) =>
        one.startsWith(`\`${recipe}\``),
      )
    : pointsIn(under(recipes, recipe));

/** Whether an address such as `/flights/FS-214` is meant by one such as `/flights/<id>`. */
export const isAt = (address: string, path: string): boolean =>
  new RegExp(`^${address.replace(/<\w+>/g, "(?!new$)[^/]+")}$`).test(path);
