import { Breadcrumb } from "@openlinkos/livery";
import type { Example } from "../example.ts";
import { Room } from "../room.tsx";

const href = "/components/breadcrumb";

export const examples: readonly Example[] = [
  {
    title: "Three levels, and one",
    Show: () => (
      <>
        <Breadcrumb
          items={[
            { id: "projects", label: "Projects", href },
            { id: "production", label: "production", href },
            { id: "services", label: "Services", href },
          ]}
        />
        <Breadcrumb items={[{ id: "machines", label: "Machines", href }]} />
      </>
    ),
  },
  {
    title: "Long words in little room, and Chinese",
    Show: () => (
      <Room tight>
        <Breadcrumb
          items={[
            { id: "projects", label: "项目", href },
            { id: "keys", label: "Wiederherstellungsschlüsselverwaltung-Produktion", href },
            { id: "database", label: "数据库主节点", href },
            { id: "copies", label: "db-primary-eu-central-1a", href },
          ]}
        />
      </Room>
    ),
  },
];
