import { execFile, execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { published } from "../cli/scripts/releases.ts";
import { pack, sha256, unpack } from "../cli/src/archive.ts";
import type { Lock } from "../cli/src/project.ts";
import type { Index } from "../cli/src/store.ts";
import { lendPlaywright } from "./record/app.ts";

const minutes = 60_000;
const tool = ".livery/livery.mjs";
const now = published();
const index = (files: typeof now) =>
  JSON.parse(files.get("v/index.json")?.toString("utf8") ?? "") as Index;
const newestTool = index(now).livery[0];
const { version } = index(now).styles.ledger?.[0] ?? { version: "" };
const said = version.replace("-dev", "");
const later = "2099-03-02T10:00:00.000Z";

/** The site after a change: a later command, or Ledger 9.0.0, or the same Ledger with another content. */
function after(...what: ("tool" | "style" | "same version")[]): typeof now {
  const files = new Map(now);
  const all = index(now);
  if (what.includes("tool") && newestTool) {
    const data = Buffer.from(
      `${now.get(newestTool.address.slice(1))}`.replaceAll(String(newestTool.changed), later),
    );
    files.set(newestTool.address.slice(1), data);
    all.livery = [
      { ...newestTool, changed: later, sha256: sha256(data), bytes: data.length },
      ...all.livery.slice(1),
    ];
  }
  const ledger = all.styles.ledger?.[0];
  if (ledger && (what.includes("style") || what.includes("same version"))) {
    const style = unpack(now.get(ledger.address.slice(1)) ?? Buffer.of());
    const next = what.includes("style") ? "9.0.0-dev" : ledger.version;
    const kbd = `${style.get("components/kbd.tsx")}\nexport const later = 1;\n`;
    const manifest = `${style.get("style.json")}`.replace(`"${said}"`, `"${next.slice(0, -4)}"`);
    style.set("components/kbd.tsx", Buffer.from(kbd)).set("style.json", Buffer.from(manifest));
    const data = pack(style);
    const address = `/v/styles/ledger-${next}.tgz`;
    files.delete(ledger.address.slice(1));
    files.set(address.slice(1), data);
    all.styles.ledger = [{ ...ledger, version: next, address, sha256: sha256(data) }];
  }
  return files.set("v/index.json", Buffer.from(JSON.stringify(all)));
}

let work: string;
let first: string;
let project: string;
let server: Server;
let origin: string;
let site: typeof now;
/** Answers in the place of the site. */
let instead: ((request: IncomingMessage) => string | undefined) | undefined;
const came: IncomingMessage[] = [];

interface Said {
  code: number;
  out: string;
  /** What stands beside the report. */
  beside: string;
  ms: number;
}
const run = (words: string[], env: Record<string, string> = {}, command = tool) =>
  new Promise<Said>((done) => {
    const from = Date.now();
    execFile(
      "node",
      [command, ...words],
      { cwd: project, encoding: "utf8", env: { ...process.env, ...env }, maxBuffer: 2 ** 26 },
      (error, out, beside) =>
        done({ code: error ? Number(error.code) : 0, out, beside, ms: Date.now() - from }),
    );
  });
const read = (path: string) => readFileSync(join(project, path), "utf8");
const lock = () => JSON.parse(read(".livery/lock.json")) as Lock;
const git = (...words: string[]) =>
  execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.org", ...words], {
    cwd: project,
    encoding: "utf8",
  });
const off = { LIVERY_NO_UPDATE_CHECK: "1" };

beforeAll(async () => {
  work = mkdtempSync(join(tmpdir(), "livery-newer-"));
  server = createServer((request, response) => {
    came.push(request);
    const words = instead?.(request);
    if (instead && words === undefined) return;
    const data = words ?? site.get((request.url ?? "").slice(1));
    response.writeHead(data ? 200 : 404).end(data);
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  site = now;
  first = join(work, "first");
  project = first;
  mkdirSync(join(first, "src"), { recursive: true });
  writeFileSync(
    join(first, "package.json"),
    JSON.stringify({ dependencies: { react: "19.2.0", "react-dom": "19.2.0" } }),
  );
  const page = `import { ListPage } from "./ledger/recipes/list-page";
export const Orders = () => <ListPage title="Orders"><p>A</p><p>B</p><p>C</p></ListPage>;\n`;
  writeFileSync(join(first, "src/orders.tsx"), page);
  mkdirSync(join(first, ".livery"));
  cpSync("cli/dist/livery.mjs", join(first, tool));
  expect((await run(["use", "ledger", "--new", "--from", origin])).out).toContain("src/ledger");
  writeFileSync(join(first, ".gitignore"), "node_modules\n");
  git("init", "-q");
  git("add", "-A");
  git("commit", "-qm", "Bring in Ledger");
  lendPlaywright(first);
}, minutes);
afterAll(() => {
  server.closeAllConnections();
  server.close();
  rmSync(work, { recursive: true, force: true });
});
beforeEach(() => {
  project = first;
  instead = undefined;
  site = now;
  came.length = 0;
});

const both =
  () => `There is Ledger 9.0.0, and this project has ${said}. There is also a livery command of 2 March 2099, which is newer than this one.
To take both over, commit and run: node .livery/livery.mjs update. It brings what was added and corrected since, and keeps what this project has changed in src/ledger. What is new in Ledger: ${origin}/styles/ledger/changes.md

`;

describe("a project with an older command and an older style", () => {
  it.each([
    [["changes"]],
    [["check", "--files"]],
    [["check"]],
    [["look"]],
    [["record"]],
    [["compare"]],
    [["switch", "docket", "--plan"]],
  ])(
    "is told so at the beginning of livery %s, and nothing else is different",
    async (words) => {
      site = after("tool", "style");
      const told = await run(words);
      const [asked] = came.splice(0);
      const quiet = await run(words, off);
      expect(told.beside).toBe(both() + quiet.beside);
      expect(told.out).toBe(quiet.out);
      expect(told.code).toBe(quiet.code);
      // One small file is fetched, and nothing about the project goes out with the question.
      expect(asked).toMatchObject({ method: "GET", url: "/v/index.json" });
      expect(asked?.headers["user-agent"]).toMatch(/^livery\/\d+\.\d+\.\d+$/);
      expect(asked?.headers).not.toHaveProperty("content-length");
      expect(JSON.stringify(asked?.headers)).not.toMatch(/ledger|docket|src|livery-newer-|cookie/i);
    },
    minutes,
  );

  it("gets the same output with --json", async () => {
    site = after("tool", "style");
    const { out, beside } = await run(["changes", "--json"]);
    expect(JSON.parse(out)).toEqual([]);
    expect(beside).toBe(both());
    const check = await run(["check", "--files", "--json"]);
    expect(JSON.parse(check.out)).toHaveProperty("code");
  });

  it("is told about one of them when the other is the newest", async () => {
    site = after("style");
    expect((await run(["changes"])).beside).toMatch(
      `There is Ledger 9.0.0, and this project has ${said}.\nTo take it over, commit and run: node .livery/livery.mjs update. It brings`,
    );
    site = after("tool");
    expect((await run(["changes"])).beside).toBe(
      "There is a livery command of 2 March 2099, which is newer than this one.\nTo take it over, commit and run: node .livery/livery.mjs update. It replaces the command and its skills, and leaves src/ledger as it is.\n\n",
    );
    // A version in the making keeps its number.
    site = after("same version");
    expect((await run(["changes"])).beside).toContain(
      `Ledger ${said} was changed after it was copied into this project.\n`,
    );
  });

  it("hears that the record stays, when there is one", async () => {
    site = after("tool");
    mkdirSync(join(project, ".livery/record"));
    writeFileSync(join(project, ".livery/record/record.json"), "{}");
    const { beside } = await run(["changes"]);
    rmSync(join(project, ".livery/record"), { recursive: true });
    expect(beside).toContain("leaves src/ledger and the record as they are.");
  });
});

describe("a command that cannot ask, or need not", () => {
  const quietly = async (env: Record<string, string> = {}, ...words: string[]) => {
    const one = await run(["changes", ...words], env);
    expect(one).toMatchObject({
      code: 0,
      beside: "",
      out: `src/ledger is as ledger ${version} was copied.\n`,
    });
    return one;
  };

  it("says nothing when nothing is newer", async () => {
    await quietly();
    expect(came.map((one) => one.url)).toEqual(["/v/index.json"]);
    // A command that was changed in a clone after the one on the site is not older.
    site = new Map(now);
    const all = index(now);
    for (const one of all.livery) one.changed = "2001-01-01T00:00:00.000Z";
    site.set("v/index.json", Buffer.from(JSON.stringify(all)));
    await quietly();
  });

  it("asks nobody when it was told not to", async () => {
    site = after("tool", "style");
    await quietly(off);
    await quietly({}, "--no-update-check");
    expect(came).toEqual([]);
  });

  it("asks nobody for what is quick and comes often", async () => {
    site = after("tool", "style");
    for (const words of [
      ["guide", "list"],
      ["find", "toast"],
      ["compare", "--found", "a1", "--why", "b"],
    ])
      expect((await run(words)).beside).not.toContain("newer");
    expect(came).toEqual([]);
  });

  it("goes on without a word when the site does not answer, or with something else", async () => {
    site = after("tool", "style");
    for (const words of [
      "<!doctype html><p>Sign in to this network",
      "{}",
      "null",
      '{"livery":[],"styles":[]}',
    ]) {
      instead = () => words;
      await quietly();
    }
    // Nobody ever answers.
    instead = () => undefined;
    const { ms } = await quietly();
    expect(came.length).toBe(5);
    expect(ms).toBeLessThan(6000);
    // Nobody is there.
    came.length = 0;
    await quietly({}, "--from", "http://127.0.0.1:9");
    expect(came).toEqual([]);
  });

  it("does not wait at its end for a name that nobody looks up", async () => {
    // The system goes on looking for a name after the command has given up, and that holds the process.
    const lookup =
      "import dns from 'node:dns'; dns.lookup = () => void setTimeout(() => {}, 20000);";
    const { ms } = await quietly(
      { NODE_OPTIONS: `--import=data:text/javascript,${encodeURIComponent(lookup)}` },
      "--from",
      "http://livery.example",
    );
    expect(ms).toBeLessThan(6000);
  });
});

describe("livery update with an older command", () => {
  beforeEach(() => {
    project = join(work, "copy");
    cpSync(first, project, { recursive: true });
  });
  afterEach(() => rmSync(project, { recursive: true, force: true }));
  const isNewest = () => {
    expect(read(tool)).toContain(later);
    expect(sha256(read(tool))).toBe(index(site).livery[0]?.sha256);
  };

  it("brings the newest command and the newest style, and then nothing is newer", async () => {
    site = after("tool", "style");
    const { code, out } = await run(["update"]);
    expect(out).toContain(`Ledger 9.0.0-dev is in src/ledger, where ${version} was.`);
    expect(out).toContain("The livery command of this project and its three skills were replaced.");
    expect(code).toBe(0);
    isNewest();
    expect(lock()).toMatchObject({ version: "9.0.0-dev", origin });
    expect(read("src/ledger/components/kbd.tsx")).toContain("later = 1");
    expect((await run(["changes"])).beside).toBe("");
    git("add", "-A");
    git("commit", "-qm", "Update");
    const again = await run(["update"]);
    expect(again).toMatchObject({ code: 0, beside: "" });
    expect(again.out).toContain("Ledger 9.0.0-dev is the newest version there is");
    expect(again.out).toContain("Nothing was changed.");
    expect(git("status", "--porcelain")).toBe("");
  });

  it("brings the command alone when the style is the newest", async () => {
    site = after("tool");
    const { code, out } = await run(["update"]);
    expect(code).toBe(0);
    expect(out).toContain(
      `Ledger ${version} is the newest version there is, and src/ledger was not changed.`,
    );
    expect(out).toContain("The livery command of this project and its three skills were replaced.");
    isNewest();
    expect(git("status", "--porcelain").trim()).toBe(`M ${tool}`);
  });

  it("gives the words on, and leaves everything as it is when the style cannot be updated", async () => {
    site = after("tool", "style");
    const none = await run(["update", "7.0.0"]);
    expect(none.code).toBe(2);
    expect(none.beside).toContain("There is no ledger 7.0.0.");
    writeFileSync(join(project, "src/ledger/components/kbd.tsx"), "");
    expect((await run(["update"])).beside).toContain("Commit first");
    git("checkout", "-q", "src");
    // The command is not what the index says.
    const { address = "" } = index(site).livery[0] ?? {};
    site.set(address.slice(1), Buffer.from("process.exit(0)"));
    const other = await run(["update"]);
    expect(other.code).toBe(2);
    expect(other.beside).toContain("is not what the index says");
    expect(git("status", "--porcelain")).toBe("");
  });

  it("takes the command from nowhere when the new version comes from a folder", async () => {
    const files = after("style");
    const next = join(work, "next.tgz");
    writeFileSync(next, files.get("v/styles/ledger-9.0.0-dev.tgz") ?? "");
    site = after("tool");
    const { out } = await run(["update", "--with", next, "--json"]);
    expect(JSON.parse(out)).toMatchObject({ to: "9.0.0", command: false });
    expect(read(tool)).not.toContain(later);
    expect(existsSync(next)).toBe(true);
  });
});

describe("the two lines of the page of a style in a project that has the style", () => {
  const skill = (name: string) => `.claude/skills/livery-${name}/SKILL.md`;
  const changed = "src/ledger/components/kbd.tsx";
  const files = (without: RegExp) =>
    Object.fromEntries(
      readdirSync(project, { recursive: true, encoding: "utf8" })
        .filter((one) => !/^(node_modules|\.git)(\/|$)/.test(one) && !without.test(one))
        .filter((one) => statSync(join(project, one)).isFile())
        .map((one) => [one, read(one)]),
    );
  /** What `livery use` writes in such a project. Everything else is of the project. */
  const own =
    /^(\.livery\/(livery\.mjs|lock\.json|\.gitignore)|\.(claude|agents)\/skills\/|AGENTS\.md)/;
  /** The first line downloads the newest command, and the second one runs it. */
  const twoLines = () => {
    const { address = "" } = index(site).livery[0] ?? {};
    writeFileSync(join(project, "livery.mjs"), site.get(address.slice(1)) ?? "");
    return run(["use", "ledger"], {}, "livery.mjs");
  };

  /** A change of style as somebody has left it: the record is made, one page and one file of the style are changed. */
  beforeEach(() => {
    project = join(work, "begun");
    cpSync(first, project, { recursive: true });
    const { new: _, ...rest } = lock();
    writeFileSync(join(project, ".livery/lock.json"), JSON.stringify(rest, null, 2));
    git("add", "-A");
    git("commit", "-qm", "Bring in Ledger beside the interface");
    // The command and its skills are old, and nothing was fetched on this machine.
    writeFileSync(join(project, tool), "throw new Error('old');\n");
    for (const name of ["build-ui", "switch-style", "review-ui"])
      writeFileSync(join(project, skill(name)), "old\n");
    rmSync(join(project, ".livery/cache"), { recursive: true });
    mkdirSync(join(project, ".livery/record"));
    for (const name of ["record", "flows", "answers"])
      writeFileSync(join(project, `.livery/record/${name}.json`), `{"${name}":1}`);
    writeFileSync(join(project, ".livery/project.json"), '{"url":"http://127.0.0.1:9"}');
    writeFileSync(join(project, "src/orders.tsx"), `${read("src/orders.tsx")}// Changed.\n`);
    writeFileSync(join(project, changed), `// Of the project.\n${read(changed)}`);
    site = after("tool", "style");
  });
  afterEach(() => rmSync(project, { recursive: true, force: true }));

  it("replace the command and its skills, and leave everything else as it is", async () => {
    const before = files(own);
    const { code, out } = await twoLines();
    expect(code).toBe(0);
    expect(out).toContain(`Ledger ${version} is in src/ledger already.`);
    expect(out).toContain("are now those of 2 March 2099.");
    expect(out).toContain("changed in src/ledger, the pages, the record or its answers.");
    expect(files(own)).toEqual(before);
    expect(sha256(read(tool))).toBe(index(site).livery[0]?.sha256);
    for (const name of ["build-ui", "switch-style", "review-ui"])
      expect(read(skill(name))).toMatch(new RegExp(`^---\nname: livery-${name}\n`));
    // The rules of the style are those of the copy in the project, also when the site has that version no more.
    expect(read(skill("build-ui"))).toContain(`Ledger ${version} is in \`src/ledger\`.`);
  });

  it("say how to go on, and not how to begin", async () => {
    const { out } = await twoLines();
    const order = [
      "node .livery/livery.mjs update",
      "node .livery/livery.mjs check",
      skill("switch-style"),
      "node .livery/livery.mjs compare --url <address>",
    ];
    const places = order.map((one) => out.indexOf(one));
    expect(Math.min(...places)).toBeGreaterThan(0);
    expect(places).toEqual([...places].sort((one, other) => one - other));
    expect(out).toContain(`There is Ledger 9.0.0, and this project has ${said}.`);
    for (const one of ["guide start", "livery.mjs record", "--plan", "npm install"])
      expect(out).not.toContain(one);
    expect(Buffer.byteLength(out)).toBeLessThan(2560);
    // The step that it names is the one in which the pages are changed.
    const step = /from step (\d+) of/.exec(out)?.[1];
    expect(read(skill("switch-style"))).toContain(`\n${step}. **Change the pages.**`);
  });

  it("lead to an update that keeps the pages, the record and what the project has changed", async () => {
    await twoLines();
    git("add", "-A");
    git("commit", "-qm", "Take the newest command");
    const style = /^src\/ledger\//;
    const before = files(new RegExp(`${own.source}|${style.source}|\\.livery/cache`));
    const { code, out } = await run(["update"]);
    expect(code, out).toBe(0);
    expect(out).toContain("1 brought together from both: components/kbd.tsx");
    expect(files(new RegExp(`${own.source}|${style.source}|\\.livery/cache`))).toEqual(before);
    expect(read(changed)).toMatch(/^\/\/ Of the project\.\n[\s\S]*later = 1/);
    const again = await twoLines();
    expect(again.out).not.toContain("livery.mjs update");
    expect(again.out).toContain("livery.mjs compare --url <address>");
  });

  it("ask for the record when no page has changed and there is none", async () => {
    rmSync(join(project, ".livery/record"), { recursive: true });
    git("checkout", "-q", "src");
    writeFileSync(join(project, "src/orders.tsx"), "export const Orders = () => <p>A</p>;\n");
    const { out } = await twoLines();
    expect(out).toContain("there is no record of what it does");
    expect(out).toContain("node .livery/livery.mjs record");
    expect(out).not.toContain("livery.mjs compare");
    // With a page that has changed, nobody can make it any more in this folder.
    git("checkout", "-q", "src");
    const begun = (await twoLines()).out;
    expect(begun).toContain("node .livery/livery.mjs check --files");
    expect(begun).toContain(skill("switch-style"));
    for (const one of ["livery.mjs record", "livery.mjs compare", "Keep the record"])
      expect(begun).not.toContain(one);
  });

  it("do not speak of a change of style in a project that was built in the style", async () => {
    writeFileSync(
      join(project, ".livery/lock.json"),
      JSON.stringify({ ...lock(), new: true }, null, 2),
    );
    rmSync(join(project, ".livery/record"), { recursive: true });
    const { out } = await twoLines();
    expect(out).toContain(skill("build-ui"));
    expect(out).toContain("node .livery/livery.mjs check");
    for (const one of ["record", "compare", "switch-style"]) expect(out).not.toContain(one);
  });

  it("change nothing when the folder of the style is gone", async () => {
    rmSync(join(project, "src/ledger"), { recursive: true });
    const before = files(/^livery\.mjs$/);
    const { code, beside } = await twoLines();
    expect(code).toBe(2);
    expect(beside).toContain("src/ledger has no style.json");
    expect(beside).toContain("Nothing was changed.");
    expect(files(/^livery\.mjs$/)).toEqual(before);
  });
});

describe("the index of the site", () => {
  it("says of each command when it was changed last, as the command itself does", () => {
    for (const { address, changed } of index(now).livery) {
      expect(changed).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.000Z$/);
      expect(`${now.get(address.slice(1))}`).toContain(`"changed": "${changed}"`);
    }
  });
});
