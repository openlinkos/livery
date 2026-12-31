import { execFile, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { promisify } from "node:util";
import { published } from "@openlinkos/livery-cli/releases";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pack, unpack } from "../cli/src/archive.ts";
import type { Lock } from "../cli/src/project.ts";
import type { Report } from "../cli/src/report.ts";

const command = resolve("cli/bin/livery.js");
let project: string;
const write = (path: string, text: string) => {
  mkdirSync(dirname(join(project, path)), { recursive: true });
  writeFileSync(join(project, path), text);
};
const livery = (...words: string[]) => {
  const { status, stdout, stderr } = spawnSync("node", [command, ...words], {
    cwd: project,
    encoding: "utf8",
  });
  return { status, said: stdout + stderr };
};
/** What the check of the source finds, by its rule. */
const check = () => {
  const { said } = livery("check", "--files", "--json");
  const found: Record<string, string[]> = {};
  for (const one of (JSON.parse(said) as Report).entries) {
    const lines = [`${one.line}`, ...one.also.map((also) => also.replace("line ", ""))];
    found[one.rule] = [
      ...(found[one.rule] ?? []),
      ...lines.map((line) => `${one.file}:${line} ${one.element}`),
    ];
  }
  return found;
};
const read = (path: string) => readFileSync(join(project, path), "utf8");
const lock = () => JSON.parse(read(".livery/lock.json")) as Lock;
const change = (more: Partial<Lock>) =>
  write(".livery/lock.json", JSON.stringify({ ...lock(), ...more }));

/** A project as a template leaves it: React, and nothing drawn that somebody would keep. */
const fresh = {
  name: "station",
  scripts: { dev: "vite" },
  dependencies: { react: "^19.2.0", "react-dom": "^19.2.0" },
};
/** A project with an interface that somebody has built, with Tailwind. */
function furnish() {
  write(
    "package.json",
    JSON.stringify({
      ...fresh,
      dependencies: {
        ...fresh.dependencies,
        tailwindcss: "4.1.0",
        "@radix-ui/react-tabs": "1.0.0",
      },
    }),
  );
  for (const page of ["orders", "order", "people", "settings", "sign-in"])
    write(
      `src/pages/${page}.tsx`,
      `export const Page = () => (\n  <main className="p-4">\n    <h1>${page}</h1>\n    <ul>\n      <li><a href="/">One</a></li>\n      <li><a href="/">Two</a></li>\n    </ul>\n  </main>\n);\n`,
    );
}

beforeEach(() => {
  project = mkdtempSync(join(tmpdir(), "livery-"));
  write("package.json", JSON.stringify(fresh));
  write("src/main.tsx", "export const App = () => null;\n");
});
afterEach(() => rmSync(project, { recursive: true }));

describe("livery use", () => {
  it("gives a project without an interface everything that it needs", () => {
    const { status, said } = livery("use", "ledger");
    expect(said).toContain("This project has no interface yet.");
    expect(status).toBe(0);
    expect(Buffer.byteLength(said)).toBeLessThan(2048);
    expect(said).toMatch(/npm install .*@base-ui\/react@\d+\.\d+\.\d+/);
    expect(readdirSync(join(project, "src/ledger"))).toEqual(
      expect.arrayContaining(["RULES.md", "RATIONALE.md", "components", "recipes", "values"]),
    );
    for (const left of ["example", "AUDIT.md", "package.json"])
      expect(readdirSync(join(project, "src/ledger"))).not.toContain(left);
    expect(lock()).toMatchObject({
      style: "ledger",
      path: "src/ledger",
      source: ["src"],
      replaces: [],
    });
    // Every file that was copied has its hash, and nothing else has one.
    const copied = readdirSync(join(project, "src/ledger"), { recursive: true, encoding: "utf8" })
      .filter((path) => statSync(join(project, "src/ledger", path)).isFile())
      .sort();
    expect(Object.keys(lock().files).sort()).toEqual(copied);
    expect(lock().files["RULES.md"]).toBe(
      createHash("sha256").update(read("src/ledger/RULES.md")).digest("hex"),
    );
    expect(read(".livery/livery.mjs")).toBe(readFileSync("cli/dist/livery.mjs", "utf8"));
    for (const name of ["livery-build-ui", "livery-switch-style", "livery-review-ui"])
      for (const folder of [".claude/skills", ".agents/skills"])
        expect(read(`${folder}/${name}/SKILL.md`)).toMatch(new RegExp(`^---\nname: ${name}\n`));
    expect(read(".claude/skills/livery-build-ui/SKILL.md")).toContain("| `list` |");
    // The commands that it names are there.
    for (const [, name = ""] of said.matchAll(/livery\.mjs ([a-z]+)/g))
      expect(livery("--help").said).toContain(`livery ${name}`);
  });

  it("leaves out a skill that is for work on this repository", () => {
    // A clone with one more folder in skills/. What the build does not write is only linked.
    const clone = join(project, "clone");
    mkdirSync(clone);
    for (const name of ["node_modules", "styles", "spec", "example", "site", "tsconfig.base.json"])
      symlinkSync(resolve(name), join(clone, name));
    cpSync("skills", join(clone, "skills"), { recursive: true });
    cpSync("cli", join(clone, "cli"), {
      recursive: true,
      filter: (path) => !/[\\/](node_modules|dist)$/.test(path),
    });
    symlinkSync(resolve("cli/node_modules"), join(clone, "cli/node_modules"));
    write(
      "clone/skills/livery-mend-boats/SKILL.md",
      "---\nname: livery-mend-boats\n---\n\nOnly for whoever mends boats.\n",
    );
    const run = (...words: string[]) =>
      spawnSync("node", words, { cwd: project, encoding: "utf8" });
    expect(run(join(clone, "cli/scripts/build.ts")).stderr).toBe("");
    const said = run(join(clone, "cli/bin/livery.js"), "use", "ledger");
    expect(said.status, said.stderr).toBe(0);
    const built = read(".livery/livery.mjs");
    expect(built).toBe(read("clone/cli/dist/livery.mjs"));
    expect(built).not.toContain("mend");
    for (const name of ["livery-build-ui", "livery-switch-style", "livery-review-ui"])
      expect(built).toContain(`"${name}"`);
    for (const folder of [".claude/skills", ".agents/skills"])
      expect(readdirSync(join(project, folder)).sort()).toEqual([
        "livery-build-ui",
        "livery-review-ui",
        "livery-switch-style",
      ]);
  });

  it("writes at most ten lines into AGENTS.md and leaves the rest as it is", () => {
    write("AGENTS.md", "# Station\n\nRun the tests.\n");
    write("CLAUDE.md", "Ask before you deploy.\n");
    livery("use", "ledger");
    const once = read("AGENTS.md");
    expect(once.startsWith("# Station\n\nRun the tests.\n\n<!-- livery:begin -->\n")).toBe(true);
    const section = /<!-- livery:begin -->[\s\S]*<!-- livery:end -->/;
    expect(section.exec(once)?.[0].split("\n").length).toBeLessThanOrEqual(10);
    // A test of the project that reads every file has to leave out what the command writes.
    expect(section.exec(once)?.[0]).toContain("Leave the folder out of checks");
    expect(section.exec(read("CLAUDE.md"))?.[0]).toBe(section.exec(once)?.[0]);
    write("AGENTS.md", `${once}\nWritten afterwards.\n`);
    livery("use", "ledger");
    expect(read("AGENTS.md")).toBe(`${once}\nWritten afterwards.\n`);
  });

  it("leaves a CLAUDE.md alone that leads to AGENTS.md", () => {
    write("CLAUDE.md", "@AGENTS.md\n");
    livery("use", "ledger");
    expect(read("CLAUDE.md")).toBe("@AGENTS.md\n");
  });

  it("puts the style beside an interface that is there, and has it recorded first", () => {
    furnish();
    const before = read("src/pages/orders.tsx");
    const { status, said } = livery("use", "docket");
    expect(status).toBe(0);
    expect(Buffer.byteLength(said)).toBeLessThan(2560);
    expect(said).toContain(
      "beside the interface that this project has (5 files, Tailwind CSS and Radix UI)",
    );
    // The build for the record can check types, and stops at files of the style without its packages.
    const order = ["npm install @", "livery.mjs record", "livery.mjs guide start", "Compose every"];
    const places = order.map((one) => said.indexOf(one));
    expect(places[0]).toBeGreaterThan(0);
    expect(places).toEqual([...places].sort((one, other) => one - other));
    expect(said).not.toContain("in another version");
    expect(read("src/pages/orders.tsx")).toBe(before);
    expect(lock().replaces).toEqual(['"tailwindcss"', '"@radix-ui/react-tabs"']);
    for (const [, name = ""] of said.matchAll(/livery\.mjs ([a-z]+)/g))
      expect(livery("--help").said).toContain(`livery ${name}`);
  });

  it("replaces a version that the old interface is built on only after the record", () => {
    furnish();
    write(
      "package.json",
      JSON.stringify({
        ...fresh,
        dependencies: {
          react: "^18.3.0",
          "react-dom": "^18.3.0",
          "react-day-picker": "^8.10.0",
          "d3-scale": "0.4.0",
          cmdk: "^1.0.0",
        },
      }),
    );
    const [before = "", after = ""] = livery("use", "docket").said.split("livery.mjs record");
    expect(before).toMatch(/npm install @base-ui\/react@\S+ .*cmdk@/);
    expect(after).toMatch(/npm install react@19 react-dom@19\n/);
    expect(after).toMatch(/npm install d3-scale@\S+ react-day-picker@\S+\n/);
    for (const one of ["react@19", "react-day-picker@", "d3-scale@"])
      expect(before).not.toContain(one);
    expect(after).toContain("Build without it for the record");
  });

  it("names the line of tsconfig.json with which the type check knows what the style uses", () => {
    const settings = JSON.stringify({ compilerOptions: { target: "ES2020" }, include: ["src"] });
    write("tsconfig.json", settings);
    for (const kind of ["--new", "--existing"]) {
      const { said } = livery("use", "docket", kind);
      expect(said).toContain("Docket uses methods of ES2023, and tsconfig.json has ES2020");
      expect(said).toContain('   "lib": ["ES2023", "DOM", "DOM.Iterable"]\n');
      expect(read("tsconfig.json")).toBe(settings);
      for (const left of ["src/docket", ".livery"])
        rmSync(join(project, left), { recursive: true });
    }
    expect(livery("use", "ledger").said).not.toContain("tsconfig.json");
  });

  it("can be told what the project is", () => {
    expect(livery("use", "ledger", "--existing").said).toContain(" record");
  });

  it("names what only the old style has, and where the project uses names that both have", () => {
    livery("use", "ledger");
    write(
      "package.json",
      JSON.stringify({
        ...fresh,
        dependencies: { ...fresh.dependencies, "lucide-react": "1.0.0", cmdk: "1.1.1" },
      }),
    );
    write("src/page.css", ".note { color: var(--text-2); background: var(--well); }\n");
    const { said } = livery("use", "docket");
    expect(said).toContain("beside ledger");
    expect(said).toContain("src/page.css:1  --text-2");
    expect(said).not.toContain("src/page.css:1  --well");
    expect(lock()).toMatchObject({ style: "docket", path: "src/docket", old: "src/ledger" });
    expect(lock().replaces).toEqual(
      expect.arrayContaining(["ledger/", "ledger-", "--well", '"lucide-react"']),
    );
    expect(lock().replaces).not.toContain("--text-2");
    expect(lock().replaces).not.toContain('"cmdk"');
    // What is in the folder of the old style is not counted line by line.
    expect(check()["old-style"]).toEqual([
      "src/ledger:1 the folder of the old style",
      "src/page.css:1 --well",
      'package.json:1 "lucide-react"',
    ]);
    rmSync(join(project, "src/ledger"), { recursive: true });
    write("package.json", JSON.stringify(fresh));
    write("src/page.css", ".note { color: var(--text-2); }\n");
    expect(livery("check", "--files").status).toBe(0);
  });

  it("knows a project that an earlier version of the command set up", () => {
    livery("use", "ledger");
    rmSync(join(project, ".livery"), { recursive: true });
    write("livery.json", JSON.stringify({ style: "ledger", version: "1.0.0", path: "src/ledger" }));
    const same = livery("use", "ledger");
    expect(same.status).toBe(2);
    expect(same.said).toContain("remove src/ledger and livery.json");
    const other = livery("use", "docket").said;
    expect(other).toContain("beside ledger in src/ledger");
    expect(other).toContain("livery.json is from an earlier version");
  });

  it("changes nothing when it cannot go on, and says why", () => {
    const { status, said } = livery("use", "nothing");
    expect(status).toBe(2);
    expect(said).toContain("ledger");
    write("package.json", JSON.stringify({ dependencies: { vue: "3.5.0" } }));
    expect(livery("use", "ledger").said).toContain("written in Vue");
    rmSync(join(project, "package.json"));
    expect(livery("use", "ledger").said).toContain("There is no package.json");
    expect(readdirSync(project)).toEqual(["src"]);
  });

  it("names the folder of the interface when the project has it below its root", () => {
    rmSync(join(project, "package.json"));
    write("server/package.json", JSON.stringify({ name: "server" }));
    write("node_modules/react/package.json", JSON.stringify({ name: "react" }));
    const none = livery("use", "ledger").said;
    expect(none).toContain("but there is one in server.");
    expect(none).toContain("None of them has React");
    // What cannot be read is no reason to stop.
    write("broken/package.json", "{");
    write("apps/desk/package.json", JSON.stringify(fresh));
    for (const word of ["use", "switch"]) {
      const { status, said } = livery(word, "ledger");
      expect(status).toBe(2);
      expect(said).toContain("but there is one in apps/desk (with React), broken and server.");
      expect(said).toContain(`cd apps/desk && livery ${word} ledger`);
      expect(said).not.toContain("node_modules");
      expect(said).not.toContain("npm create");
    }
    expect(readdirSync(project).sort()).toEqual([
      "apps",
      "broken",
      "node_modules",
      "server",
      "src",
    ]);
  });
});

describe("the one file of the command", () => {
  /** Serves what the site serves below /v/. */
  async function serve(change = (_path: string, data: Buffer) => data) {
    const files = published();
    const server = createServer((request, response) => {
      const path = (request.url ?? "").slice(1);
      const data = files.get(path);
      response.writeHead(data ? 200 : 404).end(data && change(path, data));
    });
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    return {
      origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
      close: () => server.close(),
    };
  }
  const run = (...words: string[]) =>
    promisify(execFile)("node", words, { cwd: project, encoding: "utf8", timeout: 20_000 }).then(
      ({ stdout }) => ({ status: 0, said: stdout }),
      (error: { code: number; stdout: string; stderr: string }) => ({
        status: error.code,
        said: error.stdout + error.stderr,
      }),
    );

  it("works alone in an empty folder, and moves into the project", async () => {
    const { origin, close } = await serve();
    copyFileSync("cli/dist/livery.mjs", join(project, "livery.mjs"));
    const { status, said } = await run("livery.mjs", "use", "ledger", "--from", origin);
    expect(said).toContain("is in src/ledger");
    expect(status).toBe(0);
    expect(existsSync(join(project, "livery.mjs"))).toBe(false);
    expect(lock()).toMatchObject({ origin, sha256: expect.stringMatching(/^[0-9a-f]{64}$/) });
    // From now on it takes everything from the project, also when the site is not there.
    close();
    const guide = await run(".livery/livery.mjs", "guide", "list");
    expect(guide.said).toContain("ListPage");
    expect((await run(".livery/livery.mjs", "check", "--files")).status).toBe(0);
  });

  it("says how to take it along to the folder of the interface", async () => {
    const { origin, close } = await serve();
    rmSync(join(project, "package.json"));
    write("web/package.json", JSON.stringify(fresh));
    copyFileSync("cli/dist/livery.mjs", join(project, "livery.mjs"));
    const { said } = await run("livery.mjs", "use", "ledger", "--from", origin);
    close();
    expect(said).toContain("mv livery.mjs web/ && cd web && node livery.mjs use ledger");
  });

  it("refuses an archive that is not what the index says", async () => {
    const { origin, close } = await serve((path, data) =>
      path.endsWith(".tgz") ? Buffer.concat([data, Buffer.from("x")]) : data,
    );
    copyFileSync("cli/dist/livery.mjs", join(project, "livery.mjs"));
    const { status, said } = await run("livery.mjs", "use", "ledger", "--from", origin);
    close();
    expect(status).toBe(2);
    expect(said).toContain("Nothing was changed.");
    expect(readdirSync(project).sort()).toEqual(["livery.mjs", "package.json", "src"]);
  });

  it("packs a style the same way every time, and refuses a path that leads out of the folder", () => {
    const files = new Map([
      ["b/second.css", Buffer.from("b")],
      ["a.md", Buffer.from("first")],
      [`${"long/".repeat(24)}name.tsx`, Buffer.alloc(70_000, 7)],
    ]);
    const packed = pack(files);
    expect(pack(new Map([...files].reverse())).equals(packed)).toBe(true);
    expect([...unpack(packed)].map(([path]) => path).sort()).toEqual([...files.keys()].sort());
    expect(
      unpack(packed)
        .get(`${"long/".repeat(24)}name.tsx`)
        ?.equals(Buffer.alloc(70_000, 7)),
    ).toBe(true);
    expect(() => unpack(pack(new Map([["../out", Buffer.from("")]])))).toThrow("not allowed");
  });
});

describe("livery changes", () => {
  it("shows what a project has changed in its copy of the style", () => {
    livery("use", "ledger");
    expect(livery("changes").said).toContain("is as ledger");
    const path = "src/ledger/components/kbd.tsx";
    write(path, read(path).replace("<kbd ", '<kbd data-loud="" '));
    write("src/ledger/components/stamp.tsx", "export const Stamp = () => null;\n");
    rmSync(join(project, "src/ledger/components/mark.tsx"));
    const { status, said } = livery("changes");
    expect(status).toBe(0);
    expect(said).toContain("3 files different");
    expect(said).toMatch(/removed +components\/mark\.tsx/);
    expect(said).toMatch(/added +components\/stamp\.tsx/);
    expect(said).toContain('+    <kbd data-loud="" ');
  });
});

describe("livery guide and find", () => {
  beforeEach(() => livery("use", "ledger"));

  it("has a guide for every name that it lists", () => {
    const names = [...livery("guide").said.matchAll(/^ {2}(?:[\w ]+: )?(.+)$/gm)].flatMap(
      ([, all = ""]) => all.split(", "),
    );
    expect(names.length).toBeGreaterThan(50);
    for (const name of ["start", "rules", "values", "checks", "states", "list", "button", "toast"])
      expect(names).toContain(name);
    for (const name of ["start", "rules", "values", "checks", "states", "list", "object", "form"]) {
      const { status, said } = livery("guide", name);
      expect(status, name).toBe(0);
      expect(said.length, name).toBeGreaterThan(400);
    }
    expect(livery("guide", "nothing").status).toBe(2);
  });

  it.each([
    ["success message", "toast"],
    ["成功提示", "toast"],
    ["提示操作成功", "toast"],
    ["下拉选择", "select"],
    ["弹窗", "dialog"],
    ["dashboard", "overview"],
    ["列表页", "list"],
    ["date picker", "date-field"],
    ["状态标签", "state"],
    ["primary color", "action"],
  ])("finds %s", (wanted, name) => {
    expect(livery("find", wanted).said.split("\n")[0]).toMatch(new RegExp(`^${name}: `));
  });

  it("says so when the style has nothing", () => {
    expect(livery("find", "xylophone").said).toContain('has nothing for "xylophone"');
  });
});

describe("what an agent reads", () => {
  const skills = readdirSync("skills").map((name) => ({
    name,
    text: readFileSync(`skills/${name}/SKILL.md`, "utf8"),
  }));
  const guides = readdirSync("cli/content/guides").map((name) => ({
    name,
    text: readFileSync(`cli/content/guides/${name}`, "utf8"),
  }));

  it("names no command and no option that does not exist", () => {
    const help = livery("--help").said;
    for (const { name, text } of [...skills, ...guides])
      for (const [, words = ""] of text.matchAll(/`livery ([^`]+)`/g)) {
        expect(help, name).toContain(`livery ${words.split(" ")[0]}`);
        for (const [option] of words.matchAll(/--[a-z]+/g)) expect(help, name).toContain(option);
        const [, topic] = /^guide ([a-z]+)$/.exec(words) ?? [];
        if (topic) expect(["start", "rules", "values", "checks", "states"], name).toContain(topic);
      }
  });

  it("says of a command what its options are, and nothing of the other commands", () => {
    const { status, said } = livery("check", "--help");
    expect(status).toBe(0);
    expect(said).toMatch(/^ {2}livery check /);
    for (const option of ["--url", "--again", "--files", "--most"]) expect(said).toContain(option);
    expect(said).toContain("with 2 when it could not");
    for (const other of ["livery look", "livery compare", "--found"])
      expect(said).not.toContain(other);
    expect(livery("compare", "--help").said).toMatch(/^ {2}livery compare [\s\S]*--undo/);
    // A command that nobody knows has no help of its own.
    for (const words of [["--help"], ["chek", "--help"]])
      expect(livery(...words).said).toMatch(/^livery \d[\s\S]* {2}livery check /);
  });

  it("asks for an answer in one shape wherever it is spoken of", () => {
    const texts = [...skills, ...guides].filter(({ text }) => text.includes("--found"));
    expect(texts.map((one) => one.name).sort()).toEqual(["livery-switch-style", "states.md"]);
    for (const { name, text } of texts)
      for (const [said] of text.matchAll(/--found[^`]*/g))
        expect(said, name).toBe('--found <id> --why "/address: what you saw there"');
  });

  it("is short", () => {
    for (const { name, text } of skills) expect(text.length, name).toBeLessThan(6000);
  });
});

describe("livery check of the source", () => {
  beforeEach(() => livery("use", "ledger"));

  it("finds nothing in a project that only uses the style", () => {
    write(
      "src/page.css",
      ".chart-note { color: var(--text-3); font-size: var(--size-note); transition: color var(--time-touch) ease; border-radius: 50%; }\n",
    );
    write(
      "src/page.tsx",
      'export const Page = () => <p className="ledger-digits chart-note"><a href="#ledger-page">#12 of 40</a></p>;\n',
    );
    const { status, said } = livery("check", "--files");
    expect(said).toBe("No errors. Looked at the source alone.\n");
    expect(status).toBe(0);
  });

  it("says when a value with an old name is one of the project's own", () => {
    change({ replaces: ["--stop"] });
    write("src/page.css", ".stop {\n  --stop: 1;\n}\n");
    expect(check()["old-style"]).toEqual([
      "src/page.css:2 --stop, which the project declares itself: give it another name",
    ]);
  });

  it("finds what is left of the old style, raw values and names that do not exist", () => {
    change({ replaces: ["old-ui/", "bg-slate-"] });
    write(
      "src/page.tsx",
      'import { Card } from "./old-ui/card";\n// old-ui/ in a comment is not counted\nexport const Page = () => <Card className="bg-slate-50 ledger-crad" style={{ color: "#ff8800" }} />;\n',
    );
    write(
      "src/page.css",
      ".note {\n  color: rgb(20 20 20);\n  font-size: 13px;\n  margin: 4px;\n  background: var(--grund);\n}\n",
    );
    const found = check();
    expect(found["old-style"]).toEqual(["src/page.tsx:1 old-ui/", "src/page.tsx:3 bg-slate-"]);
    expect(found["raw-value"]).toEqual(
      expect.arrayContaining(["src/page.tsx:3 #ff8800", "src/page.css:3 font-size: 13px"]),
    );
    expect(found["raw-value"]).toHaveLength(3);
    expect(found["unknown-class"]).toEqual(["src/page.tsx:3 ledger-crad"]);
    expect(found["undeclared-value"]).toEqual(["src/page.css:5 --grund"]);
    expect(livery("check", "--files").status).toBe(1);
  });

  it("leaves out what the project has given a reason for, and counts it", () => {
    write("src/page.css", ".note { color: #123456; }\n");
    write(
      ".livery/project.json",
      JSON.stringify({
        exceptions: [{ rule: "raw-value", where: "#123456", reason: "The colour of the station." }],
      }),
    );
    const { status, said } = livery("check", "--files");
    expect(said).toContain("1 excepted with a reason");
    expect(status).toBe(0);
  });
});

describe("livery inventory and compare", () => {
  const page = (body: string) =>
    `data:text/html,${encodeURIComponent(`<!doctype html><title>Page</title>${body}`)}`;
  const old =
    "<h1>Orders</h1><a href=\"https://example.org/orders/1\">First</a><button onclick=\"document.body.insertAdjacentHTML('beforeend', '<label>Name <input></label>')\">Add order</button><button>Export</button>";

  it("counts a page with the form that a button opens, and names what a change has lost", () => {
    // The command looks for playwright where the project is, so the pages are counted from this repository.
    const run = (...words: string[]) =>
      spawnSync("node", [command, ...words], { encoding: "utf8" });
    write(
      "before.pages.json",
      JSON.stringify([{ name: "orders", url: page(old), press: ["Add order"] }]),
    );
    write(
      "after.pages.json",
      JSON.stringify([
        {
          name: "orders",
          url: page(old.replace("<button>Export</button>", "")),
          press: ["Add order"],
        },
      ]),
    );
    write(
      "src/page.tsx",
      "export const Page = () => <Button onClick={() => remove(order.id)} onHover={highlight} />;\n",
    );
    write(
      "after/page.tsx",
      "export const Page = () => <Menu entries={[{ label: 'Remove', onChoose: () => remove(order.id) }]} />;\n",
    );
    const [before, after] = [join(project, "before.json"), join(project, "after.json")];
    run(
      "inventory",
      "--pages",
      join(project, "before.pages.json"),
      "--source",
      "example/none",
      "--out",
      before,
    );
    run(
      "inventory",
      "--pages",
      join(project, "after.pages.json"),
      "--source",
      "example/none",
      "--out",
      after,
    );
    expect(JSON.parse(readFileSync(before, "utf8")).pages.orders).toEqual({
      headings: ["Orders"],
      links: ["First → /orders/1"],
      fields: ["Name"],
      buttons: ["Add order", "Export"],
      texts: ["Orders", "First", "Add order", "Export", "Name"],
    });
    const { status, stdout } = run("compare", before, after);
    expect(status).toBe(1);
    expect(stdout).toBe(
      "buttons: 1\n  Export\n      was on: orders\n\n1 are not where they were. 0 of them are on another page now, of 0 only the words are there, and 1 are nowhere.\n",
    );
  });

  it("takes every kind of step, says which page it could not reach, and goes on with the others", () => {
    const many =
      "<h1>Orders</h1><button role=\"tab\" onclick=\"document.body.insertAdjacentHTML('beforeend', '<label>Reason <input></label>')\">History</button><script>addEventListener('keydown', (event) => { if (event.key === 'F2') document.body.insertAdjacentHTML('beforeend', '<h2>' + document.querySelector('input').value + '</h2>') })</script>";
    write(
      "pages.json",
      JSON.stringify([
        { name: "no such button", url: page(many), press: ["Print"] },
        {
          name: "history",
          url: page(many),
          press: ["History", { fill: "Reason", with: "Broken seal" }, { key: "F2" }],
        },
      ]),
    );
    const out = join(project, "counted.json");
    const { status, stderr } = spawnSync(
      "node",
      [
        command,
        "inventory",
        "--pages",
        join(project, "pages.json"),
        "--source",
        "example/none",
        "--out",
        out,
        "--pictures",
        join(project, "pictures"),
      ],
      { encoding: "utf8" },
    );
    expect(status).toBe(1);
    expect(stderr).toContain(
      'no such button, at 1440: nothing that can be pressed is named "Print"',
    );
    const counted = JSON.parse(readFileSync(out, "utf8"));
    expect(counted.pages["no such button"].headings).toEqual(["Orders"]);
    expect(counted.pages.history.headings).toEqual(["Orders", "Broken seal"]);
    expect(counted.phone.history.fields).toEqual(["Reason"]);
    expect(readdirSync(join(project, "pictures"))).toEqual(
      expect.arrayContaining(["history-1440-dark.png", "history-390-light.png"]),
    );
    expect(readdirSync(join(project, "pictures"))).toHaveLength(8);
  });

  it("presses the second of a name, opens a select, and leaves out a width where the state is not", () => {
    const two =
      "<button onclick=\"document.title='one'\">Edit</button><button onclick=\"document.body.insertAdjacentHTML('beforeend', '<h1>Second</h1>')\">Edit</button><div role=combobox aria-label=Lead tabindex=0 onclick=\"document.body.insertAdjacentHTML('beforeend', '<h1>Open</h1>')\">Nobody</div>";
    write(
      "pages.json",
      JSON.stringify([
        { name: "first", url: page(two), press: ["Edit"], only: 1440 },
        { name: "second", url: page(two), press: [{ press: "Edit", number: 2 }, "Lead"] },
      ]),
    );
    const out = join(project, "counted.json");
    const { status, stderr } = spawnSync(
      "node",
      [
        command,
        "inventory",
        "--pages",
        join(project, "pages.json"),
        "--source",
        "none",
        "--out",
        out,
      ],
      { encoding: "utf8" },
    );
    expect(status).toBe(0);
    const counted = JSON.parse(readFileSync(out, "utf8"));
    expect(counted.questions).toEqual([
      'first, at 1440: 2 things are named "Edit", and the first was pressed',
    ]);
    expect(stderr).toContain("See in a picture");
    expect(counted.pages.second.headings).toEqual(["Second", "Open"]);
    expect(counted.phone.first.buttons).toEqual([]);
  });

  it("names words that are cut off or lie on others, and not those that a menu covers", () => {
    const words =
      "<div style=\"width:90px;overflow:hidden;white-space:nowrap\">Insured for 1,022k</div><p style='position:absolute;top:60px;left:10px'>Late loans</p><p style='position:absolute;top:62px;left:14px'>Reports</p><p style='position:absolute;top:160px;left:10px'>Under a menu</p><div style='position:absolute;top:150px;left:0;padding:9px;background:white'>Export</div><div style='width:60px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>Cut with a sign</div><div style='position:absolute;top:220px;left:10px;width:200px;line-height:20px'><small>2026-029</small> <span>Humidity 63 % since the morning, and it goes on</span></div><div style='position:absolute;top:300px;left:10px'><button aria-label=Next style='position:absolute;left:0;width:44px;height:44px'></button><button aria-label=More style='position:absolute;left:26px;width:44px;height:44px'></button><button aria-label=Edit style='position:absolute;left:72px;width:44px;height:44px'></button></div>";
    write("pages.json", JSON.stringify([{ name: "words", url: page(words) }]));
    const out = join(project, "counted.json");
    const { status, stderr } = spawnSync(
      "node",
      [
        command,
        "inventory",
        "--pages",
        join(project, "pages.json"),
        "--source",
        "none",
        "--out",
        out,
      ],
      { encoding: "utf8" },
    );
    expect(status).toBe(0);
    expect(JSON.parse(readFileSync(out, "utf8")).faults).toEqual(
      [1440, 1280, 768, 390].flatMap((width) => [
        `words, at ${width}: "Insured for 1,022k" is cut at its side`,
        `words, at ${width}: "Late loans" lies on "Reports"`,
        `words, at ${width}: "More" lies on "Next"`,
      ]),
    );
    expect(stderr).toContain("Look at these places");
  });

  it("says where a thing is that has left its page, and which texts are on no page", () => {
    const count = (one: object) => ({
      links: [],
      fields: [],
      buttons: [],
      headings: [],
      texts: [],
      ...one,
    });
    const phone = {};
    write(
      "before.json",
      JSON.stringify({
        pages: {
          orders: count({
            links: ["First → /orders/1"],
            buttons: ["Export"],
            texts: ["Nothing is late", "Add an order"],
          }),
        },
        phone: { orders: count({ buttons: ["Export", "Filter"] }) },
        handlers: [],
        failed: [],
      }),
    );
    write(
      "after.json",
      JSON.stringify({
        pages: {
          orders: count({ texts: ["add an order"] }),
          "orders, more": count({ buttons: ["Export"], links: ["Order 1 → /orders/1"] }),
        },
        phone,
        handlers: [],
        failed: [],
      }),
    );
    expect(livery("compare", "before.json", "after.json").said).toBe(
      [
        "links: 1",
        "  First → /orders/1",
        "      was on: orders",
        "      is on: orders, more",
        "buttons: 2",
        "  Export",
        "      was on: orders",
        "      is on: orders, more",
        "  Filter",
        "      was on: orders, at 390",
        "texts: 1",
        "  Nothing is late",
        "",
        "4 are not where they were. 2 of them are on another page now, of 0 only the words are there, and 2 are nowhere.",
        "",
      ].join("\n"),
    );
  });

  it("takes a name with another number, or with something beside it, for the same thing", () => {
    const count = (one: object) => ({
      links: [],
      fields: [],
      buttons: [],
      headings: [],
      texts: [],
      ...one,
    });
    const inventory = (orders: object) =>
      JSON.stringify({ pages: { orders: count(orders) }, phone: {}, handlers: [], failed: [] });
    write(
      "before.json",
      inventory({
        links: ["Oak 12 days → /orders/1", "All → /orders?state=late"],
        buttons: ["Late 0", "Search ⌘K", "Remove", "Remove"],
        texts: ["Sent by post"],
      }),
    );
    write(
      "after.json",
      inventory({
        links: ["Oak → /orders/1", "All → /orders"],
        buttons: ["Late 2", "Search", "Remove all", "Remove"],
        texts: ["To the yard, sent by post"],
      }),
    );
    // A filter in the address is part of it.
    expect(livery("compare", "before.json", "after.json").said).toMatch(
      /^links: 1\n {2}All → \/orders\?state=late\n {6}was on: orders\n\n1 are/,
    );
  });

  it("finds a text that was put together or taken apart, and a heading that only names a group now", () => {
    const count = (one: object) => ({
      links: [],
      fields: [],
      buttons: [],
      headings: [],
      texts: [],
      ...one,
    });
    const inventory = (loan: object) =>
      JSON.stringify({ pages: { loan: count(loan) }, phone: {}, handlers: [], failed: [] });
    write(
      "before.json",
      inventory({
        headings: ["Who borrows"],
        texts: ["Hughes and Son", "To Skerrow, by lorry", "Due on 4 Oct", "Late again"],
      }),
    );
    write(
      "after.json",
      inventory({
        texts: [
          "Who borrows",
          "1904-16, Hughes and Son, 1865",
          "To Skerrow",
          "by lorry",
          "Plate again",
        ],
      }),
    );
    expect(livery("compare", "before.json", "after.json").said).toBe(
      [
        "headings: 1",
        "  Who borrows",
        "      was on: loan",
        "      only its words are on: loan",
        "texts: 1",
        "  Late again",
        "",
        "2 are not where they were. 0 of them are on another page now, of 1 only the words are there, and 1 are nowhere.",
        "",
      ].join("\n"),
    );
  });

  it("does not take a calculation for a handler, nor one that stands above its button for lost", () => {
    write(
      "src/page.tsx",
      "export const Page = () => <Button onClick={() => remove(Math.max(0, order.id))} />;\n",
    );
    write(
      "after/page.tsx",
      "export function Page() {\n  const answer = () => {\n    remove(order.id);\n  };\n  return <Button onClick={answer} />;\n}\n",
    );
    livery("inventory", "--source", "src", "--out", "before.json");
    livery("inventory", "--source", "after", "--out", "after.json");
    expect(JSON.parse(readFileSync(join(project, "before.json"), "utf8")).handlers).toEqual([
      "remove",
    ]);
    expect(livery("compare", "before.json", "after.json").said).toBe("Nothing is lost.\n");
  });

  it("follows a handler to its new name for a press", () => {
    write(
      "src/page.tsx",
      "export const Page = () => <Button onClick={() => remove(order.id)} onHover={highlight} />;\n",
    );
    write(
      "after/page.tsx",
      "export const Page = () => <Menu entries={[{ label: 'Remove', onChoose: () => remove(order.id) }]} />;\n",
    );
    livery("inventory", "--source", "src", "--out", "before.json");
    livery("inventory", "--source", "after", "--out", "after.json");
    expect(JSON.parse(readFileSync(join(project, "before.json"), "utf8")).handlers).toEqual([
      "highlight",
      "remove",
    ]);
    expect(livery("compare", "before.json", "after.json").said).toBe(
      "handlers: 1\n  highlight\n\n1 are not where they were. 0 of them are on another page now, of 0 only the words are there, and 1 are nowhere.\n",
    );
  });
});
