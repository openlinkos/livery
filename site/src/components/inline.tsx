import { Button, Icon, IconButton, Inline, Link, Stack } from "@openlinkos/livery";
import { inline } from "@openlinkos/livery-spec";
import type { Example } from "../example.ts";
import { Block, Room } from "../room.tsx";

const { gap, align, distribute } = inline.props;
const gaps = Object.keys(gap.values) as (keyof typeof gap.values)[];
const aligns = Object.keys(align.values) as (keyof typeof align.values)[];
const distributions = Object.keys(distribute.values) as (keyof typeof distribute.values)[];

export const examples: readonly Example[] = [
  {
    title: "Every gap",
    Show: () => (
      <Room>
        <Stack>
          {gaps.map((word) => (
            <Inline key={word} gap={word}>
              <Block>{word}</Block>
              <Block>production</Block>
              <Block>eu-central-1</Block>
            </Inline>
          ))}
        </Stack>
      </Room>
    ),
  },
  {
    title: "Every alignment",
    Show: () => (
      <Room>
        <Stack>
          {aligns.map((word) => (
            <Inline key={word} align={word}>
              <Block>
                {word}
                <br />
                in two lines
              </Block>
              <Icon name="machine" />
              <Button>Restart</Button>
              <span>since 14:02</span>
            </Inline>
          ))}
        </Stack>
      </Room>
    ),
  },
  {
    title: "Every way to use the room that is left",
    Show: () => (
      <Room>
        <Stack>
          {distributions.map((word) => (
            <Inline key={word} distribute={word}>
              <Block>{word}</Block>
              <Link href="/components/inline">Show all machines</Link>
            </Inline>
          ))}
        </Stack>
      </Room>
    ),
  },
  {
    title: "Too many and too long for one line, and Chinese",
    Show: () => (
      <Room tight>
        <Inline>
          <Button intent="primary">新建虚拟机</Button>
          <Button>导入</Button>
          <Button>Wiederherstellungsschlüsselverwaltung für db-primary-eu-central-1a öffnen</Button>
          <IconButton icon="refresh" label="Load again" />
          <IconButton icon="more" label="More actions" />
        </Inline>
      </Room>
    ),
  },
];
