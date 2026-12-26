import { IconButton, Menu, Tree } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

const clusters = [
  { id: "eu", label: "Europe", icon: "location", count: 3 },
  { id: "eu-1", label: "eu-central", icon: "cluster", parent: "eu", count: 2 },
  { id: "db", label: "db-primary", icon: "machine", parent: "eu-1" },
  { id: "api", label: "api-gateway", icon: "machine", parent: "eu-1" },
  { id: "eu-2", label: "eu-west", icon: "cluster", parent: "eu", container: true, count: 0 },
  { id: "us", label: "United States", icon: "location", count: 1, disabled: true },
  { id: "us-1", label: "us-east", icon: "cluster", parent: "us" },
  { id: "spare", label: "spare-machine", icon: "machine" },
] as const;

function Loaded() {
  const [open, setOpen] = useState<readonly string[]>([]);
  const [files, setFiles] = useState<readonly string[]>();
  return (
    <Tree
      label="Folders"
      openItems={open}
      onOpenItemsChange={(ids) => {
        setOpen(ids);
        if (ids.includes("logs") && !files)
          setTimeout(() => setFiles(["2026-02", "2026-03"]), 1500);
      }}
      items={[
        { id: "logs", label: "logs", icon: "folder", container: true, busy: !files },
        ...(files ?? []).map(
          (name) => ({ id: name, label: name, icon: "folder", parent: "logs" }) as const,
        ),
        { id: "readme", label: "README.md", icon: "document" },
      ]}
    />
  );
}

const fleet = [
  { id: "eu", label: "Europe", icon: "location" },
  { id: "web", label: "web", icon: "cluster", parent: "eu" },
  { id: "web-1", label: "web-1", icon: "machine", parent: "web" },
  {
    id: "web-2",
    label: "web-2",
    icon: "machine",
    parent: "web",
    status: "info",
    statusLabel: "Terminal open",
  },
  {
    id: "db-1",
    label: "db-1",
    icon: "machine",
    parent: "eu",
    status: "warning",
    statusLabel: "Disk almost full",
  },
  { id: "us", label: "United States", icon: "location" },
  { id: "edge-1", label: "edge-1", icon: "machine", parent: "us" },
  { id: "edge-2", label: "edge-2", icon: "machine", parent: "us", disabled: true },
] as const;

function Favourites() {
  const [favourites, setFavourites] = useState<readonly string[]>(["web-1"]);
  return (
    <Tree
      label="Machines"
      defaultOpenItems={["eu", "web"]}
      defaultValue="web-2"
      items={fleet}
      itemActions={({ id, label, icon }) =>
        icon === "machine" ? (
          <IconButton
            icon="favorite"
            label={`${label} is a favourite`}
            toggle={favourites.includes(id) ? "on" : "off"}
            onPress={() =>
              setFavourites(
                favourites.includes(id)
                  ? favourites.filter((one) => one !== id)
                  : [...favourites, id],
              )
            }
          />
        ) : (
          <Menu
            trigger={<IconButton icon="more" label={`More for ${label}`} />}
            items={[
              { id: "rename", label: "Rename", icon: "edit", onPress: () => {} },
              { id: "add", label: "Add a machine", icon: "add", onPress: () => {} },
            ]}
          />
        )
      }
    />
  );
}

const names = ["数据库主节点", "Wiederherstellungsschlüsselverwaltung", "eu", "a", "b", "c", "d"];

const large = Array.from({ length: 2000 }, (_, index) => ({
  id: String(index),
  label: `machine-${String(index).padStart(4, "0")}`,
  ...(index % 100 === 0 ? {} : { parent: String(index - (index % 100)) }),
}));

export const examples: readonly Example[] = [
  {
    title: "Clusters. One region cannot be picked, one cluster is empty",
    Show: () => <Tree label="Clusters" items={clusters} defaultValue="db" />,
  },
  { title: "Favourites, menus for groups, and an open terminal", Show: Favourites },
  {
    title: "Several to choose. One cannot be chosen",
    Show: () => (
      <Tree
        label="Machines"
        selectable
        defaultSelected={["web-2", "edge-1"]}
        defaultOpenItems={["eu", "web", "us"]}
        items={fleet}
      />
    ),
  },
  { title: "Loaded when it is opened", Show: Loaded },
  {
    title: "While the entries at the top are loaded",
    Show: () => <Tree label="Folders" items={[]} busy />,
  },
  { title: "Nothing", Show: () => <Tree label="Folders" items={[]} /> },
  {
    title: "Deep, with long names",
    Show: () => (
      <Tree
        label="Folders"
        defaultOpenItems={names}
        items={names.map((name, index) => ({
          id: name,
          label: index % 2 ? name : `${name} backup-db-primary-eu-central-1a.internal.example.com`,
          parent: names[index - 1] ?? "",
          icon: "folder" as const,
          count: 1200 * index,
        }))}
      />
    ),
  },
  {
    title: "2000 machines, 100 in a group",
    Show: () => <Tree label="Machines" items={large} selectable />,
  },
];
