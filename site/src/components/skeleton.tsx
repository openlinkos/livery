import { Button, Skeleton } from "@openlinkos/livery";
import { useEffect, useState } from "react";
import type { Example } from "../example.ts";

function Loading({ after }: { after: number }) {
  const [there, setThere] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setThere(true), after);
    return () => clearTimeout(timer);
  }, [after]);
  if (!there) return <Skeleton label="Notes" />;
  return (
    <p>
      This machine answers for api.example.com. It is restarted every Sunday at 02:00, and the
      person on duty gets a message when it does not come back within five minutes.
    </p>
  );
}

function Again() {
  const [round, setRound] = useState({ after: 100, count: 0 });
  const start = (after: number) => setRound(({ count }) => ({ after, count: count + 1 }));
  return (
    <>
      <Button onPress={() => start(100)}>A fast answer</Button>
      <Button onPress={() => start(2000)}>A slow answer</Button>
      <Loading key={round.count} after={round.after} />
    </>
  );
}

export const examples: readonly Example[] = [
  { title: "Text. A fast answer does not flicker", Show: Again },
  { title: "Lines", Show: () => <Skeleton label="Notes" /> },
  { title: "Rows", Show: () => <Skeleton shape="rows" label="Machines" /> },
  { title: "Cards", Show: () => <Skeleton shape="cards" label="Channels" /> },
  { title: "Fields", Show: () => <Skeleton shape="fields" label="Settings" /> },
  { title: "Block", Show: () => <Skeleton shape="block" label="Load of the last day" /> },
];
