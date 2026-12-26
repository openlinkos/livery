import type { View } from "../place.ts";

/**
 * The language of the HTML in the page, when it is that of this address. There is none on the
 * development server, and where an address has no page the server sends the page that says so.
 */
export const fromServer = (root: HTMLElement, path: string): View["language"] | undefined =>
  root.dataset.still === path ? (document.documentElement.lang as View["language"]) : undefined;

/**
 * The policy of the site refuses `style` in HTML. The build has written what stood there into
 * `data-style`, and into the sheet so that the page looks right without a script. React takes for
 * granted that the attributes are there, and a script may write them.
 */
export function writeStyles(root: HTMLElement): void {
  for (const element of root.querySelectorAll<HTMLElement | SVGElement>("[data-style]")) {
    element.style.cssText = element.dataset.style ?? "";
    delete element.dataset.style;
  }
}
