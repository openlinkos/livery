import { CommandPalette, type CommandPaletteProps } from "@openlinkos/livery";
import { manifests } from "@openlinkos/livery-pages/manifest";
import { type ComponentName, components, hyphenate } from "@openlinkos/livery-spec";
import { useMemo } from "react";
import { summaries } from "../docs/chinese.ts";
import { useDocumentTitle } from "../docs/groups.ts";
import { patterns } from "../docs/patterns.ts";
import { specification } from "../documents.ts";
import { foundations } from "../foundations/names.ts";
import { useScreenName } from "../gallery/names.ts";
import { useLooks } from "../looks.ts";
import { styles } from "../styles.ts";
import { copy, parts, useWords } from "../words.ts";

const words = copy(
  { hint: "Find a component, a pattern or a screen" },
  { hint: "查找组件、模式或页面" },
);

interface FinderProps extends Pick<CommandPaletteProps, "trigger"> {
  readonly open: boolean;
  readonly onOpen: (open: boolean) => void;
}

/** Leads to everything on the site by its name. */
export default function Finder({ trigger, open, onOpen }: FinderProps) {
  const { hint } = useWords(words);
  const names = useWords(parts);
  const { language } = useLooks().place.view;
  const nameOf = useScreenName();
  const titleOf = useDocumentTitle();
  const items = useMemo<CommandPaletteProps["items"]>(
    () => [
      ...(["start", "agents", "changes"] as const).map((name) => ({
        id: name,
        label: names[name],
        href: `/${name}`,
        group: names.start,
      })),
      ...foundations.map(({ id, title, line, href }) => ({
        id: `foundation-${id}`,
        label: title(language),
        description: line(language),
        href,
        group: names.foundations,
      })),
      ...patterns.map(({ id, title }) => ({
        id: `pattern-${id}`,
        label: title(language),
        href: `/patterns/${id}`,
        group: names.patterns,
      })),
      ...styles.map(({ name, title }) => ({
        id: `style-${name}`,
        label: title,
        href: `/styles/${name}`,
        group: names.styles,
      })),
      ...(Object.keys(components) as ComponentName[]).map((name) => ({
        id: `component-${name}`,
        label: name,
        description: language === "zh-CN" ? summaries[name] : components[name].summary,
        href: `/components/${hyphenate(name)}`,
        group: names.components,
      })),
      ...manifests.flatMap(({ name, screens }) =>
        screens.map((screen) => ({
          id: `screen-${screen.id}`,
          label: nameOf(screen).full,
          href: `/pages/${name}/${screen.id}`,
          group: names.examples,
        })),
      ),
      ...specification.map((document) => ({
        id: `spec-${document.id}`,
        label: titleOf(document),
        href: document.id ? `/spec/${document.id}` : "/spec",
        group: names.spec,
      })),
    ],
    [language],
  );
  return (
    <CommandPalette
      {...(trigger !== undefined && { trigger })}
      placeholder={hint}
      items={items}
      open={open}
      onOpenChange={onOpen}
    />
  );
}
