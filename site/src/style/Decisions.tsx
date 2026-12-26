import { use } from "react";
import { once } from "../documents.ts";
import { Prose } from "../parts/Prose.tsx";
import type { Node } from "../tree.ts";

const documents = import.meta.glob<readonly Node[]>("../../../styles/*/DESIGN.md", {
  query: "?tree",
  import: "default",
});

const decisionsOf = once(
  async (name) => (await documents[`../../../styles/${name}/DESIGN.md`]?.()) ?? [],
);

/** The DESIGN.md of a style, as it is written. It is long, so it comes when somebody opens it. */
export default function Decisions({ id }: { readonly id: string }) {
  return <Prose nodes={use(decisionsOf(id)).filter((node) => node[0] !== "h1")} />;
}
