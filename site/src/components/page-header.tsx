import { Breadcrumb, Button, IconButton, PageHeader, Stack, Tabs } from "@openlinkos/livery";
import { pageHeader } from "@openlinkos/livery-spec";
import type { Example } from "../example.ts";
import { Room } from "../room.tsx";

const { values } = pageHeader.props.status;
const statuses = Object.keys(values) as (keyof typeof values)[];
const href = "/components/page-header";

export const examples: readonly Example[] = [
  {
    title: "Everything: a path, an icon, a condition, facts, actions, tabs",
    Show: () => (
      <Room>
        <PageHeader
          title="api-gateway"
          icon="monitor"
          status="success"
          statusLabel="Up"
          description="https://api.example.com, every 1 min, 142 ms on average"
          breadcrumb={<Breadcrumb items={[{ id: "services", label: "Services", href }]} />}
          actions={
            <>
              <IconButton icon="more" label="More for api-gateway" />
              <Button icon="pause">Pause</Button>
              <Button intent="primary" icon="edit">
                Edit
              </Button>
            </>
          }
          tabs={
            <Tabs
              label="api-gateway"
              value="overview"
              items={[
                { id: "overview", label: "Overview", href },
                { id: "checks", label: "Checks", href, count: 4 },
                { id: "settings", label: "Settings", href },
              ]}
            />
          }
        />
      </Room>
    ),
  },
  {
    title: "Only a title, and every condition",
    Show: () => (
      <Room>
        <Stack>
          <PageHeader title="Machines" />
          {statuses.map((status) => (
            <PageHeader key={status} title="db-primary" status={status} statusLabel={status} />
          ))}
        </Stack>
      </Room>
    ),
  },
  {
    title: "Long words in little room, and Chinese",
    Show: () => (
      <Room tight>
        <Stack gap="section">
          <PageHeader
            title="Wiederherstellungsschlüsselverwaltung-db-primary"
            icon="key"
            status="warning"
            statusLabel="Eingeschränkt erreichbar"
            description="db-primary-eu-central-1a.internal.example.com"
            actions={<Button icon="refresh">Wiederherstellungsschlüssel erneuern</Button>}
          />
          <PageHeader
            title="数据库主节点"
            status="danger"
            statusLabel="离线"
            description="12 台虚拟机，其中 3 台离线"
            actions={<Button icon="add">新建虚拟机</Button>}
          />
        </Stack>
      </Room>
    ),
  },
];
