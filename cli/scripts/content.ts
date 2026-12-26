import { cpSync, rmSync } from "node:fs";
import { basename } from "node:path";

/** Puts the styles and the specification beside the built command, for the package. In this repository it reads them where they are. */
for (const folder of ["styles", "spec"]) {
  const to = new URL(`../${folder}`, import.meta.url).pathname;
  rmSync(to, { recursive: true, force: true });
  cpSync(new URL(`../../${folder}`, import.meta.url).pathname, to, {
    recursive: true,
    filter: (from) => !["node_modules", "example"].includes(basename(from)),
  });
}
