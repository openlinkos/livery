import { Button, Link, Stack } from "@openlinkos/livery";
import { stack } from "@openlinkos/livery-spec";
import type { Example } from "../example.ts";
import { Block, Room } from "../room.tsx";

const gaps = Object.keys(stack.props.gap.values) as (keyof typeof stack.props.gap.values)[];
const aligns = Object.keys(stack.props.align.values) as (keyof typeof stack.props.align.values)[];

export const examples: readonly Example[] = [
  {
    title: "Every gap",
    Show: () =>
      gaps.map((gap) => (
        <Stack key={gap} gap={gap}>
          <Block>{gap}</Block>
          <Block>api-gateway</Block>
          <Block>db-primary</Block>
        </Stack>
      )),
  },
  {
    title: "Every alignment",
    Show: () => (
      <Room>
        <Stack gap="wide">
          {aligns.map((align) => (
            <Stack key={align} align={align} gap="close">
              <Block>{align}</Block>
              <Button icon="add">Add a machine</Button>
            </Stack>
          ))}
        </Stack>
      </Room>
    ),
  },
  {
    title: "Long words in little room, Chinese, and an empty one between two others",
    Show: () => (
      <Room tight>
        <Stack align="start">
          <Block>Wiederherstellungsschlüsselverwaltung-db-primary-eu-central-1a.internal</Block>
          <Stack>{false}</Stack>
          <Stack gap="tight">
            <Link href="/components/stack">数据库主节点</Link>
            <span>PostgreSQL，法兰克福</span>
          </Stack>
        </Stack>
      </Room>
    ),
  },
];
