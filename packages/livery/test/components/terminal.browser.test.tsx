import "@openlinkos/livery/base.css";
import { LiveryProvider, Terminal } from "@openlinkos/livery";
import { suites } from "@openlinkos/livery-conformance";
import { type ComponentProps, useEffect, useRef } from "react";
import { meddled, noticesFlaws, spoiled, withProps } from "../flaws.tsx";

type Props = Readonly<Record<string, unknown>>;
type Write = (data: string | Uint8Array) => Promise<void> | Promise<undefined>;

const part = (root: HTMLElement, name: string) =>
  root.querySelector<HTMLElement>(`[data-livery="terminal.${name}"]`);

/** Changes the look of an element, and only once, because a change is noticed again. */
const restyle = (selector: string, property: string, value: string) =>
  spoiled("Terminal", (root) => {
    for (const { style } of root.querySelectorAll<HTMLElement>(selector)) {
      if (style.getPropertyValue(property) !== value) style.setProperty(property, value);
    }
  });

/** Keeps an event from the terminal. */
const without = (type: string, isMeant: (event: KeyboardEvent) => boolean = () => true) =>
  meddled("Terminal", (root) => {
    const stop = (event: Event) => {
      if (isMeant(event as KeyboardEvent)) event.stopPropagation();
    };
    root.addEventListener(type, stop, { capture: true });
  });

/** Presses a button for a person who has pressed a key, or another button. */
const pressed = (root: HTMLElement, label: string) =>
  [...root.querySelectorAll("button")].find((one) => one.ariaLabel === label)?.click();

/** Begins again whenever the project renders. */
function Forgetful(props: Props) {
  const render = useRef(0);
  render.current += 1;
  return (
    <Terminal key={render.current} {...(props as unknown as ComponentProps<typeof Terminal>)} />
  );
}

const takesPlace = () => void document.createElement("canvas").getContext("webgl2");

/** Takes a place on the graphics card for itself. */
function Greedy(props: Props) {
  useEffect(takesPlace, []);
  return <Terminal {...(props as unknown as ComponentProps<typeof Terminal>)} />;
}

/** Leaves a place on the graphics card taken when it goes. */
function Forgotten(props: Props) {
  useEffect(() => takesPlace, []);
  return <Terminal {...(props as unknown as ComponentProps<typeof Terminal>)} />;
}

noticesFlaws(suites.terminal, {
  semantics: {
    "it interrupts what is being read": {
      component: spoiled("Terminal", (root) => {
        const live = root.querySelector('[aria-live="polite"]');
        live?.setAttribute("aria-live", "assertive");
      }),
      because: "how it is read out",
    },
    "it does not say how to leave": {
      component: spoiled("Terminal", (root) => {
        const input = part(root, "input");
        if (input?.hasAttribute("aria-describedby")) input.removeAttribute("aria-describedby");
      }),
      because: "accessible description",
    },
  },
  output: {
    "it begins again at each render": {
      component: Forgetful,
      because: "calls after another render",
    },
    "it gives a size that is not its own": {
      component: withProps("Terminal", ({ output }) => ({
        output: (write: Write) =>
          (output as (write: Write, size: () => object) => void)(write, () => ({
            columns: 80,
            rows: 24,
          })),
      })),
      because: "the size that output can ask for",
    },
    "it does not end": {
      component: withProps("Terminal", ({ output }) => ({
        output: (write: Write, size: unknown) => {
          (output as (write: Write, size: unknown) => void)(write, size);
        },
      })),
      because: "the last call",
    },
    "it breaks letters that come in two pieces": {
      component: withProps("Terminal", ({ output }) => ({
        output: (write: Write, size: unknown) =>
          (output as (write: Write, size: unknown) => void)(
            (data) => write(typeof data === "string" ? data : new TextDecoder().decode(data)),
            size,
          ),
      })),
      because: "what is written",
    },
  },
  ending: {
    "what comes late goes on": {
      component: withProps("Terminal", ({ output }) => ({
        output: (write: Write, size: unknown) => {
          (output as (write: Write, size: unknown) => void)(write, size);
        },
      })),
      because: "what is ended",
    },
  },
  typing: {
    "one can type although nobody listens": {
      component: withProps("Terminal", () => ({ readOnly: false, busy: false, error: undefined })),
      because: "readonly",
    },
    "Enter gives a new line": {
      component: withProps("Terminal", ({ onInput }) => ({
        onInput: (data: string) => (onInput as (data: string) => void)(data.replace("\r", "\n")),
      })),
      because: "what the keys give",
    },
  },
  leaving: {
    "there is no way out": {
      component: meddled("Terminal", (root) => {
        root.addEventListener("keydown", (event) => event.key === "Tab" && event.preventDefault());
      }),
      because: "after Escape and Tab",
    },
    "the focus cannot be seen": {
      component: restyle('[data-livery="terminal.screen"]', "outline-style", "none"),
      because: "the line around the screen",
    },
  },
  reading: {
    "the keys do nothing": {
      component: without("keydown", ({ key }) => key === "Home"),
      because: "after Home",
    },
    "one cannot take everything": {
      component: without("keydown", ({ key }) => key === "a"),
      because: "what is copied",
    },
  },
  size: {
    "it tells its size once": {
      component: function Flawed(props: Props) {
        const told = useRef(false);
        const onResize = (size: unknown) => {
          if (!told.current) (props.onResize as ((size: unknown) => void) | undefined)?.(size);
          told.current = true;
        };
        return (
          <Terminal
            {...(props as unknown as ComponentProps<typeof Terminal>)}
            {...({ onResize } as object)}
          />
        );
      },
      because: "columns",
    },
    "its lines go on outside": {
      component: restyle(".xterm", "translate", "60px"),
      because: "the end of the lines at first",
    },
  },
  policy: {
    "it adds a style sheet": {
      component: meddled("Terminal", (root) => {
        root.append(document.createElement("style"));
      }),
      because: "styles written",
    },
    "it writes the attribute": {
      component: meddled("Terminal", (root) => root.setAttribute("style", "color: red")),
      because: "styles written",
    },
    "nothing is seen without a graphics card": {
      component: restyle(".xterm-rows", "opacity", "0"),
      because: "something to see",
    },
  },
  card: {
    "it takes two places": { component: Greedy, because: "places while it is there" },
    "it keeps its place": { component: Forgotten, because: "places after it has gone" },
  },
  colours: {
    "it has a red of its own": {
      component: restyle(".xterm-fg-1", "color", "rgb(255, 0, 0)"),
      because: "the red of a program",
    },
    "it has a font of its own": {
      component: restyle(".xterm-rows", "font-family", "serif"),
      because: "the font",
    },
  },
  finding: {
    "the marks lie beside the words": {
      component: restyle('[data-livery="terminal.match"]', "margin-left", "12px"),
      because: "where the mark lies",
    },
    "it takes room from the screen": {
      component: spoiled("Terminal", (root) => {
        const height = part(root, "find") ? "120px" : "";
        const tools = part(root, "tools");
        if (tools && tools.style.height !== height) tools.style.height = height;
        if (tools && tools.style.flexShrink !== "0") tools.style.flexShrink = "0";
        if (root.style.height !== "400px") root.style.height = "400px";
        const screen = part(root, "screen");
        if (screen && screen.style.flex !== "1 1 0px") screen.style.flex = "1 1 0px";
        if (screen && screen.style.blockSize !== "0px") screen.style.blockSize = "0px";
      }),
      because: "sizes that are told because of it",
    },
    "the focus is nowhere afterwards": {
      component: meddled("Terminal", (root) => {
        root.addEventListener("focusin", ({ target }) => {
          const isBack = part(root, "tools")?.dataset.was === "finding";
          if (isBack && target === part(root, "input")) (target as HTMLElement).blur();
          const tools = part(root, "find")?.parentElement;
          if (tools) tools.dataset.was = "finding";
        });
      }),
      because: "the focus after Escape",
    },
    "the keys do not open it": {
      component: without("keydown", ({ key }) => key === "F" || key === "f"),
      because: 'no part "find"',
    },
    "it goes on where it should go back": {
      component: meddled("Terminal", (root) => {
        const turn = (event: KeyboardEvent) => {
          if (event.key !== "Enter") return;
          event.stopPropagation();
          pressed(root, "Next match");
        };
        root.addEventListener("keydown", turn, { capture: true });
      }),
      because: "after Enter",
    },
  },
  "finding broken lines": {
    "it finds only what is in one row": {
      component: withProps("Terminal", ({ output }) => ({
        output: (write: Write, size: unknown) =>
          (output as (write: Write, size: unknown) => void)(
            (data) => write(String(data).replace("jkl", "\r\njkl")),
            size,
          ),
      })),
      because: "what is said of the words",
    },
    "it marks one piece": {
      component: spoiled("Terminal", (root) => {
        const [, second] = root.querySelectorAll('[data-livery="terminal.match"]');
        if (second?.hasAttribute("data-highlighted")) second.removeAttribute("data-highlighted");
      }),
      because: "the pieces that are marked",
    },
  },
  links: {
    "it takes the full stop for a part of the address": {
      component: spoiled("Terminal", (root) => {
        for (const link of root.querySelectorAll('[title$="(b)"]')) {
          link.setAttribute("title", `${link.getAttribute("title")}).`);
        }
      }),
      because: "the address in plain text",
    },
    "it hides where a link leads": {
      component: spoiled("Terminal", (root) => {
        for (const link of root.querySelectorAll("[title]")) link.removeAttribute("title");
      }),
      because: "the address under the pointer",
    },
    "it does not open": {
      component: without("mouseup"),
      because: "what is opened",
    },
  },
  handle: {
    "it cannot be given the focus": {
      component: meddled("Terminal", (root) => {
        root.focus = () => {};
      }),
      because: "the focus that was asked for before the start",
    },
    "one can paste where nobody can type": {
      component: withProps("Terminal", () => ({ readOnly: false })),
      because: "what is pasted while nobody can type",
    },
  },
  person: {
    "it follows the style alone": {
      component: function Flawed(props: Props) {
        return (
          <LiveryProvider>
            <Terminal {...(props as unknown as ComponentProps<typeof Terminal>)} />
          </LiveryProvider>
        );
      },
      because: "the look for this person",
    },
    "the letters stay as they are": {
      component: restyle('[data-livery="terminal.screen"]', "font-size", "13px"),
      because: "the look for this person",
    },
    "nothing is copied": {
      component: without("pointerdown"),
      because: "what is copied by selecting it",
    },
  },
  "given size": {
    "it has as many lines as there is room for": {
      component: withProps("Terminal", () => ({ fixedSize: undefined })),
      because: "what fits",
    },
    "the next size is lost": {
      component: withProps("Terminal", ({ output }) => ({
        output: (write: Write, size: unknown) =>
          (output as (write: Write, size: unknown) => void)(
            async (data) => (typeof data === "string" ? write(data) : undefined),
            size,
          ),
      })),
      because: "the next size",
    },
  },
  file: {
    "it does not say what is wrong": {
      component: withProps("Terminal", ({ recording }) => ({
        recording: String(recording).startsWith("{")
          ? recording
          : { columns: 1, rows: 1, events: [] },
      })),
      because: 'no part "problem"',
    },
    "it waits as long as the person did": {
      component: withProps("Terminal", () => ({ idleLimit: 1000 })),
      because: "five seconds of playing before the end",
    },
    "a mark without words has no name": {
      component: withProps("Terminal", () => ({
        moments: [
          { id: "0", position: 1, label: "list" },
          { id: "1", position: 3, label: "" },
        ],
      })),
      because: "name of a mark without words",
    },
    "it forgets the sizes": {
      component: withProps("Terminal", ({ recording }) => ({
        recording: String(recording)
          .split("\n")
          .map((line) => line.replace('"r"', '"i"'))
          .join("\n"),
      })),
      because: "60 columns after 40",
    },
  },
  position: {
    "it begins at the start": {
      component: withProps("Terminal", () => ({ defaultPosition: undefined })),
      because: "what stands there at five seconds",
    },
    "it goes on without the project": {
      component: withProps("Terminal", ({ position, defaultPosition }) => ({
        position: undefined,
        defaultPosition: defaultPosition ?? position,
      })),
      because: "after another position",
    },
    "it says nothing": {
      component: withProps("Terminal", () => ({ onPositionChange: undefined })),
      because: "what is told at the end",
    },
  },
  moments: {
    "none of them is marked": {
      component: spoiled("Terminal", (root) => {
        for (const mark of root.querySelectorAll('[data-livery="terminal.moment"][data-current]')) {
          mark.removeAttribute("data-current");
        }
      }),
      because: "the one that is played then",
    },
    "they stand where they were recorded and not where they are played": {
      component: withProps("Terminal", () => ({ idleLimit: undefined })),
      because: "where the first mark is on the bar",
    },
  },
  recording: {
    "it goes back to the start at each render": {
      component: Forgetful,
      because: "the place after another render",
    },
    "one cannot stop it": {
      component: meddled("Terminal", (root) => {
        root.addEventListener(
          "click",
          (event) => {
            const button = (event.target as Element).closest("button");
            if (button?.getAttribute("aria-label") === "Pause") event.stopPropagation();
          },
          { capture: true },
        );
      }),
      because: "the place after Pause",
    },
  },
  "wide recording": {
    "nobody can read it": {
      component: restyle(".xterm", "scale", "0.3"),
      because: "width of a letter",
    },
    "the end of the lines is lost": {
      component: restyle('[data-livery="terminal.screen"]', "overflow", "clip"),
      because: "after Shift",
    },
  },
});
