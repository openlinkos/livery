import { CodeBlock } from "@openlinkos/livery";
import type { Example } from "../example.ts";

const compose = `services:
  api:
    image: registry.example.com/api:2.4
    restart: unless-stopped
    environment:
      DATABASE_URL: postgres://api@db-primary:5432/api?sslmode=verify-full&connect_timeout=10
      LOG_LEVEL: info

  db:
    image: postgres:18
    volumes:
      - data:/var/lib/postgresql

volumes:
  data:
`;

export const examples: readonly Example[] = [
  {
    title: "A command",
    Show: () => (
      <CodeBlock kind="command" code="curl -fsSL https://get.example.com/install.sh | sh" />
    ),
  },
  {
    title: "A command over several lines, with a title",
    Show: () => (
      <CodeBlock
        kind="command"
        title="Start the agent on the new machine"
        code={
          "docker run --detach --name agent --restart unless-stopped \\\n  --env AGENT_TOKEN \\\n  registry.example.com/agent:3"
        }
      />
    ),
  },
  { title: "A file", Show: () => <CodeBlock title="compose.yml" code={compose} /> },
  {
    title: "A file without a title",
    Show: () => <CodeBlock code={'{\n  "region": "fra1"\n}\n'} />,
  },
  {
    title: "More lines than fit",
    Show: () => (
      <CodeBlock
        title="hosts"
        code={Array.from({ length: 120 }, (_, index) => `10.0.1.${index}\tweb-${index}`).join("\n")}
      />
    ),
  },
  {
    title: "Long words and Chinese",
    Show: () => (
      <>
        <CodeBlock
          kind="command"
          title="Wiederherstellungsschlüsselverwaltung für db-primary-eu-central-1a-replacement-2.internal.example.com"
          code="restore --from=s3://backups/db-primary-eu-central-1a-replacement-2.internal.example.com/2026-05-04T02:00:00Z.tar.zst"
        />
        <CodeBlock title="数据库主节点.conf" code={"# 主节点的备份与恢复策略\nretention = 30\n"} />
      </>
    ),
  },
];
