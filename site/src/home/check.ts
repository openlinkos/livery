// A page with a look of its own, and what `livery check` writes about it. test/words.test.ts runs the
// command on it again, so the output here is what one gets.

export const file = "src/deploys.tsx";

export const code = `import { Button, Section, StatusBadge } from "@openlinkos/livery";

export function Deploys({ retry }: { retry: () => void }) {
  return (
    <Section title="Last deployment">
      <div className="rounded-lg bg-red-50 p-4">
        <span style={{ color: "#b91c1c" }}>Failed after 41 s</span>
        <button onClick={retry}>Try again</button>
      </div>
      <StatusBadge status="danger" label="v2.14.0" />
      <Button icon="refresh">Roll back</Button>
    </Section>
  );
}
`;

export const output = `src/deploys.tsx:6:8 use-component
  <div>: use Stack, Inline, Grid, Split. There is a component for this element, which every style knows.
src/deploys.tsx:6:12 no-class-name
  className: \`className\` ties a page to one look. Say what is meant with a prop, or use another component.
src/deploys.tsx:7:10 use-component
  <span>: use Inline, StatusBadge, Tag. There is a component for this element, which every style knows.
src/deploys.tsx:7:15 no-style
  style: \`style\` ties a page to one look. The layout components have words for distances.
src/deploys.tsx:8:10 use-component
  <button>: use Button, IconButton. There is a component for this element, which every style knows.
src/deploys.tsx:11:7 no-dead-control
  <Button>: Pressing it does nothing. Give it \`onPress\` or \`href\`, or leave it out.

6 problems in 1 file
`;

/** The lines of the page that the command names. */
export const wrong: ReadonlySet<number> = new Set(
  Array.from(output.matchAll(/^\S+:(\d+):\d+ /gm), ([, line]) => Number(line)),
);
