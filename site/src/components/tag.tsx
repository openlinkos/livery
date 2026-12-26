import { Button, Tag } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

const all = ["production", "eu-central", "customer-facing", "数据库"];

function Removable() {
  const [tags, setTags] = useState(all);
  return (
    <>
      {tags.map((label) => (
        <Tag
          key={label}
          label={label}
          onRemove={() => setTags(tags.filter((other) => other !== label))}
        />
      ))}
      <Button emphasis="quiet" onPress={() => setTags(all)} disabled={tags.length === all.length}>
        Put all back
      </Button>
    </>
  );
}

export const examples: readonly Example[] = [
  {
    title: "Only to read",
    Show: () => (
      <>
        {all.map((label) => (
          <Tag key={label} label={label} />
        ))}
      </>
    ),
  },
  { title: "Can be taken off. The focus goes on to the next one", Show: Removable },
  {
    title: "Long words",
    Show: () => (
      <Tag
        label="Wiederherstellungsschlüsselverwaltung-db-primary-eu-central-1a.internal.example.com-customer-facing-production"
        onRemove={() => {}}
      />
    ),
  },
];
