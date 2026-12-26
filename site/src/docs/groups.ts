import { type ComponentName, catalogue, groups } from "@openlinkos/livery-spec";
import { useLooks } from "../looks.ts";
import { groupNames, titlesOfDocuments } from "./chinese.ts";

type Group = keyof typeof groups;
export const componentNames = Object.keys(catalogue).sort() as ComponentName[];

/** The components of each group, in the order of the catalogue. */
export const grouped = (Object.keys(groups) as Group[]).map((group) => ({
  group,
  names: componentNames.filter((name) => catalogue[name].group === group),
}));

/** What a group is called in the language of the page. */
export function useGroupName(): (group: Group) => string {
  const { language } = useLooks().place.view;
  return (group) => (language === "zh-CN" ? groupNames[group] : groups[group]);
}

/** What a document of the specification is called. The documents themselves are in English. */
export function useDocumentTitle(): (document: { id: string; title: string }) => string {
  const { language } = useLooks().place.view;
  return ({ id, title }) => (language === "zh-CN" ? (titlesOfDocuments[id] ?? title) : title);
}
