// Starts the product, so that a browser can open its pages.
import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { join } from "node:path";
import { installed, type Project, settingsFile } from "./project.ts";
import { Stop } from "./result.ts";

export interface Served {
  /** Without a path. */
  readonly address: string;
  close(): void;
}

const plain = (text: string) =>
  // biome-ignore lint/suspicious/noControlCharactersInRegex: a terminal is told its colours so.
  text.replace(/\u001b\[[\d;]*m/g, "");
const lastOf = (said: string) =>
  plain(said)
    .trimEnd()
    .split("\n")
    .slice(-15)
    .map((line) => `  ${line}`)
    .join("\n");

/** Ends a command with everything that it has started. */
function end(child: ChildProcess): void {
  if (child.pid === undefined || child.exitCode !== null) return;
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", `${child.pid}`, "/T", "/F"]);
  else {
    try {
      process.kill(-child.pid);
    } catch {
      child.kill();
    }
  }
}

function start(command: string, args: readonly string[], cwd: string, shell: boolean) {
  const child = spawn(command, args, {
    cwd,
    shell,
    // A group of its own, so that all of it can be ended.
    detached: process.platform !== "win32",
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NO_COLOR: "1", BROWSER: "none" },
  });
  let said = "";
  for (const stream of [child.stdout, child.stderr]) {
    stream.setEncoding("utf8").on("data", (text) => {
      said += text;
    });
  }
  const stop = () => end(child);
  process.once("exit", stop);
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.once(signal, () => process.exit(130));
  }
  return { child, said: () => said, stop };
}

/** Asks again and again until there is an answer, whatever it is. */
async function answers(url: string, isOver: () => boolean, seconds = 90): Promise<boolean> {
  const until = Date.now() + seconds * 1000;
  while (Date.now() < until && !isOver()) {
    const there = await fetch(url, { signal: AbortSignal.timeout(5000), redirect: "manual" }).then(
      () => true,
      () => false,
    );
    if (there) return true;
    await new Promise((done) => setTimeout(done, 200));
  }
  return false;
}

/** With the command of the project, or, for one that is made of files alone, with its own Vite. */
export async function serve(
  { root, settings }: Project,
  { url, tell }: { readonly url?: string | undefined; readonly tell: (what: string) => void },
): Promise<Served> {
  const at = url ?? (settings.serve?.command ? undefined : settings.serve?.url);
  if (at) {
    if (!URL.canParse(at)) throw new Stop(`"${at}" is no address`);
    if (!(await answers(at, () => false, 10))) throw new Stop(`nothing answers at ${at}`);
    return { address: new URL(at).origin, close: () => {} };
  }
  if (settings.serve?.command) {
    const { command, url } = settings.serve;
    // Pictures of another version of the product would look right and be wrong.
    if (await answers(url, () => false, 0.5))
      throw new Stop(`something answers at ${url} already. End it, or give it with --url`);
    tell(`Starting ${command}`);
    const { child, said, stop } = start(command, [], root, true);
    if (await answers(url, () => child.exitCode !== null)) {
      return { address: new URL(url).origin, close: stop };
    }
    stop();
    throw new Stop(`"${command}" does not answer at ${url}\n${lastOf(said())}`);
  }
  const vite = installed(root, "vite");
  if (!vite) {
    throw new Stop(`this project has no Vite, so say in ${settingsFile} how the product is started:
"serve": { "command": "npm start", "url": "http://localhost:3000" }, or give --url`);
  }
  const bin = join(vite, "bin/vite.js");
  const folder = join(root, ".livery/build");
  tell("Building the product");
  const built = start(
    process.execPath,
    [bin, "build", "--outDir", folder, "--emptyOutDir"],
    root,
    false,
  );
  await new Promise((done) => built.child.once("close", done));
  if (built.child.exitCode !== 0)
    throw new Stop(`the product does not build\n${lastOf(built.said())}`);
  const { child, said, stop } = start(
    process.execPath,
    [bin, "preview", "--outDir", folder, "--host", "127.0.0.1", "--port", "4960"],
    root,
    false,
  );
  for (const until = Date.now() + 30_000; Date.now() < until && child.exitCode === null; ) {
    const address = /https?:\/\/127\.0\.0\.1:\d+/.exec(plain(said()))?.[0];
    if (address && (await answers(address, () => child.exitCode !== null)))
      return { address, close: stop };
    await new Promise((done) => setTimeout(done, 50));
  }
  stop();
  throw new Stop(`vite preview does not start\n${lastOf(said())}`);
}
