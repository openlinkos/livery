import type { NavListProps } from "@openlinkos/livery";
import { hyphenate } from "@openlinkos/livery-spec";
import { specification } from "../documents.ts";
import { foundations } from "../foundations/names.ts";
import { useLooks } from "../looks.ts";
import { type Area, areaOf, type Route } from "../routes.ts";
import { neutral, styles } from "../styles.ts";
import { copy, parts, useWords } from "../words.ts";
import { grouped, useDocumentTitle, useGroupName } from "./groups.ts";
import { patterns } from "./patterns.ts";

const words = copy({ all: "Overview" }, { all: "概览" });

type Entry = NavListProps["items"][number];

/** The pages of one area of the site, for the list at the side and the menu of a narrow window. */
export function useNav(): (area: Area) => readonly Entry[] {
  const { all } = useWords(words);
  const names = useWords(parts);
  const groupName = useGroupName();
  const titleOf = useDocumentTitle();
  const { language } = useLooks().place.view;
  return (area) => {
    switch (area) {
      case "components":
        return [
          { id: "/components", label: all, href: "/components" },
          ...grouped.flatMap(({ group, names }) =>
            names.map((name) => {
              const href = `/components/${hyphenate(name)}`;
              return { id: href, label: name, href, group: groupName(group) };
            }),
          ),
        ];
      case "styles":
        return [
          { id: "/styles", label: all, href: "/styles" },
          ...[...styles, { name: neutral, title: names.neutral }].map(({ name, title }) => {
            const href = `/styles/${name}`;
            return { id: href, label: title, href };
          }),
        ];
      case "spec":
        return [
          ...specification.map((document) => {
            const href = document.id ? `/spec/${document.id}` : "/spec";
            return { id: href, label: document.id ? titleOf(document) : all, href };
          }),
        ];
      case "patterns":
        return [
          { id: "/patterns", label: all, href: "/patterns" },
          ...patterns.map(({ id, title }) => {
            const href = `/patterns/${id}`;
            return { id: href, label: title(language), href };
          }),
        ];
      case "foundations":
        return [
          { id: "/foundations", label: all, href: "/foundations" },
          ...foundations.map(({ href, title }) => ({ id: href, label: title(language), href })),
        ];
      case "start":
        return [
          { id: "/start", label: names.start, href: "/start" },
          { id: "/agents", label: names.agents, href: "/agents" },
          { id: "/changes", label: names.changes, href: "/changes" },
        ];
      case "examples":
        return [];
    }
  };
}

export const useNavOf = (route: Route): readonly Entry[] => {
  const nav = useNav();
  const area = areaOf(route);
  return area ? nav(area) : [];
};
