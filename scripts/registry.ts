// A registry on this machine with the packages of this repository, to try them in another project
// before they are published:
//
//   node scripts/pack.ts --out <folder>
//   node scripts/registry.ts <folder>... [--port 4873]
//
// The project says in its .npmrc: @openlinkos:registry=http://127.0.0.1:4873/. Everything else comes
// from where it always does. Nothing can be published here: it only gives what is in the folders.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { globSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { basename, join, resolve } from "node:path";
import { parseArgs } from "node:util";

interface Packed {
  readonly manifest: { readonly name: string; readonly version: string };
  readonly file: string;
}

/** Package managers do not take what is only hours old, and these files are minutes old. */
const published = "2026-01-01T00:00:00.000Z";

const inOrder = (a: string, b: string) => a.localeCompare(b, "en", { numeric: true });

function readPackages(folders: readonly string[]): readonly Packed[] {
  return folders
    .flatMap((folder) => globSync("*.tgz", { cwd: folder }).map((file) => join(folder, file)))
    .map((file) => ({
      file,
      manifest: JSON.parse(
        execFileSync("tar", ["-xOzf", file, "package/package.json"], { encoding: "utf8" }),
      ),
    }));
}

/** Everything that a package manager asks about one package. */
function documentOf(packages: readonly Packed[], address: string) {
  const sorted = [...packages].sort((a, b) => inOrder(a.manifest.version, b.manifest.version));
  const versions = sorted.map(({ manifest, file }) => {
    const integrity = `sha512-${createHash("sha512").update(readFileSync(file)).digest("base64")}`;
    const dist = { tarball: `${address}/-/${basename(file)}`, integrity };
    return [manifest.version, { ...manifest, dist }] as const;
  });
  const newest = versions.at(-1)?.[0];
  return {
    name: sorted[0]?.manifest.name,
    "dist-tags": { latest: newest },
    versions: Object.fromEntries(versions),
    time: Object.fromEntries(
      ["created", ...versions.map(([one]) => one)].map((v) => [v, published]),
    ),
  };
}

/** Starts it. Without a port, it takes one that is free. */
export async function serveRegistry(
  folders: readonly string[],
  port = 0,
): Promise<{ readonly address: string; readonly names: readonly string[]; close(): void }> {
  const packages = readPackages(folders);
  const server = createServer(({ url = "/" }, response) => {
    const path = decodeURIComponent(new URL(url, "http://localhost").pathname);
    const file = path.startsWith("/-/")
      ? packages.find((one) => basename(one.file) === path.slice(3))?.file
      : undefined;
    if (file) {
      response.writeHead(200, { "content-type": "application/octet-stream" });
      response.end(readFileSync(file));
      return;
    }
    const wanted = packages.filter(({ manifest }) => `/${manifest.name}` === path);
    response.writeHead(wanted.length > 0 ? 200 : 404, { "content-type": "application/json" });
    const answer = wanted.length > 0 ? documentOf(wanted, address) : { error: "Not found" };
    response.end(JSON.stringify(answer));
  });
  await new Promise<void>((done) => server.listen(port, "127.0.0.1", done));
  const address = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const names = packages.map(({ manifest }) => `${manifest.name}@${manifest.version}`);
  return {
    address,
    names,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}

if (import.meta.main) {
  const { values, positionals } = parseArgs({
    options: { port: { type: "string", default: "4873" } },
    allowPositionals: true,
  });
  if (positionals.length === 0) throw new Error("name the folder with the tarballs");
  const folders = positionals.map((folder) => resolve(folder));
  const { address, names } = await serveRegistry(folders, Number(values.port));
  process.stdout.write(`${names.join("\n")}\n\n@openlinkos:registry=${address}/\n`);
}
