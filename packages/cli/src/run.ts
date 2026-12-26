import { type ParseArgsOptionsConfig, parseArgs } from "node:util";
import { commands, everywhere, type Given } from "./commands.ts";
import { columns, exitCode, type Result, Stop } from "./result.ts";

type Said = Omit<Result, "data">;

/** What `livery` writes and how it ends, for the words after it. */
export async function run(
  args: readonly string[],
  given: Pick<Given, "folder" | "version" | "tell">,
): Promise<Said> {
  const [name, ...rest] = args;
  if (name === "--help" || name === "-h") return { code: exitCode.ok, output: help() };
  if (name === "--version" || name === "-v")
    return { code: exitCode.ok, output: `${given.version}\n` };
  if (name === undefined) return { code: exitCode.usage, output: help() };
  const command = Object.hasOwn(commands, name) ? commands[name] : undefined;
  if (!command) {
    return { code: exitCode.usage, output: `livery: unknown command "${name}"\n\n${help()}` };
  }
  const known = { ...command.options, ...everywhere };
  const asJson = rest.includes("--json");
  try {
    const { values, positionals } = readArguments(rest, known);
    if (values.help) return { code: exitCode.ok, output: helpOf(name) };
    const { run: start } = await command.load();
    const tell = asJson ? () => {} : given.tell;
    const { code, output, data } = await start({
      ...given,
      tell,
      words: positionals,
      options: values,
    });
    return { code, output: asJson ? `${JSON.stringify(data ?? {}, null, 1)}\n` : output };
  } catch (error) {
    if (!(error instanceof Stop)) throw error;
    const { message: why, code } = error;
    if (asJson) return { code, output: `${JSON.stringify({ error: why })}\n` };
    return { code, output: `livery ${name}: ${why}\n` };
  }
}

function readArguments(args: string[], known: typeof everywhere) {
  const options: ParseArgsOptionsConfig = Object.fromEntries(
    Object.entries(known).map(([name, { takes }]) => [
      name,
      { type: takes ? "string" : "boolean" },
    ]),
  );
  options.help = { type: "boolean", short: "h" };
  // A custom property looks like an option, and somebody who found one in a sheet asks what it is.
  const isProperty = (arg: string) => arg.startsWith("--lv-");
  const others = args.filter((arg) => !isProperty(arg));
  try {
    const { values, positionals } = parseArgs({ args: others, options, allowPositionals: true });
    const words = [...args.filter(isProperty), ...positionals];
    return { values: values as Given["options"], positionals: words };
  } catch (error) {
    // The first sentence. The others are about words that begin with a dash.
    const why = (error as Error).message.split(". ")[0] ?? "";
    const what = why.replace(/^./, (letter) => letter.toLowerCase());
    throw new Stop(`${what}. --help lists the options`, exitCode.usage);
  }
}

function help(): string {
  const list = Object.entries(commands).map(([name, { takes = "", summary }]) => [
    `${name} ${takes}`.trim(),
    summary,
  ]);
  return `Usage: livery <command>

${columns(list)}
livery <command> --help says more. Every command takes --json.
`;
}

function helpOf(name: string): string {
  const { takes = "[options]", about, options = {} } = commands[name] ?? { about: "" };
  const list = Object.entries({ ...options, ...everywhere }).map(([option, { takes, text }]) => [
    `--${option} ${takes ?? ""}`.trim(),
    text,
  ]);
  return `Usage: livery ${name} ${takes}\n\n${about}\n\n${columns(list)}`;
}
