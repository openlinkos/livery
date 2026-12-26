import { Button, Tabs } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";
import { Block, Room } from "../room.tsx";

const views = [
  { id: "request", label: "Request", children: <Block>GET /health</Block> },
  { id: "response", label: "Response", children: <Block>200 OK, 142 ms</Block>, count: 1204 },
  { id: "headers", label: "Headers", children: <Block>None were sent.</Block>, count: 0 },
];

function Kept() {
  const [value, setValue] = useState("response");
  return (
    <>
      <Room>
        <Tabs label="Kept by the page" items={views} value={value} onValueChange={setValue} />
      </Room>
      <Button onPress={() => setValue("request")}>Show the request</Button>
      <output>Shown: {value}</output>
    </>
  );
}

export const examples: readonly Example[] = [
  {
    title: "Views in one place",
    Show: () => (
      <Room>
        <Tabs label="Example" items={views} />
      </Room>
    ),
  },
  { title: "The page keeps which one is shown", Show: Kept },
  {
    title: "Pages with addresses",
    Show: () => (
      <Room>
        <Tabs
          label="api-gateway"
          value="tabs"
          items={[
            { id: "tabs", label: "Tabs", href: "/components/tabs" },
            { id: "nav-list", label: "NavList", href: "/components/nav-list", count: 4 },
            { id: "breadcrumb", label: "Breadcrumb", href: "/components/breadcrumb" },
          ]}
        />
      </Room>
    ),
  },
  {
    title: "Long words in little room, and Chinese",
    Show: () => (
      <Room tight>
        <Tabs
          label="In little room"
          items={[
            { id: "one", label: "概览", children: "数据库主节点" },
            { id: "two", label: "Wiederherstellungsschlüsselverwaltung-Produktion", count: 12 },
            { id: "three", label: "告警", count: 3 },
            { id: "four", label: "审计日志" },
          ]}
        />
      </Room>
    ),
  },
];
