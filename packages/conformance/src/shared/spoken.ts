/**
 * What is read of an element, in one line: without what is hidden from assistive technology, and
 * with the names of pictures. Close enough to a screen reader for text, not for controls.
 */
export function spoken(element: Element): string {
  const words = (node: Node): string => {
    if (!(node instanceof Element)) return node.textContent ?? "";
    if (node.getAttribute("aria-hidden") === "true") return "";
    const name = node.getAttribute("aria-label") ?? node.getAttribute("alt");
    return name === null ? [...node.childNodes].map(words).join("") : ` ${name} `;
  };
  return words(element).replaceAll(/\s+/g, " ").trim();
}
