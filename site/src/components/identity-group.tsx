import { IdentityGroup } from "@openlinkos/livery";
import type { Example } from "../example.ts";
import ada from "./identity-ada.svg?no-inline";

const people = [
  { id: "ada", label: "Ada Lin", picture: ada },
  { id: "grace", label: "Grace Hopper" },
  { id: "deploy", label: "deploy-bot", kind: "agent" },
  { id: "chen", label: "周晓雨" },
  { id: "mary", label: "Mary Ellis" },
  { id: "ken", label: "Ken Mori" },
  { id: "radia", label: "Radia Klein" },
] as const;

export const examples: readonly Example[] = [
  {
    title: "One, five, seven, and more than were loaded",
    Show: () => (
      <>
        <IdentityGroup label="People with access" items={people.slice(0, 1)} />
        <IdentityGroup label="People with access" items={people.slice(0, 5)} />
        <IdentityGroup label="People with access" items={people} />
        <IdentityGroup label="People with access" items={people} count={1248} />
      </>
    ),
  },
  { title: "Nobody", Show: () => <IdentityGroup items={[]} /> },
  {
    title: "Things",
    Show: () => (
      <IdentityGroup
        label="Runs on"
        items={[
          { id: "1", label: "db-primary", kind: "machine" },
          { id: "2", label: "eu-central", kind: "thing", icon: "cluster" },
          { id: "3", label: "orders", kind: "thing", icon: "database" },
        ]}
      />
    ),
  },
];
