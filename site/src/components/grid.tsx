import { Grid, Stack } from "@openlinkos/livery";
import { grid } from "@openlinkos/livery-spec";
import type { Example } from "../example.ts";
import { Block, Room } from "../room.tsx";

const { columns, gap } = grid.props;
const numbers = Object.keys(columns.values) as (keyof typeof columns.values)[];
const gaps = Object.keys(gap.values) as (keyof typeof gap.values)[];
const services = ["api-gateway", "billing", "search", "db-primary", "edge-fra", "edge-sg", "auth"];

export const examples: readonly Example[] = [
  {
    title: "Every number of columns",
    Show: () => (
      <Room>
        <Stack gap="section">
          {numbers.map((number) => (
            <Grid key={number} columns={number} gap="close">
              {services.map((service) => (
                <Block key={service}>{service}</Block>
              ))}
            </Grid>
          ))}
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
            <Grid key={word} columns="4" gap={word}>
              <Block>{word}</Block>
              {services.map((service) => (
                <Block key={service}>{service}</Block>
              ))}
            </Grid>
          ))}
        </Stack>
      </Room>
    ),
  },
  {
    title: "In little room, with long words and Chinese",
    Show: () => (
      <Room tight>
        <Grid gap="close">
          <Block>Wiederherstellungsschlüsselverwaltung-db-primary.internal</Block>
          <Block>数据库主节点</Block>
        </Grid>
      </Room>
    ),
  },
];
