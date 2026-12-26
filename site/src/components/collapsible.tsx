import { Code, Collapsible, FactList, Field, TextInput } from "@openlinkos/livery";
import type { Example } from "../example.ts";

export const examples: readonly Example[] = [
  {
    title: "Closed",
    Show: () => (
      <Collapsible label="Last request">
        <FactList items={[{ id: "status", label: "Status", value: "502" }]} />
      </Collapsible>
    ),
  },
  {
    title: "Open, with a field",
    Show: () => (
      <Collapsible label="Advanced settings" defaultOpen>
        <Field label="Port" help="Leave it empty for 8080.">
          <TextInput />
        </Field>
      </Collapsible>
    ),
  },
  {
    title: "Open",
    Show: () => (
      <Collapsible label="Full error message" defaultOpen>
        <Code>ECONNREFUSED 10.0.0.4:5432</Code>
      </Collapsible>
    ),
  },
  {
    title: "Several, one in the other",
    Show: () => (
      <Collapsible label="Machine" defaultOpen>
        <FactList items={[{ id: "address", label: "Address", value: "10.0.0.4" }]} />
        <Collapsible label="Network">
          <FactList items={[{ id: "gateway", label: "Gateway", value: "10.0.0.1" }]} />
        </Collapsible>
      </Collapsible>
    ),
  },
  {
    title: "Long words, and Chinese",
    Show: () => (
      <Collapsible label="Wiederherstellungsschlüsselverwaltung db-primary-eu-central-1a.internal.example.com 的高级设置">
        每天凌晨两点备份，保留三十天。
      </Collapsible>
    ),
  },
];
