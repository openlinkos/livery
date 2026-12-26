import { Code } from "@openlinkos/livery";
import type { Example } from "../example.ts";

export const examples: readonly Example[] = [
  {
    title: "In a sentence",
    Show: () => (
      <p>
        The machine <Code>db-primary</Code> at <Code>10.0.0.4</Code> runs <Code>v2.14.0</Code>.{" "}
        {"上次部署的版本是 "}
        <Code>v2.13.7</Code>。
      </p>
    ),
  },
  {
    title: "With a button that copies it",
    Show: () => (
      <>
        <Code copy>10.0.0.4</Code>
        <Code copy>systemctl restart nginx</Code>
      </>
    ),
  },
  {
    title: "Longer than the line",
    Show: () => (
      <Code copy>
        registry.example.com/platform/api-gateway@sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08
      </Code>
    ),
  },
];
