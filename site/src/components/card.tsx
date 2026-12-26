import { Card, Grid, IconButton, Link } from "@openlinkos/livery";
import { card } from "@openlinkos/livery-spec";
import type { Example } from "../example.ts";
import { Room } from "../room.tsx";

const { values } = card.props.status;
const statuses = Object.keys(values) as (keyof typeof values)[];
const address = "/components/card";

export const examples: readonly Example[] = [
  {
    title: "Every condition, and none. A press anywhere leads to the object",
    Show: () => (
      <Room>
        <Grid>
          {statuses.map((status) => (
            <Card
              key={status}
              title={`check-${status}`}
              href={address}
              description="Every 1 min, from Frankfurt"
              status={status}
              statusLabel={status}
            >
              99.98% in 30 days
            </Card>
          ))}
          <Card title="Without a condition" href={address} />
        </Grid>
      </Room>
    ),
  },
  {
    title: "With an icon, actions and links inside, without an address",
    Show: () => (
      <Room>
        <Grid columns="2">
          <Card
            title="GitHub"
            href={address}
            icon="branch"
            description="12 repositories, last read at 14:02"
            actions={
              <>
                <IconButton icon="refresh" label="Read GitHub again" emphasis="quiet" />
                <IconButton icon="more" label="More for GitHub" emphasis="quiet" />
              </>
            }
          >
            <span>
              Last failure: <Link href="/components/link">#4711</Link>
            </span>
          </Card>
          <Card title="Not connected yet" icon="integration" description="Leads nowhere" />
        </Grid>
      </Room>
    ),
  },
  {
    title: "Long words in little room, and Chinese",
    Show: () => (
      <Room tight>
        <Grid>
          <Card
            title="Wiederherstellungsschlüsselverwaltung-db-primary"
            href={address}
            icon="database"
            description="db-primary-eu-central-1a.internal.example.com"
            status="warning"
            statusLabel="Eingeschränkt erreichbar"
            actions={<IconButton icon="more" label="More" emphasis="quiet" />}
          />
          <Card
            title="数据库主节点"
            href={address}
            description="每 1 分钟，法兰克福"
            status="success"
            statusLabel="正常"
          />
        </Grid>
      </Room>
    ),
  },
];
