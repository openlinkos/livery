import { execFileSync, spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { tagOf } from "../cli/scripts/releases.ts";
import { pack } from "../cli/src/archive.ts";
import type { Lock } from "../cli/src/project.ts";
import { filesOf } from "../cli/src/store.ts";
import { changesSince } from "../cli/src/update.ts";

const command = resolve("cli/bin/livery.js");
let work: string;
let project: string;
const at = (path: string) => join(project, path);
const read = (path: string) => readFileSync(at(path), "utf8");
const write = (path: string, text: string) => {
  mkdirSync(dirname(at(path)), { recursive: true });
  writeFileSync(at(path), text);
};
const livery = (...words: string[]) => {
  const { status, stdout, stderr } = spawnSync("node", [command, ...words], {
    cwd: project,
    encoding: "utf8",
  });
  return { status, said: stdout + stderr };
};
const git = (...words: string[]) =>
  execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.org", ...words], {
    cwd: project,
    encoding: "utf8",
  });
const commit = (words: string) => {
  git("add", "-A");
  git("commit", "-qm", words);
};

/** A version of Ledger in the making: some files changed, one new, one gone. */
function nextLedger(): string {
  const folder = join(work, "next");
  cpSync("styles/ledger", folder, {
    recursive: true,
    filter: (from) => !/node_modules|\/audit$/.test(from),
  });
  const edit = (path: string, change: (text: string) => string) =>
    writeFileSync(join(folder, path), change(readFileSync(join(folder, path), "utf8")));
  edit("style.json", (text) => text.replace(/"version": "[^"]+"/, '"version": "9.0.0"'));
  edit("components/kbd.tsx", (text) => `${text}\nexport const later = 1;\n`);
  edit("components/tag.tsx", (text) => `// The first line is new.\n${text}`);
  edit("components/mark.tsx", (text) =>
    text.replace("export function Mark", "/* new */ export function Mark"),
  );
  edit("CHANGES.md", (text) =>
    text.replace(
      "# Changes of Ledger\n",
      "# Changes of Ledger\n\n## 9.0.0, 1 January 2027\n\nStructure:\n\n- `Tag` has another name.\n\nLook:\n\n- Rows are lower.\n\nCorrected:\n\n- The key is said.\n",
    ),
  );
  writeFileSync(join(folder, "components/fresh.tsx"), "export const Fresh = () => null;\n");
  rmSync(join(folder, "components/swatch.tsx"));
  return folder;
}

beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), "livery-update-"));
  project = join(work, "project");
  mkdirSync(at("src"), { recursive: true });
  write(
    "package.json",
    JSON.stringify({ dependencies: { react: "19.2.0", "react-dom": "19.2.0" } }),
  );
  git("init", "-q");
  livery("use", "ledger");
  commit("Bring in Ledger");
});
afterEach(() => rmSync(work, { recursive: true, force: true }));

describe("livery update", () => {
  it("takes over what the project has not touched, and keeps and merges the rest", () => {
    const kbd = "src/ledger/components/kbd.tsx";
    const mark = "src/ledger/components/mark.tsx";
    const switches = "src/ledger/components/choice.tsx";
    write("src/ledger/components/tag.tsx", `${read("src/ledger/components/tag.tsx")}// Ours.\n`);
    write(mark, read(mark).replace("export function Mark", "/* ours */ export function Mark"));
    write(switches, `${read(switches)}// Ours alone.\n`);
    write("src/ledger/components/stamp.tsx", "export const Stamp = () => null;\n");
    rmSync(at("src/ledger/components/person.tsx"));
    write("src/note.css", ".ledger-swatch { color: red; }\n");
    commit("What this project needs");

    const { status, said } = livery("update", "--with", nextLedger(), "--json");
    const { files, changes } = JSON.parse(said) as {
      files: { path: string; how: string }[];
      changes: { kind: string }[];
    };
    const how = (path: string) => files.find((one) => one.path === path)?.how;
    expect(status).toBe(1);
    expect(how("components/kbd.tsx")).toBe("changed");
    expect(read(kbd)).toContain("later = 1");
    expect(how("components/tag.tsx")).toBe("merged");
    expect(read("src/ledger/components/tag.tsx")).toMatch(
      /^\/\/ The first line is new\.[\s\S]*Ours\.\n$/,
    );
    expect(how("components/choice.tsx")).toBe("kept");
    expect(how("components/fresh.tsx")).toBe("added");
    expect(how("components/swatch.tsx")).toBe("removed");
    expect(existsSync(at("src/ledger/components/swatch.tsx"))).toBe(false);
    // Both have changed one line: the file of the project stays, and the new one stands beside it.
    expect(how("components/mark.tsx")).toBe("conflict");
    expect(read(mark)).toContain("/* ours */");
    expect(read(`${mark}.new`)).toContain("/* new */");
    expect(how("components/person.tsx")).toBe("left out");
    expect(existsSync(at("src/ledger/components/person.tsx"))).toBe(false);
    // What only the project has is none of the style.
    expect(how("components/stamp.tsx")).toBeUndefined();
    expect(existsSync(at("src/ledger/components/stamp.tsx"))).toBe(true);
    expect(changes.map((one) => one.kind)).toEqual(["structure", "look", "correction"]);
    const lock = JSON.parse(read(".livery/lock.json")) as Lock;
    expect(lock.version).toBe("9.0.0");

    // Nothing goes on before the conflict is dealt with.
    commit("Update");
    const again = livery("update", "--with", join(work, "next"));
    expect(again.status).toBe(2);
    expect(again.said).toContain("mark.tsx.new");
  });

  it("names what is left of classes that the new version does not have", () => {
    const next = nextLedger();
    for (const sheet of ["components/field.css", "recipes/frame.css"].map((one) => join(next, one)))
      writeFileSync(sheet, readFileSync(sheet, "utf8").replaceAll(".ledger-kbd", ".ledger-key"));
    write("src/note.css", ".note .ledger-kbd { margin: 0; }\n");
    commit("A rule for a class of the style");
    const { status, said } = livery("update", "--with", next);
    expect(status).toBe(1);
    expect(said).toContain("src/note.css:1  ledger-kbd");
  });

  it("works between two archives, and with a file that a new file needs and the project deleted", () => {
    const [old, next] = [join(work, "old.tgz"), join(work, "next.tgz")];
    writeFileSync(old, pack(filesOf("styles/ledger")));
    const folder = nextLedger();
    writeFileSync(
      join(folder, "components/fresh.tsx"),
      'import { Person } from "./person";\nexport const Fresh = Person;\n',
    );
    writeFileSync(next, pack(filesOf(folder)));
    rmSync(at("src/ledger/components/person.tsx"));
    commit("Without persons");
    const { status, said } = livery("update", "--base", old, "--with", next);
    expect(status).toBe(1);
    expect(said).toContain("components/person.tsx, for ");
    expect(existsSync(at("src/ledger/components/person.tsx"))).toBe(false);
    expect(existsSync(at("src/ledger/components/person.tsx.new"))).toBe(true);
  });

  it("finds the style as it was copied in the history of a project without a lock file", () => {
    rmSync(at(".livery"), { recursive: true });
    const { version } = JSON.parse(read("src/ledger/style.json")) as { version: string };
    write("livery.json", JSON.stringify({ style: "ledger", path: "src/ledger" }));
    commit("As an earlier version of the command left it");
    const kbd = "src/ledger/components/tag.tsx";
    write(kbd, `${read(kbd)}// Ours.\n`);
    commit("Ours");
    const { said } = livery("update", "--with", nextLedger());
    expect(said).toContain(`where ${version} was`);
    expect(said).toContain('of this project ("Bring in Ledger")');
    expect(read(kbd)).toMatch(/^\/\/ The first line is new\.[\s\S]*Ours\.\n$/);
    expect((JSON.parse(read(".livery/lock.json")) as Lock).version).toBe("9.0.0");
  });

  it("finds it in the history as well when the interface stands in a folder of the repository", () => {
    // Nothing is kept of the version, and no site has it any more, as in a fresh clone of the project.
    const repository = project;
    project = join(repository, "apps/desk");
    write(
      "package.json",
      JSON.stringify({ dependencies: { react: "19.2.0", "react-dom": "19.2.0" } }),
    );
    write("src/ledger/style.json", "{}");
    cpSync(join(repository, "src/ledger"), at("src/ledger"), { recursive: true });
    write("livery.json", JSON.stringify({ style: "ledger", path: "src/ledger" }));
    commit("Bring Ledger into the folder");
    const tag = "src/ledger/components/tag.tsx";
    write(tag, `${read(tag)}// Ours.\n`);
    commit("Ours");
    const next = nextLedger();
    const { said } = livery("update", "--with", next);
    expect(said).toContain('of this project ("Bring Ledger into the folder")');
    expect(read(tag)).toMatch(/^\/\/ The first line is new\.[\s\S]*Ours\.\n$/);
    commit("Update");
    // A commit that is named by hand is read in the same way.
    git("revert", "--no-edit", "HEAD");
    const named = livery("update", "--with", next, "--base", "HEAD~3");
    expect(named.said).toMatch(/is measured against commit HEAD~3/);
    expect(read(tag)).toMatch(/^\/\/ The first line is new\.[\s\S]*Ours\.\n$/);
  });

  it("changes nothing when it cannot be taken back or when nothing is newer", () => {
    expect(livery("update").said).toContain("is the newest version there is");
    const kbd = "src/ledger/components/kbd.tsx";
    write(kbd, `${read(kbd)}// Not committed.\n`);
    const { status, said } = livery("update", "--with", nextLedger());
    expect(status).toBe(2);
    expect(said).toContain("Commit first");
    expect(read(kbd)).not.toContain("later = 1");
  });
});

describe("the versions of a style", () => {
  it("have a tag each", () => {
    expect(tagOf("ledger", "1.2.0")).toBe("style-ledger-v1.2.0");
    expect(tagOf("livery", "1.0.0")).toBe("livery-v1.0.0");
  });

  it("say what is different in groups that the command can tell apart", () => {
    const text = readFileSync("styles/ledger/CHANGES.md", "utf8");
    const since = changesSince(text, "1.1.0");
    expect(since.some((one) => one.version === "1.2.0")).toBe(true);
    expect(since.some((one) => one.version === "1.1.0")).toBe(false);
    expect(since.filter((one) => one.kind === "correction").length).toBeGreaterThan(5);
    expect(since.some((one) => one.kind === "look")).toBe(true);
    const { version } = JSON.parse(readFileSync("styles/ledger/style.json", "utf8"));
    expect(changesSince(text, version)).toEqual([]);
  });
});
