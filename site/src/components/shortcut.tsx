import { Shortcut } from "@openlinkos/livery";
import type { Example } from "../example.ts";

const named = [
  "ctrl",
  "alt",
  "shift",
  "enter",
  "escape",
  "tab",
  "space",
  "backspace",
  "delete",
  "up",
  "down",
  "left",
  "right",
  "home",
  "end",
  "page-up",
  "page-down",
  "plus",
  "f5",
];

export const examples: readonly Example[] = [
  {
    title: "Pressed together",
    Show: () => (
      <>
        <Shortcut keys="mod+k" />
        <Shortcut keys="mod+shift+p" />
        <Shortcut keys="alt+enter" />
        <Shortcut keys="?" />
      </>
    ),
  },
  { title: "One after the other", Show: () => <Shortcut keys="g m" /> },
  {
    title: "In a sentence",
    Show: () => (
      <p>
        Press <Shortcut keys="mod+k" /> to find a machine. 按 <Shortcut keys="mod+k" /> 查找机器。
      </p>
    ),
  },
  {
    title: "Every key that has a name",
    Show: () => (
      <>
        {named.map((key) => (
          <Shortcut key={key} keys={key} />
        ))}
      </>
    ),
  },
];
