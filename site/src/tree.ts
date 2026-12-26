/**
 * A document as it leaves the build: text, or an element with its attributes and what is in it. It
 * is read from Markdown when the site is built, so no reader of Markdown is sent to the browser.
 */
export type Node = string | Element;
export type Element = readonly [tag: Tag, attributes: Attributes | null, children: readonly Node[]];

export type Tag =
  | "a"
  | "blockquote"
  | "br"
  | "code"
  | "em"
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "hr"
  | "li"
  | "ol"
  | "p"
  | "pre"
  | "span"
  | "strong"
  | "table"
  | "tbody"
  | "td"
  | "th"
  | "thead"
  | "tr"
  | "ul";

export interface Attributes {
  readonly href?: string;
  /** Of a heading, for links to it. */
  readonly id?: string;
  /** Of something that nobody has said in the language of the page yet. */
  readonly lang?: string;
  /**
   * Of a block of code: what follows the three marks, such as `tsx wrong`. Of an entry of a list: `do`
   * or `not`.
   */
  readonly kind?: string;
  /** Of a block of code that can be shown at work: its name, such as `button-2`. */
  readonly example?: string;
}
