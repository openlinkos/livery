import { Diff } from "@openlinkos/livery";
import type { Example } from "../example.ts";

const environment = Array.from({ length: 24 }, (_, index) => `      OPTION_${index}: "${index}"`);
const compose = (image: string, more: readonly string[] = []) =>
  [
    "services:",
    "  api:",
    `    image: registry.example.com/api:${image}`,
    "    restart: unless-stopped",
    ...more,
    "    environment:",
    ...environment,
    image === "2.3" ? "      LOG_LEVEL: debug" : "      LOG_LEVEL: info",
    "",
    "volumes:",
    "  data:",
    "",
  ].join("\n");

const limits = `diff --git a/server/limits.ts b/server/limits.ts
index 5d1f3a0..c08b2e7 100644
--- a/server/limits.ts
+++ b/server/limits.ts
@@ -12,7 +12,8 @@ import { teams } from "./teams.ts";
 export interface Limits {
   readonly machines: number;
   readonly people: number;
-  readonly retention: 30;
+  /** In days. */
+  readonly retention: number;
 }

 const free: Limits = { machines: 5, people: 3, retention: 30 };
@@ -61,6 +62,6 @@ export function limitsOf(team: Team): Limits {
   const plan = teams.planOf(team);
   if (plan === "free") return free;
   return {
-    machines: 500,
+    machines: plan === "team" ? 500 : 5000,
     people: Number.POSITIVE_INFINITY,
     retention: 365,
@@ -90,2 +91,2 @@ export function isOver(team: Team, limits: Limits) {
   return used(team) > limits.machines;
-}
\\ No newline at end of file
+}
`;
const removed = `diff --git a/notes.txt b/notes.txt
deleted file mode 100644
--- a/notes.txt
+++ /dev/null
@@ -1,2 +0,0 @@
-Ask the depot in Lyon about the scanners.
-Move the old backups.
`;

export const examples: readonly Example[] = [
  {
    title: "A changed file",
    Show: () => (
      <Diff
        title="compose.yml"
        before={compose("2.3")}
        after={compose("2.4", ["    deploy:", "      replicas: 3"])}
      />
    ),
  },
  {
    title: "A change that came as a patch",
    Show: () => <Diff title="server/limits.ts" patch={limits} />,
  },
  {
    title: "A removed file",
    Show: () => <Diff title="notes.txt" patch={removed} />,
  },
  {
    title: "A patch that was cut off",
    Show: () => <Diff title="server/limits.ts" patch={limits.slice(0, 260)} />,
  },
  {
    title: "A new text without a title",
    Show: () => <Diff before="" after={"retention = 30\n\ncompress = true\n"} />,
  },
  {
    title: "Nothing changed",
    Show: () => <Diff title="agent.toml" before="region = fra1" after="region = fra1" />,
  },
  {
    title: "More lines than fit",
    Show: () => (
      <Diff
        title="hosts"
        before=""
        after={Array.from({ length: 120 }, (_, index) => `10.0.1.${index} web-${index}`).join("\n")}
      />
    ),
  },
  {
    title: "Long words and Chinese",
    Show: () => (
      <Diff
        title="Wiederherstellungsschlüsselverwaltung/数据库主节点.conf"
        before={
          "# 主节点的备份与恢复策略\nhost = db-primary-eu-central-1a-replacement-1.internal.example.com\n保留时间 = 30 天\n"
        }
        after={
          "# 主节点的备份与恢复策略\nhost = db-primary-eu-central-1a-replacement-2.internal.example.com\n保留时间 = 90 天\n"
        }
      />
    ),
  },
];
