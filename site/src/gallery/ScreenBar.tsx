import { Button, IconButton } from "@openlinkos/livery";
import type { Screen } from "@openlinkos/livery-pages/manifest";
import { useState } from "react";
import "./screen-bar.css";
import { Mark } from "../brand/Mark.tsx";
import { LooksControl } from "../frame/LooksControl.tsx";
import { StyleSwitch } from "../frame/StyleSwitch.tsx";
import { useLooks } from "../looks.ts";
import { copy, useWords } from "../words.ts";
import { nameOfScreen } from "./names.ts";

const words = copy(
  {
    bar: "About this screen",
    all: "All screens",
    before: "Previous screen",
    after: "Next screen",
    hide: "Hide this bar",
    show: "Show the bar of Livery",
  },
  {
    bar: "关于这个界面",
    all: "全部界面",
    before: "上一屏",
    after: "下一屏",
    hide: "收起这一条",
    show: "显示 Livery 的工具条",
  },
);

interface ScreenBarProps {
  readonly screens: readonly Screen[];
  readonly index: number;
  readonly to: (screen: Screen) => string;
  readonly back: string;
}

/** The one thing of the site on a screen that fills the window: the way back, and what it wears. */
export function ScreenBar({ screens, index, to, back }: ScreenBarProps) {
  const { place } = useLooks();
  const say = useWords(words);
  const [isHidden, setHidden] = useState(false);
  const screen = screens[index];
  const [before, after] = [screens[index - 1], screens[index + 1]];
  if (!screen) return null;
  if (isHidden) {
    return (
      <button
        type="button"
        className="screen-bar screen-bar-small"
        aria-label={say.show}
        onClick={() => setHidden(false)}
      >
        <Mark />
      </button>
    );
  }
  return (
    <nav className="screen-bar" aria-label={say.bar}>
      <span className="screen-all">
        <Button icon="back" href={back} emphasis="quiet">
          {say.all}
        </Button>
      </span>
      <span className="screen-way">
        <Way icon="chevron-start" label={say.before} {...(before && { href: to(before) })} />
        <span className="screen-name">{nameOfScreen(screen, place.view.language).full}</span>
        <Way icon="chevron-end" label={say.after} {...(after && { href: to(after) })} />
      </span>
      <StyleSwitch />
      <LooksControl />
      <span className="screen-hide">
        <IconButton
          icon="close"
          label={say.hide}
          emphasis="quiet"
          onPress={() => setHidden(true)}
        />
      </span>
    </nav>
  );
}

interface WayProps {
  readonly icon: "chevron-start" | "chevron-end";
  readonly label: string;
  /** Left out at the ends of the list. */
  readonly href?: string;
}

const Way = ({ icon, label, href }: WayProps) => (
  <IconButton
    icon={icon}
    label={label}
    emphasis="quiet"
    {...(href ? { href } : { disabled: true })}
  />
);
