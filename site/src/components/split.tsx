import { Split, Stack } from "@openlinkos/livery";
import { split } from "@openlinkos/livery-spec";
import type { Example } from "../example.ts";
import { Block, Room } from "../room.tsx";

const { gap, sideWidth } = split.props;
const gaps = Object.keys(gap.values) as (keyof typeof gap.values)[];
const widths = Object.keys(sideWidth.values) as (keyof typeof sideWidth.values)[];

export const examples: readonly Example[] = [
  {
    title: "Every width, on either side",
    Show: () => (
      <Room>
        <Stack gap="section">
          {(["end", "start"] as const).map((position) =>
            widths.map((width) => (
              <Split
                key={`${position} ${width}`}
                side={<Block>{`Side part: ${position}, ${width}`}</Block>}
                sidePosition={position}
                sideWidth={width}
              >
                <Block>Main part</Block>
              </Split>
            )),
          )}
        </Stack>
      </Room>
    ),
  },
  {
    title: "Every gap",
    Show: () => (
      <Room>
        <Stack gap="section">
          {gaps.map((word) => (
            <Split key={word} side={<Block>{word}</Block>} gap={word}>
              <Block>Main part</Block>
            </Split>
          ))}
        </Stack>
      </Room>
    ),
  },
  {
    title: "In little room, from the end and from the start",
    Show: () => (
      <Room tight>
        <Stack gap="section">
          {(["end", "start"] as const).map((position) => (
            <Split key={position} side={<Block>{position}</Block>} sidePosition={position}>
              <Block>Wiederherstellungsschlüsselverwaltung-db-primary.internal 数据库主节点</Block>
            </Split>
          ))}
        </Stack>
      </Room>
    ),
  },
];
