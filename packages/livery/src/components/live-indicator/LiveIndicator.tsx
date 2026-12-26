"use client";

import {
  type LiveIndicatorProps,
  liveIndicator,
  partAttributes,
  rootAttributes,
  withDefaults,
} from "@openlinkos/livery-spec/runtime";
import { useArrange, useMessages } from "../../foundation/index.ts";
import { Button } from "../button/Button.tsx";
import { Icon } from "../icon/Icon.tsx";
import { Time } from "../time/Time.tsx";

export function LiveIndicator(props: LiveIndicatorProps) {
  const { stale, busy, since, onRetry, ref } = withDefaults(liveIndicator, props);
  const message = useMessages(liveIndicator);
  const arrange = useArrange(liveIndicator);
  const [before, after] = message("since", { time: "\n" }).split("\n");
  return (
    <div {...rootAttributes(liveIndicator, { live: !stale && !busy, stale, busy })} ref={ref}>
      {arrange("root", {
        condition: (
          <div {...partAttributes(liveIndicator, "condition")} role="status">
            {arrange("condition", {
              mark: (
                <span {...partAttributes(liveIndicator, "mark")}>
                  <Icon name={busy ? "refresh" : stale ? "offline" : "success"} />
                </span>
              ),
              label: (
                <span {...partAttributes(liveIndicator, "label")}>
                  {message(busy ? "connecting" : stale ? "stale" : "live")}
                </span>
              ),
            })}
          </div>
        ),
        // Beside what is read out, because it goes on changing: “3 minutes ago”.
        time: stale && since && (
          <span {...partAttributes(liveIndicator, "time")}>
            {before}
            <Time at={since} />
            {after}
          </span>
        ),
        actions: stale && onRetry && <Again busy={busy} onPress={() => onRetry()} />,
      })}
    </div>
  );
}

interface AgainProps {
  readonly busy: boolean;
  readonly onPress: () => void;
}

function Again({ busy, onPress }: AgainProps) {
  const message = useMessages(liveIndicator);
  // It goes when the page is live again, which is what pressing it was for.
  return (
    <div {...partAttributes(liveIndicator, "actions")}>
      <Button emphasis="quiet" busy={busy} onPress={onPress}>
        {message("retry")}
      </Button>
    </div>
  );
}
