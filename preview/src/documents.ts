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
