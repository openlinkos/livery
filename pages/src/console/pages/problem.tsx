import { Button, Code, EmptyState, Link, Page } from "@openlinkos/livery";
import { useWords } from "../copy.ts";
import { problemWords } from "../words/problem.ts";

export interface ProblemPageProps {
  readonly problem: "not-found" | "no-access" | "failed";
  /** The number under which the failure was reported. */
  readonly report?: string;
  readonly onRetry?: () => void;
  /** Asks those who can open it. */
  readonly onAsk?: () => void;
}

/** Stands in the place of a page that cannot be shown. */
export function ProblemPage({ problem, report, onRetry, onAsk }: ProblemPageProps) {
  const words = useWords(problemWords);
  const overview = <Button href="/">{words.overview}</Button>;
  if (problem === "not-found") {
    return (
      <Page>
        <EmptyState
          reason="not-found"
          title={words.missing}
          description={words.missingText}
          actions={overview}
        />
      </Page>
    );
  }
  if (problem === "no-access") {
    return (
      <Page>
        <EmptyState
          reason="no-access"
          title={words.closed}
          description={words.closedText}
          actions={
            <>
              <Button intent="primary" onPress={onAsk}>
                {words.ask}
              </Button>
              {overview}
            </>
          }
        />
      </Page>
    );
  }
  return (
    <Page>
      <EmptyState
        reason="failed"
        title={words.failed}
        description={
          <>
            {words.failedText} {words.report}: <Code copy>{report ?? ""}</Code>
          </>
        }
        onRetry={onRetry}
        actions={
          <Link href="https://status.example.com" external>
            {words.status}
          </Link>
        }
      />
    </Page>
  );
}
