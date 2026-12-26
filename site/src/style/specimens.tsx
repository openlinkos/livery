import { Button, Icon, StatusBadge } from "@openlinkos/livery";
import { type IconName, iconNames } from "@openlinkos/livery-spec";
import { type CSSProperties, type ReactNode, use, useState } from "react";
import { copy, useWords } from "../words.ts";
import { rolesOf, useRoleNever, useRoleUse, variableOf } from "./roles.ts";
import "./specimens.css";
import { valueIn, valuesOf } from "./values.ts";

const ofRole = (role: string) => `var(${variableOf(role)})`;
/** For CSS variables, which the types of React do not know. */
const set = (values: Readonly<Record<string, string>>) => values as CSSProperties;

const words = copy(
  { light: "Light", dark: "Dark", never: "Never", play: "Play", contrast: "Contrast" },
  { light: "浅色", dark: "深色", never: "不用于", play: "播放", contrast: "对比度" },
);

/** The same thing in light and in dark, whatever the page is in. */
export function Both({ children }: { readonly children: ReactNode }) {
  const say = useWords(words);
  return (
    <div className="both">
      {(["light", "dark"] as const).map((mode) => (
        <section key={mode} className="both-one" data-mode={mode} aria-label={say[mode]}>
          {children}
        </section>
      ))}
    </div>
  );
}

interface LedgerProps {
  readonly style: string;
  readonly roles: readonly string[];
  /** What a role looks like when it is used. */
  readonly show: (role: string) => ReactNode;
  /** The words that a role must not be used for. */
  readonly withNever?: boolean;
  /** Its value, when it is not the same in light and in dark. */
  readonly inBoth?: boolean;
}

/** One line for each role: what it looks like, what it is for, and its value in the style. */
export function Ledger({ style, roles, show, withNever, inBoth }: LedgerProps) {
  const values = use(valuesOf(style));
  const useOf = useRoleUse();
  const neverOf = useRoleNever();
  const { never } = useWords(words);
  return (
    <ul className="ledger">
      {roles.map((role) => {
        const [light, dark] = [valueIn(values.light, role), valueIn(values.dark, role)];
        return (
          <li key={role}>
            <div className="ledger-show">{show(role)}</div>
            <div className="ledger-what">
              <code>{role}</code>
              <p>{useOf(role)}</p>
              {withNever && (
                <p className="ledger-never">
                  <span data-label="">{never}</span> {neverOf(role)}
                </p>
              )}
            </div>
            <div className="ledger-value">
              <code>{light}</code>
              {inBoth && dark !== light && <code>{dark}</code>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** A colour as it is in light and as it is in dark, each on the ground that it stands on. */
export const Chips = ({ role }: { readonly role: string }) => (
  <span className="chips">
    {(["light", "dark"] as const).map((mode) => (
      <span key={mode} className="chip" data-mode={mode}>
        {/\.(text|on-fill|inverse|foreground|axis)$|^color\.text|terminal\.(?!background|selection|cursor)/.test(
          role,
        ) && role !== "color.surface.inverse" ? (
          <b style={{ color: ofRole(role), background: groundOf(role) }}>Aa</b>
        ) : (
          <i style={{ background: ofRole(role) }} />
        )}
      </span>
    ))}
  </span>
);

/** What words of a colour are read on. */
function groundOf(role: string): string | undefined {
  if (role.endsWith(".on-fill")) return ofRole(role.replace("on-fill", "fill"));
  if (role === "color.text.inverse") return ofRole("color.surface.inverse");
  if (role.startsWith("color.terminal")) return ofRole("color.terminal.background");
  return undefined;
}

const board = {
  surfaces: rolesOf("color.surface."),
  words: rolesOf("color.text."),
  marks: ["color.primary.fill", "color.accent.fill", "color.focus", "color.border.control"],
  statuses: ["neutral", "info", "success", "warning", "danger"] as const,
  series: rolesOf("color.chart.series."),
  terminal: rolesOf("color.terminal.").filter((role) => !/ground|cursor|selection/.test(role)),
};

const says = copy(
  {
    words: ["Default", "Muted", "Subtle", "Disabled"],
    primary: "Main action",
    statuses: ["Paused", "Running", "Up", "Slow", "Down"],
  },
  {
    words: ["正文", "次要", "提示", "不可用"],
    primary: "主要操作",
    statuses: ["已暂停", "进行中", "正常", "偏慢", "宕机"],
  },
);

/** All colours of a style at once: its grounds, its words, its statuses, its charts. */
export function Palette() {
  const say = useWords(says);
  return (
    <Both>
      <div className="palette">
        <div className="palette-grounds">
          {board.surfaces.map((role) => (
            <span key={role} style={{ background: ofRole(role) }}>
              <code style={role.endsWith("inverse") ? { color: ofRole("color.text.inverse") } : {}}>
                {role.split(".").at(-1)}
              </code>
            </span>
          ))}
        </div>
        <div className="palette-words">
          {board.words.slice(0, 4).map((role, index) => (
            <span key={role} style={{ color: ofRole(role) }}>
              {say.words[index]}
            </span>
          ))}
        </div>
        <div className="palette-marks">
          {board.marks.map((role) => (
            <span key={role} style={{ background: ofRole(role) }} />
          ))}
        </div>
        <div className="palette-statuses">
          {board.statuses.map((status, index) => (
            <span
              key={status}
              style={{
                background: ofRole(`color.status.${status}.soft`),
                color: ofRole(`color.status.${status}.text`),
              }}
            >
              <i style={{ background: ofRole(`color.status.${status}.fill`) }} />
              {say.statuses[index]}
            </span>
          ))}
        </div>
        <div className="palette-row">
          {board.series.map((role) => (
            <i key={role} style={{ background: ofRole(role) }} />
          ))}
        </div>
        <div
          className="palette-row palette-terminal"
          style={{ background: ofRole("color.terminal.background") }}
        >
          {board.terminal.map((role) => (
            <i key={role} style={{ background: ofRole(role) }} />
          ))}
        </div>
      </div>
    </Both>
  );
}

const samples = copy<Readonly<Record<string, string>>>(
  {
    "text.title": "db-primary",
    "text.heading": "Response time",
    "text.body": "The disk is 91% full. At this rate it is full on Thursday.",
    "text.label": "Restart",
    "text.caption": "Checked 40 seconds ago",
    "text.figure": "1,284",
    "text.code": "sha256:9f2c41d7",
  },
  {
    "text.title": "db-primary",
    "text.heading": "响应时间",
    "text.body": "磁盘已用 91%，照这个速度，周四会写满。",
    "text.label": "重启",
    "text.caption": "40 秒前检查过",
    "text.figure": "1,284",
    "text.code": "sha256:9f2c41d7",
  },
);

/** The roles of type, largest first, each in words that it is used for. */
export function Letters({ style }: { readonly style: string }) {
  const { light } = use(valuesOf(style));
  const useOf = useRoleUse();
  const sample = useWords(samples);
  const part = (role: string, name: string) => valueIn(light, `${role}.${name}`);
  const pixels = (size: string) =>
    size.endsWith("rem") ? Number.parseFloat(size) * 16 : Number.parseFloat(size);
  const roles = ["figure", "title", "heading", "body", "label", "code", "caption"];
  return (
    <ul className="letters">
      {roles.map((name) => {
        const role = `text.${name}`;
        const size = pixels(part(role, "font-size"));
        const line = Math.round(size * Number.parseFloat(part(role, "line-height")) * 10) / 10;
        return (
          <li key={role}>
            <span className="letters-show" style={set({ font: fontOf(name) })}>
              {sample[role]}
            </span>
            <span className="letters-what">
              <code>{role}</code>
              {useOf(role)}
            </span>
            <code className="letters-size" dir="ltr">
              {`${size}/${line} · ${part(role, "font-weight")}`}
            </code>
          </li>
        );
      })}
    </ul>
  );
}
const fontOf = (name: string) => {
  const part = (one: string) => `var(--lv-text-${name}-${one})`;
  return `${part("font-weight")} ${part("font-size")} / ${part("line-height")} ${part("font-family")}`;
};

/** A length as a bar, at its own size. */
export const Length = ({ role }: { readonly role: string }) => (
  <span className="length" style={{ inlineSize: ofRole(role) }} />
);
export const Corner = ({ role }: { readonly role: string }) => (
  <span className="corner" style={{ borderStartStartRadius: ofRole(role) }} />
);
export const Shade = ({ role }: { readonly role: string }) => (
  <span className="shade" style={{ boxShadow: ofRole(role) }} />
);
export const Line = ({ role }: { readonly role: string }) => (
  <span className="line-of" style={{ blockSize: ofRole(role) }} />
);

/** Each duration and each curve as a run along the same way, side by side. */
export function Runs({ style }: { readonly style: string }) {
  const { light } = use(valuesOf(style));
  const { play } = useWords(words);
  const useOf = useRoleUse();
  const [round, setRound] = useState(0);
  const run = (role: string, how: Readonly<Record<string, string>>) => (
    <li key={role}>
      <div className="run-way" data-round={round % 2} style={set(how)}>
        <span />
      </div>
      <div className="ledger-what">
        <code>{role}</code>
        <p>{useOf(role)}</p>
      </div>
      <code className="ledger-value" dir="ltr">
        {valueIn(light, role)}
      </code>
    </li>
  );
  return (
    <div className="runs">
      <Button icon="play" onPress={() => setRound(round + 1)}>
        {play}
      </Button>
      <ul className="ledger">
        {["ease.enter", "ease.exit", "ease.move", "ease.spring"].map((role) =>
          run(role, { "--run-ease": ofRole(role), "--run-time": "900ms" }),
        )}
        {["fast", "normal", "slow", "glide", "count", "draw", "page"].map((name) =>
          run(`motion.${name}`, {
            "--run-ease": ofRole("ease.move"),
            "--run-time": ofRole(`motion.${name}`),
          }),
        )}
      </ul>
    </div>
  );
}

/** Every icon, with the word that the code uses for it. */
export const Icons = () => (
  <ul className="glyphs">
    {(iconNames as readonly IconName[]).map((name) => (
      <li key={name}>
        <Icon name={name} />
        <code>{name}</code>
      </li>
    ))}
  </ul>
);

const conditions = copy(
  { names: ["Paused", "Deploying", "Up", "Slow", "Down"] },
  { names: ["已暂停", "部署中", "正常", "偏慢", "宕机"] },
);

/** The five conditions as the badge says them. */
export function Conditions() {
  const { names } = useWords(conditions);
  return (
    <div className="conditions">
      {board.statuses.map((status, index) => (
        <StatusBadge key={status} status={status} label={names[index] ?? ""} />
      ))}
    </div>
  );
}
