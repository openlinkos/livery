/**
 * What each kind of page says, as data. A page is one of these objects; `pages/` turns it into HTML and
 * `text.ts` into Markdown. Everything that a reader sees comes through here, so the look of the
 * site can change without a word being written, deleted or moved to another place.
 *
 * A property without `?` is a slot that every page of the kind has to fill. test/model.test.ts checks it.
 */
export type Language = "en" | "zh";

/** Text in Markdown, and the language in which it is written. */
export interface Text {
  markdown: string;
  language: Language;
  /** The file in the repository that it stands in. */
  file: string;
  /** The English file, from which links in the text lead. */
  of: string;
  /** The page is Chinese, and this text has none yet, or an older one. */
  behind?: "missing" | "older";
}

export interface Place {
  to: string;
  label: string;
}

export interface Code {
  /** The path of the file, or what the lines are. */
  name: string;
  lines: string;
  /** `words` are sentences and break at the edge. */
  syntax: "sh" | "ts" | "css" | "json" | "text" | "words";
}

export interface Base {
  /** The address without the language, such as /styles/ledger. */
  path: string;
  language: Language;
  title: string;
  /** One sentence for search results and llms.txt. At most 160 characters. */
  description: string;
  /** Where one corrects the page: a path in the repository. */
  source: string;
}

/** A screen of the example application, or a component, as it runs and as a picture. */
export interface Shown {
  /** Where it runs, below /view/<style>. */
  address: string;
  /** The name of its pictures. */
  id: string;
  title: string;
}

/** A colour of a style, as a browser paints it in each mode. */
export interface Paint {
  /** Its name in the vocabulary. */
  name: string;
  light: string;
  dark: string;
}

export interface StyleSummary {
  id: string;
  name: string;
  version: string;
  /** One sentence of what a person sees. */
  summary: string;
  for: string[];
  language: Language;
  /** The colours by which one knows it again. */
  paints: Paint[];
}

/** One sentence that a person says to an agent, and what comes of it. */
export interface DemoAct {
  /** The style in which the interface is at the end. */
  style: string;
  name: string;
  /** What happens in it, in a few words. */
  label: string;
  /** The first sentence of the text, which is what a person has to say. */
  says: string;
  /** The whole text for the agent, to copy. */
  text: string;
  /** What the agent does, in the order of the specification. */
  steps: string[];
  /** How much of the style is copied into the project. */
  holds: string;
  paints: Paint[];
}

export interface HomePage extends Base {
  type: "home";
  kind: string;
  /** What Livery is, in one sentence, and what one does with it. */
  lead: string;
  more: string;
  /** The first act builds an interface, and each later one gives it another style. */
  demo: { title: string; acts: DemoAct[]; screens: Shown[]; note: string; record: Place };
  /** Every style with a finished screen, so that all of them are seen together. */
  styles: { title: string; text: string; styles: StyleSummary[]; screens: Shown[] };
  /** What works today, to copy. */
  start: { title: string; code: Code; note: string };
  contains: { title: string; text: string; parts: FolderPart[]; more: Place };
  replace: {
    title: string;
    text: string;
    /** What stays as it is, and what changes. */
    rows: { label: string; what: string }[];
    /** An application that got another style and then the first one again, with everything that was measured. */
    record: Place;
    more: Place;
  };
}

/** One file or folder of a style. */
export interface FolderPart {
  file: string;
  what: string;
  language: Language;
  /** Where it can be seen in a style. */
  to?: string;
}

export interface GalleryPage extends Base {
  type: "gallery";
  lead: string;
  styles: StyleSummary[];
  /** The screens of which there are pictures. The first is the large one. */
  screens: Shown[];
  make: { text: string; more: Place };
}

/** One thing that people do, and whether they can do it in a style. */
export interface Capability {
  /** Its name in the specification. */
  name: string;
  what: string;
  how: "has" | "stands-in" | "has-not";
  /** In which other way it is done, or why it cannot be done. */
  why?: string;
}

export interface StylePage extends Base {
  type: "style";
  style: StyleSummary;
  screens: Shown[];
  start: { title: string; text: string; code: Code[] };
  suits: { title: string; for: string[]; notForTitle: string; notFor: string[] };
  /** What people can do in an application in this style, by the kinds of page of the specification. */
  capabilities: {
    title: string;
    text: string;
    more: Place;
    groups: { title: string; lines: Capability[] }[];
  };
  signature: { title: string; text: string };
  /** The eighteen questions of the specification with the answers of this style. */
  decisions: {
    title: string;
    text: string;
    rows: { name: string; question: string; answer: string }[];
  };
  facts: { title: string; rows: { label: string; value: string; to?: string }[] };
}

/** A document of the repository: of the specification, or of a style. */
export interface DocumentPage extends Base {
  type: "document";
  /** The style that it belongs to. */
  style?: StyleSummary;
  text: Text;
}

export interface Value {
  /** The custom property. */
  name: string;
  /** Its name in the vocabulary, and the job that it has there. */
  job?: string;
  /** What the style itself says about it. */
  note?: string;
  what?: string;
  /** What in the style uses it. The page says this of a value that neither the style nor the vocabulary explains. */
  usedBy: string[];
  /** As it is written in the style. */
  written: string;
  /** For a colour: what a browser paints in each mode, with every other value put in. */
  light?: string;
  dark?: string;
}

export interface ValuesPage extends Base {
  type: "values";
  style: StyleSummary;
  lead: string;
  groups: { title: string; text?: string; file: string; values: Value[] }[];
  /** The page of the style in both modes, on which the colours are shown. */
  on: { light: string; dark: string };
  /** The language of the comments in the source, from which the titles come. */
  titles: Language;
  /** Values of the vocabulary that the style does without. */
  without: PartsPage["without"];
}

export interface PartSummary {
  /** The name in the vocabulary, or the style's own. */
  name: string;
  what: string;
  whatLanguage: Language;
}

export interface PartsPage extends Base {
  type: "parts";
  style: StyleSummary;
  lead: string;
  what: "components" | "recipes";
  groups: { id: string; title: string; parts: (PartSummary & { shown: Shown; to: string })[] }[];
  /** Names of the vocabulary that the style does without, and what it uses in their place. */
  without: { name: string; instead: string; language: Language }[];
}

export interface Property {
  name: string;
  type: string;
  optional: boolean;
  what?: string;
}

/** One component or one recipe of a style. */
export interface PartPage extends Base {
  type: "part";
  style: StyleSummary;
  what: "components" | "recipes";
  part: PartSummary;
  /** What the style itself says about it, from the comment over its source. */
  remark?: string;
  shown: Shown[];
  /** For a recipe: the questions of the specification, and the paragraph of the rationale that answers them. */
  decision?: { questions: string[]; answer?: Text };
  /** How it is imported. */
  use: Code;
  properties: Property[];
  /** A function such as `toast` takes values one after the other. */
  takes: "properties" | "values";
  /** The rules of the style that name it. */
  rules: { number: number; markdown: string }[];
  rulesLanguage: Language;
  /** The files of the style that use it. */
  usedBy: string[];
  sourceCode: Code;
}

export interface ChecksPage extends Base {
  type: "checks";
  style: StyleSummary;
  lead: Text;
  counted: { done: number; all: number };
  groups: {
    title: string;
    language: Language;
    checks: { number: number; what: string; passed: string; result?: string; by?: string }[];
  }[];
  /** What nobody has checked. */
  rest?: Text;
}

export interface VocabularyPage extends Base {
  type: "vocabulary";
  lead: string;
  groups: {
    id: string;
    title: string;
    level: 2 | 3;
    text?: string;
    entries: { name: string; what: string; examples?: string; places: Place[] }[];
  }[];
  /** The language of the explanations. */
  written: Language;
}

export interface Section {
  id: string;
  title: string;
  /** Paragraphs, lists and tables in Markdown, and code between them. */
  blocks: (string | Code)[];
}

/** A page that is written for the site: for agents, replace a style, make a style. */
export interface GuidePage extends Base {
  type: "guide";
  lead: string;
  sections: Section[];
}

export interface ChangesPage extends Base {
  type: "changes";
  lead: string;
  changes: { what: string; to: string; version: string; date: string; text: Text }[];
}

/** For an address that no page has. */
export interface LostPage extends Base {
  type: "lost";
  lead: string;
  places: Place[];
}

export type Page =
  | HomePage
  | GalleryPage
  | StylePage
  | DocumentPage
  | ValuesPage
  | PartsPage
  | PartPage
  | ChecksPage
  | VocabularyPage
  | GuidePage
  | ChangesPage
  | LostPage;
