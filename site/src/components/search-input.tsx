import { Field, SearchInput } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

const machines = ["api-gateway", "db-primary", "db-replica", "网关-上海", "网关-北京"];

function Machines() {
  const [words, setWords] = useState("");
  const found = machines.filter((name) => name.includes(words.trim().toLowerCase()));
  return (
    <div>
      <SearchInput label="Search machines" value={words} onValueChange={setWords} />
      <p>{found.length > 0 ? found.join(", ") : `Nothing matches “${words}”.`}</p>
    </div>
  );
}

function Logs() {
  const [asked, setAsked] = useState("");
  return (
    <Field label="Search logs" help={asked ? `Asked for “${asked}”.` : "Press Enter to search."}>
      <SearchInput placeholder="Words, or a request ID" onValueCommit={setAsked} />
    </Field>
  );
}

export const examples: readonly Example[] = [
  { title: "Filters while one types", Show: Machines },
  { title: "Asks when Enter is pressed", Show: Logs },
  {
    title: "A key leads to it from anywhere",
    Show: () => <SearchInput label="Search everything" shortcut="mod+k" />,
  },
  {
    title: "With words in it, and not available",
    Show: () => (
      <>
        <SearchInput label="With words in it" defaultValue="db-primary" />
        <SearchInput label="Not available" disabled />
      </>
    ),
  },
];
