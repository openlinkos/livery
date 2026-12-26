import { Page, Stack } from "@openlinkos/livery";
import { page } from "@openlinkos/livery-spec";
import type { Example } from "../example.ts";
import { Block, Room } from "../room.tsx";

const widths = Object.keys(page.props.width.values) as (keyof typeof page.props.width.values)[];

export const examples: readonly Example[] = [
  {
    title: "Every width, with a head and without",
    Show: () => (
      <Room>
        <Stack gap="none">
          {widths.map((width) => (
            <Page
              key={width}
              header={<Block>{`Head of a page that is ${width}`}</Block>}
              width={width}
            >
              <Block>First part</Block>
              <Block>Second part</Block>
            </Page>
          ))}
          <Page>
            <Block>Without a head</Block>
          </Page>
        </Stack>
      </Room>
    ),
  },
  {
    title: "In little room, with long words and Chinese",
    Show: () => (
      <Room tight>
        <Page header={<Block>数据库主节点</Block>}>
          <Block>Wiederherstellungsschlüsselverwaltung-db-primary.internal</Block>
        </Page>
      </Room>
    ),
  },
];
