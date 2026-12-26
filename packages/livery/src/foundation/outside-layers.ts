import { inDevelopment, report } from "./report.ts";

// What the rules of an older product are usually written for.
const elements = ["div", "p", "h2", "ul", "a", "button", "input"] as const;
const properties = [
  "margin-top",
  "padding-left",
  "border-top-width",
  "font-size",
  "color",
] as const;

/**
 * Tells the project when rules outside every cascade layer change what stands in Livery's. They win
 * whatever their selectors are, and the usual `* { margin: 0; padding: 0 }` takes the room out of
 * every component. own.css gives a look to elements that nobody sees. Here is asked who changed it.
 */
export function reportRulesOutsideLayers(): void {
  if (!inDevelopment) return;
  const probes = elements.map((name) => {
    const probe = document.createElement(name);
    probe.dataset.liveryProbe = "";
    probe.setAttribute("aria-hidden", "true");
    return probe;
  });
  document.body.append(...probes);
  const looks = probes.map((probe) => {
    const look = getComputedStyle(probe);
    return properties.map((property) => look.getPropertyValue(property));
  });
  for (const probe of probes) probe.remove();
  const wanted = ["1px", "1px", "1px", "7px", "rgba(0, 0, 0, 0)"];
  // Then the sheet is not there, or not yet.
  if (looks.every((look) => look.every((value, index) => value !== wanted[index]))) return;
  const changed = properties.flatMap((property, index) => {
    const names = elements.filter((_, at) => looks[at]?.[index] !== wanted[index]);
    return names.length > 0
      ? [`\`${property}\` of ${names.map((name) => `<${name}>`).join(", ")}`]
      : [];
  });
  if (changed.length === 0) return;
  report(
    `CSS outside the layers of Livery changes ${changed.join("; ")}. It wins over every rule of ` +
      'Livery and of the style. Put it into the layer for it: `@import "@openlinkos/livery/layers.css";` ' +
      'first, then `@import "old.css" layer(livery.legacy);`. “Moving a product” in the documents of the ' +
      "specification says more.",
  );
}
