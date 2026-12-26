import { type ComponentType, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type Islands, islands } from "../islands/index.ts";

/** Styles in the markup are refused by the policy, and the fields that a library hides with them are not needed yet. */
const clean = (html: string) =>
  html.replace(/<input[^>]*aria-hidden="true"[^>]*>/g, "").replace(/ style="[^"]*"/g, "");

/** A part of a page that a person can operate. client.tsx takes it over. */
export function Island<Name extends keyof Islands>({
  name,
  props,
  inline,
}: {
  name: Name;
  props: Islands[Name];
  inline?: boolean;
}) {
  const html = clean(
    renderToStaticMarkup(createElement(islands[name] as ComponentType<object>, props)),
  );
  return createElement(inline ? "span" : "div", {
    "data-island": name,
    "data-props": JSON.stringify(props),
    dangerouslySetInnerHTML: { __html: html },
  });
}
