import { components } from "@openlinkos/livery-spec";
import { grouped, useGroupName } from "../docs/groups.ts";
import { Doc } from "../parts/Doc.tsx";
import { PartTiles } from "../parts/PartTiles.tsx";
import type { PageProps } from "../routes.ts";
import { copy, parts, useWords } from "../words.ts";

const words = copy(
  {
    description: (count: number) =>
      `${count} components, shown in the style that you wear now. Each has a page with examples to try and their code, every property, its keys, and what to do and what not.`,
  },
  {
    description: (count: number) =>
      `${count} 个组件，一个一页：用你现在穿的风格展示。每一页有能直接操作的例子和代码、全部属性、键盘操作，以及该做和不该做的事。`,
  },
);

/** Every component there is. */
export default function ComponentsPage(_: PageProps) {
  const { description } = useWords(words);
  const { components: title } = useWords(parts);
  const groupName = useGroupName();
  return (
    <Doc title={title} description={description(Object.keys(components).length)} wide>
      {grouped.map(({ group, names }) => (
        <section key={group} id={group} className="part">
          <h2>{groupName(group)}</h2>
          <PartTiles names={names} />
        </section>
      ))}
    </Doc>
  );
}
