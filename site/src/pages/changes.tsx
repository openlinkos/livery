import { build } from "virtual:build";
import { Code, FactList, Link, Section, Timeline } from "@openlinkos/livery";
import { useWritten } from "../frame/Stamp.tsx";
import { Doc } from "../parts/Doc.tsx";
import type { PageProps } from "../routes.ts";
import { copy, parts, useWords } from "../words.ts";

const words = copy(
  {
    description: "What this device is showing. Every push to the main branch is a new version.",
    version: "This version",
    commit: "Commit",
    at: "Committed",
    since: (sha: string) => `Since ${sha}, the version before`,
    alone: "The version before is not known, so there is nothing to compare this one with.",
    same: "Nothing. The same commit was built again.",
    code: "The changes on GitHub",
  },
  {
    description: "这台设备正在显示的版本。主分支每次推送都会生成一个新版本。",
    version: "当前版本",
    commit: "提交",
    at: "提交时间",
    since: (sha: string) => `比上一个版本 ${sha} 多了`,
    alone: "不知道上一个版本是哪个，没有可以比较的。",
    same: "没有改动，是同一个提交重新构建的。",
    code: "在 GitHub 上看改动",
  },
);

const repository = "https://github.com/openlinkos/livery";

/** Which version of the site this is, and what is new in it. */
export default function ChangesPage(_: PageProps) {
  const time = useWritten(build.at);
  const { description, version, commit, at, since, alone, same, code } = useWords(words);
  const { changes: title } = useWords(parts);
  const { sha, previous, changes = [] } = build;
  const address = previous ? `compare/${previous}...${sha}` : `commit/${sha}`;
  return (
    <Doc title={title} description={description}>
      <Section
        title={version}
        actions={
          <Link href={`${repository}/${address}`} external>
            {code}
          </Link>
        }
      >
        <FactList
          items={[
            { id: "commit", label: commit, value: <Code>{sha}</Code> },
            { id: "at", label: at, value: time },
          ]}
        />
      </Section>
      {previous ? (
        <Section title={since(previous)}>
          {changes.length > 0 ? (
            <Timeline
              items={changes.map(({ sha, at, subject }) => ({ id: sha, at, label: subject }))}
            />
          ) : (
            same
          )}
        </Section>
      ) : (
        <p>{alone}</p>
      )}
    </Doc>
  );
}
