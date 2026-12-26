// The neutral icon set, taken from Lucide (ISC). `neutral-icons.json` says which drawing stands for
// which name of the specification.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

type Node = readonly [tag: string, attributes: Readonly<Record<string, string>>];

/** A shape as path data. */
function toPath([tag, a]: Node): string {
  const n = (key: string) => Number(a[key] ?? 0);
  switch (tag) {
    case "path":
      return a.d ?? "";
    case "line":
      return `M${n("x1")} ${n("y1")}L${n("x2")} ${n("y2")}`;
    case "polyline":
    case "polygon":
      return `M${(a.points ?? "").trim().replaceAll(/\s+/g, "L").replaceAll(",", " ")}${tag === "polygon" ? "Z" : ""}`;
    case "circle":
    case "ellipse": {
      const [x, y] = [n("cx"), n("cy")];
      const [rx, ry] = tag === "circle" ? [n("r"), n("r")] : [n("rx"), n("ry")];
      return `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0`;
    }
    case "rect": {
      const [x, y, w, h] = [n("x"), n("y"), n("width"), n("height")];
      const r = Number(a.rx ?? a.ry ?? 0);
      if (r === 0) return `M${x} ${y}h${w}v${h}h${-w}z`;
      const corner = (dx: number, dy: number) => `a${r} ${r} 0 0 1 ${dx} ${dy}`;
      return `M${x + r} ${y}h${w - 2 * r}${corner(r, r)}v${h - 2 * r}${corner(-r, r)}h${2 * r - w}${corner(-r, -r)}v${2 * r - h}${corner(r, -r)}z`;
    }
    default:
      throw new Error(`a drawing contains <${tag}>`);
  }
}

export function glyphs(root: string) {
  const names: Record<string, string> = JSON.parse(
    readFileSync(`${root}scripts/neutral-icons.json`, "utf8"),
  );
  const drawings: Record<string, readonly Node[]> = createRequire(import.meta.url)(
    "lucide-static/icon-nodes.json",
  );
  return {
    source: "Lucide",
    licence: "ISC",
    grid: 24,
    draw: "stroke",
    glyphs: Object.fromEntries(
      Object.entries(names).map(([name, drawing]) => {
        const nodes = drawings[drawing];
        if (!nodes) throw new Error(`Lucide has no drawing "${drawing}"`);
        return [name, nodes.map(toPath)];
      }),
    ),
  };
}
