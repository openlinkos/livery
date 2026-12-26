// Packs every package that is not private as it is published, and looks at what came out:
//
//   node scripts/pack.ts --out <folder> [--tag v0.1.0]
//
// Beside the tarballs it writes `order.txt`: their names, a package after those that it needs. The
// release publishes these files and no others, and `packages/livery/test/install.test.ts` installs
// them. With --tag, every version has to be the one of the tag.
import { execFileSync } from "node:child_process";
import {
  appendFileSync,
  globSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

type Ranges = Readonly<Record<string, string>>;

interface Manifest {
  readonly name: string;
  readonly version: string;
  readonly private?: boolean;
  readonly license?: string;
  readonly repository?: { readonly url?: string; readonly directory?: string };
  readonly publishConfig?: { readonly access?: string; readonly provenance?: boolean };
  readonly dependencies?: Ranges;
  readonly peerDependencies?: Ranges;
}

const root = fileURLToPath(new URL("..", import.meta.url));
/** npm refuses the provenance when this is not the repository, letter for letter. */
const repository = "git+https://github.com/openlinkos/livery.git";
const licence = readFileSync(join(root, "LICENSE"), "utf8");

const { values } = parseArgs({ options: { out: { type: "string" }, tag: { type: "string" } } });
if (!values.out) throw new Error("say where the packages go: --out <folder>");
const out = resolve(values.out);
mkdirSync(out, { recursive: true });
if (readdirSync(out).length > 0) throw new Error(`${values.out} is not empty`);

const read = (folder: string): Manifest =>
  JSON.parse(readFileSync(join(root, folder, "package.json"), "utf8"));

function pack(folder: string) {
  const said = execFileSync("pnpm", ["pack", "--json", "--pack-destination", out], {
    cwd: join(root, folder),
    encoding: "utf8",
  });
  const { filename, files } = JSON.parse(said) as {
    readonly filename: string;
    readonly files: readonly { readonly path: string }[];
  };
  const contents = (...names: string[]) =>
    execFileSync("tar", ["-xOzf", filename, ...names.map((name) => `package/${name}`)], {
      maxBuffer: 2 ** 28,
    });
  const paths = new Set(files.map(({ path }) => path));
  const text = (name: string) => (paths.has(name) ? contents(name).toString() : "");
  return {
    folder,
    tarball: basename(filename),
    // What is in the tarball counts, and not what stands in the folder.
    manifest: JSON.parse(text("package.json")) as Manifest,
    licence: text("LICENSE"),
    readme: text("README.md"),
    changelog: text("CHANGELOG.md"),
    files: paths.size,
    packed: statSync(filename).size,
    unpacked: contents().length,
  };
}

type Package = ReturnType<typeof pack>;

/** What would be wrong with a package once it is published, a sentence each. */
function problemsOf(one: Package, version: string): readonly string[] {
  const { manifest, folder, readme } = one;
  const text = JSON.stringify(manifest);
  const wrong: (readonly [boolean, string])[] = [
    [manifest.version !== version, `has version ${manifest.version} and not ${version}`],
    [/"(workspace|catalog):/.test(text), "still names the workspace in its manifest"],
    [manifest.repository?.url !== repository, `its repository is not ${repository}`],
    [manifest.repository?.directory !== folder, `its repository.directory is not ${folder}`],
    [manifest.publishConfig?.access !== "public", "publishConfig.access is not public"],
    [manifest.publishConfig?.provenance !== true, "publishConfig.provenance is not true"],
    [one.licence !== licence, "does not have the licence of the repository"],
    [readme === "", "has no README.md"],
    // On npm there is nothing that they could lead to.
    [/\]\((?!https?:|#)/.test(readme), "has a link in README.md that is not a whole address"],
    [
      version !== "0.0.0" && !one.changelog.includes(`\n## ${version}\n`),
      `says nothing about ${version} in CHANGELOG.md`,
    ],
  ];
  return wrong.flatMap(([isWrong, what]) => (isWrong ? [`${manifest.name} ${what}`] : []));
}

/** A package after those that it needs, so that nobody can install one whose needs are not there. */
function inOrder(all: readonly Package[]): readonly Package[] {
  const names = new Map(all.map((one) => [one.manifest.name, one]));
  const sorted = new Set<Package>();
  const add = (one: Package) => {
    const { dependencies, peerDependencies } = one.manifest;
    for (const name of Object.keys({ ...dependencies, ...peerDependencies })) {
      const needed = names.get(name);
      if (needed && !sorted.has(needed)) add(needed);
    }
    sorted.add(one);
  };
  all.forEach(add);
  return [...sorted];
}

const folders = globSync("{packages/*,styles/*,pages}/package.json", { cwd: root })
  .map(dirname)
  .filter((folder) => !read(folder).private)
  .sort();
const packages = inOrder(folders.map(pack));
const version = values.tag?.replace(/^v/, "") ?? packages[0]?.manifest.version ?? "";
const problems = packages.flatMap((one) => problemsOf(one, version));

writeFileSync(join(out, "order.txt"), packages.map(({ tarball }) => `${tarball}\n`).join(""));

const kilobytes = (bytes: number) => `${(bytes / 1000).toFixed(0)} kB`;
const sum = (key: "files" | "packed" | "unpacked") =>
  packages.reduce((total, one) => total + one[key], 0);
const table = [
  ["Package", "Version", "Packed", "Unpacked", "Files"],
  ["---", "---", "---:", "---:", "---:"],
  ...packages.map(({ manifest, packed, unpacked, files }) => [
    manifest.name,
    manifest.version,
    kilobytes(packed),
    kilobytes(unpacked),
    `${files}`,
  ]),
  ["All", "", kilobytes(sum("packed")), kilobytes(sum("unpacked")), `${sum("files")}`],
]
  .map((cells) => `| ${cells.join(" | ")} |`)
  .join("\n");
process.stdout.write(`${table}\n`);
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Packages\n\n${table}\n`);
}
if (problems.length > 0) {
  process.stderr.write(`\n${problems.join("\n")}\n`);
  process.exitCode = 1;
}
