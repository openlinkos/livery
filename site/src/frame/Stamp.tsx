import { build } from "virtual:build";
import { Button, Code, Inline, Link } from "@openlinkos/livery";
import { useEffect, useState } from "react";
import { useAlive } from "../delivery/alive.ts";
import { useLooks } from "../looks.ts";
import { copy, useWords } from "../words.ts";

const words = copy(
  {
    changed: (count: number, since: string) =>
      `${count === 1 ? "1 change" : `${count} changes`} since ${since}`,
    about: "About this version",
    dirty: "with changes that are not committed",
    newer: "Load the newer version",
  },
  {
    changed: (count: number, since: string) => `比 ${since} 多 ${count} 处改动`,
    about: "关于这个版本",
    dirty: "含未提交的改动",
    newer: "载入新版本",
  },
);

/**
 * A moment in the zone of the reader, whatever zone the page around it is in. The HTML does not know
 * that zone, and not every browser writes a date like the others, so it has the moment in UTC.
 */
export function useWritten(at: string): string {
  const { language } = useLooks().place.view;
  if (!useAlive()) return `${at.slice(0, 16).replace("T", " ")} UTC`;
  const format = { dateStyle: "medium", timeStyle: "short" } as const;
  return new Intl.DateTimeFormat(language, format).format(new Date(at));
}

/** Whether another version has been deployed since the page was loaded. */
function useNewer(): boolean {
  const [newer, setNewer] = useState(false);
  useEffect(() => {
    const ask = async () => {
      if (document.hidden) return;
      const answer = await fetch("/build.json", { cache: "no-store" }).catch(() => undefined);
      const type = answer?.headers.get("content-type");
      if (!answer?.ok || !type?.includes("json")) return;
      const { sha } = (await answer.json()) as { readonly sha: string };
      setNewer(sha !== build.sha);
    };
    // A phone keeps a page for days, and shows it again as it was.
    document.addEventListener("visibilitychange", ask);
    return () => document.removeEventListener("visibilitychange", ask);
  }, []);
  return newer;
}

/** Which version of the site this device is showing. */
export function Stamp() {
  const at = useWritten(build.at);
  const { changed, about, dirty, newer } = useWords(words);
  const isOld = useNewer();
  return (
    <div className="stamp">
      <Inline gap="close">
        <Code>{build.sha}</Code>
        <time dateTime={build.at}>{at}</time>
        {build.isDirty && <span>{dirty}</span>}
        <Link href="/changes">
          {build.previous ? changed(build.changes?.length ?? 0, build.previous) : about}
        </Link>
        {isOld && <Button onPress={() => location.reload()}>{newer}</Button>}
      </Inline>
    </div>
  );
}
