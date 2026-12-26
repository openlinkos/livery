// Fails when a package was changed since a commit and no changeset says so. For CI:
//
//   node scripts/changeset.ts <commit>
//
// What counts as a change of a package is in `.changeset/config.json`. A change that nobody can notice
// gets an empty changeset: `pnpm changeset --empty`.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const [, , since = ""] = process.argv;
const git = (...args: string[]) => spawnSync("git", args, { encoding: "utf8" });
const pass = (why: string) => {
  process.stdout.write(`${why}\n`);
  process.exit(0);
};

// The first push of a branch has no commit before it, and after a rewritten history it is gone.
if (git("cat-file", "-e", `${since}^{commit}`).status !== 0) {
  pass(`There is no commit "${since}" to compare with.`);
}

// `pnpm changeset version` takes the changesets away and writes the versions. That is a release.
const manifest = "packages/livery/package.json";
const versionIn = (text: string) => (JSON.parse(text) as { readonly version: string }).version;
const before = versionIn(git("show", `${since}:${manifest}`).stdout);
const now = versionIn(readFileSync(manifest, "utf8"));
if (before !== now) pass(`The version went from ${before} to ${now}: this is a release.`);

const { status } = spawnSync("pnpm", ["exec", "changeset", "status", `--since=${since}`], {
  stdio: "inherit",
});
process.exitCode = status ?? 1;
