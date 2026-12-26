import {
  terminal as definition,
  partAttributes,
  partVariables,
  type TerminalMoment,
} from "@openlinkos/livery-spec/runtime";
import { type KeyboardEvent, useMemo } from "react";
import { useArrange, useMessages } from "../../foundation/index.ts";
import { Combobox } from "../combobox/Combobox.tsx";
import { IconButton } from "../icon-button/IconButton.tsx";
import { Select } from "../select/Select.tsx";
import { clock } from "./recording.ts";
import { FindButton, type Finding } from "./Tools.tsx";
import { type Player, speeds } from "./use-player.ts";

/** Marks that stand closer than this part of the bar are one line to the eye. */
const nearest = 0.008;

interface ControlsProps {
  readonly player: Player;
  readonly moments: readonly TerminalMoment[];
  /** How long the recording is, in its own seconds. */
  readonly end: number;
  readonly finding: Finding;
}

/** What plays a recording, stops it and goes to another place in it. */
export function Controls({ player, moments, end, finding }: ControlsProps) {
  const { at, played, length, playing, speed, setSpeed, play, toggle, seek, seekPlayed, skip } =
    player;
  const message = useMessages(definition);
  const arrange = useArrange(definition);
  const time = message("time", { at: clock(at, end), length: clock(end, end) });
  // The last that has begun. They stand in their order, but nobody is hurt when one does not.
  const current = moments.findLast(({ position }) => position <= at);
  const goTo = (id: string) => {
    const moment = moments.find((one) => one.id === id);
    if (!moment) return;
    seek(moment.position);
    // Whoever picks a command wants to see it.
    play();
  };
  const press = (event: KeyboardEvent<HTMLInputElement>) => {
    // The browser would move by a part of the whole, which says nothing.
    const isRightToLeft = getComputedStyle(event.currentTarget).direction === "rtl";
    const onwards = isRightToLeft ? "ArrowLeft" : "ArrowRight";
    if (event.key.startsWith("Arrow")) {
      skip(event.key === onwards || event.key === "ArrowUp" ? 1 : -1);
    } else if (event.key === "PageDown") {
      // Without a moment left, to the end.
      seek(moments.find(({ position }) => position > at)?.position ?? end);
    } else if (event.key === "PageUp") {
      seek(moments.findLast(({ position }) => position < at)?.position ?? 0);
    } else return;
    event.preventDefault();
  };
  return (
    <div {...partAttributes(definition, "player")}>
      {arrange("player", {
        play: (
          <IconButton
            icon={playing ? "pause" : "play"}
            label={message(playing ? "pause" : "play")}
            onPress={toggle}
          />
        ),
        bar: (
          <span {...partAttributes(definition, "bar")}>
            {arrange("bar", {
              seek: (
                <input
                  {...partAttributes(definition, "seek")}
                  type="range"
                  aria-label={message("position")}
                  aria-valuetext={time}
                  min={0}
                  max={length}
                  step="any"
                  value={played}
                  onChange={({ currentTarget }) => seekPlayed(currentTarget.valueAsNumber)}
                  onKeyDown={press}
                />
              ),
              moment: <Moments moments={moments} current={current} share={player.share} />,
            })}
          </span>
        ),
        time: <span {...partAttributes(definition, "time")}>{time}</span>,
        moments: moments.length > 0 && (
          <span {...partAttributes(definition, "moments")}>
            <GoTo moments={moments} current={current} end={end} onPick={goTo} />
          </span>
        ),
        speed: <Speed speed={speed} onPick={setSpeed} />,
        find: !finding.isOpen && <FindButton finding={finding} />,
      })}
    </div>
  );
}

/** The marks on the bar. */
function Moments({
  moments,
  current,
  share,
}: Pick<ControlsProps, "moments"> & {
  readonly current: TerminalMoment | undefined;
  readonly share: Player["share"];
}) {
  const places = useMemo(
    () => moments.map((moment) => ({ moment, share: share(moment.position) })),
    [moments, share],
  );
  let last = Number.NEGATIVE_INFINITY;
  return places.map(({ moment, share }) => {
    const isCurrent = moment === current;
    if (!isCurrent && share - last < nearest) return null;
    last = share;
    return (
      <span
        key={moment.id}
        {...partAttributes(definition, "moment", { current: isCurrent })}
        style={partVariables(definition, { share })}
      />
    );
  });
}

function GoTo({
  moments,
  current,
  end,
  onPick,
}: Pick<ControlsProps, "moments" | "end"> & {
  readonly current: TerminalMoment | undefined;
  readonly onPick: (id: string) => void;
}) {
  const message = useMessages(definition);
  const items = useMemo(
    () =>
      moments.map(({ id, label, position }) => {
        const time = clock(position, end);
        return { id, label, ...(time !== label && { description: time }) };
      }),
    [moments, end],
  );
  return (
    <Combobox
      items={items}
      value={current?.id ?? null}
      label={message("goTo")}
      placeholder={message("goTo")}
      onValueChange={onPick}
    />
  );
}

function Speed({
  speed,
  onPick,
}: {
  readonly speed: number;
  readonly onPick: (speed: number) => void;
}) {
  const message = useMessages(definition);
  const items = speeds.map((one) => ({ id: String(one), label: message("times", { speed: one }) }));
  return (
    <Select
      items={items}
      value={String(speed)}
      label={message("speed")}
      onValueChange={(id) => onPick(Number(id))}
    />
  );
}
