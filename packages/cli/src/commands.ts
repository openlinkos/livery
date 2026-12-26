import type { Result } from "./result.ts";

interface Option {
  readonly text: string;
  /** What stands after it. Without this it is there or not. */
  readonly takes?: string;
}

/** What a person has typed after the name of the command. */
export interface Given {
  readonly words: readonly string[];
  /** The value of an option, or whether one without a value is there. */
  readonly options: Readonly<Record<string, string | boolean | undefined>>;
  /** Where the command was called. */
  readonly folder: string;
  /** The version of this command, which is that of all packages. */
  readonly version: string;
  /** Says what is being done, to a person who waits. */
  readonly tell: (what: string) => void;
}

export type Run = (given: Given) => Result | Promise<Result>;

interface Command {
  readonly summary: string;
  /** What stands after the name. */
  readonly takes?: string;
  /** What `--help` says beside the options. */
  readonly about: string;
  readonly options?: Readonly<Record<string, Option>>;
  /** Read only when the command is called, so that every command starts fast. */
  readonly load: () => Promise<{ readonly run: Run }>;
}

const dryRun = {
  "dry-run": { text: "Says what it would change, and changes nothing" },
} as const;
const pictures = {
  "no-shot": { text: "Takes no pictures before and after" },
  out: { takes: "<folder>", text: "Where the report goes. Otherwise in .livery" },
} as const;

export const commands: Readonly<Record<string, Command>> = {
  init: {
    summary: "Put Livery and a style into a project",
    about: `Adds the packages, writes the one file that names the style, puts it around the product, moves the
CSS that is there into a layer of its own, and tells coding agents in AGENTS.md how pages are written
here. For React 19 with Vite. Can be called again: it does what is missing.`,
    options: {
      style: {
        takes: "<style>",
        text: "The style: a name such as nacre, or a package. Otherwise folio",
      },
      accent: {
        takes: "<colour>",
        text: "The colour of the product, as #7c3aed. Writes brand.css",
      },
      entry: {
        takes: "<file>",
        text: "The file that renders the product, when index.html does not say",
      },
      "leave-css": { text: "Leaves the CSS of the project where it is" },
      "no-install": { text: "Writes the files, and leaves the packages to you" },
      ...dryRun,
    },
    load: () => import("./init.ts"),
  },
  find: {
    summary: "Say which component is for something, and how it is written",
    takes: "<words>...",
    about: `Answers from the specification that the project has installed, without a network. The words can be
a question, a component, one of its props or parts, a state, a token role or an icon:

  livery find delete a machine
  livery find Table
  livery find Table.rowDetail
  livery find color.accent.fill
  livery find trash`,
    options: {
      all: { text: "Says what every prop means, also for a component with many" },
      page: { text: "Prints the whole page of the component" },
    },
    load: () => import("./find.ts"),
  },
  check: {
    summary: "Find code that ties a page to one style",
    takes: "<file or folder>...",
    about: `Reads every .tsx and .jsx in the folders, and the files that are named. Without any, it takes the
folders under "check" in livery.json. When there are more than 100 findings, it says how many of what
kind are where.`,
    options: {
      fix: { text: "Writes what can be replaced without a doubt" },
      summary: { text: "Says how many of what kind are where, to plan a move" },
      all: { text: "Lists every finding, however many there are" },
      baseline: { text: "Fails only on what is not in livery-baseline.json" },
      "write-baseline": { text: "Keeps what there is now in livery-baseline.json" },
    },
    load: () => import("./check-files.ts"),
  },
  shot: {
    summary: "Take pictures of the pages, and look for what is cut off",
    takes: "[page]...",
    about: `Takes the pages under "pages" in livery.json, in light and dark, in every width, and says where words
are cut off, where things overlap and what the browser reports. Builds and serves a Vite project by
itself. Uses the Playwright of the project, and never fetches a browser.`,
    options: {
      url: { takes: "<address>", text: "Where the product runs already" },
      widths: { takes: "<widths>", text: "The widths of the window. Otherwise 1440,390" },
      modes: { takes: "<modes>", text: "light, dark, or light,dark" },
      out: { takes: "<folder>", text: "Where the pictures go. Otherwise .livery/shots" },
      against: {
        takes: "<folder>",
        text: "Compares with the pictures in there, and writes a report",
      },
    },
    load: () => import("./shot.ts"),
  },
  switch: {
    summary: "Put the project into another style",
    takes: "<style>",
    about: `Changes the one file that names the style, and the package. Says what the new style asks of a project
that the old one did not, and puts pictures of before and after beside each other. When it cannot be
done, everything is as it was.`,
    options: {
      "no-install": { text: "Leaves installing the package to you" },
      ...pictures,
      ...dryRun,
    },
    load: () => import("./switch.ts"),
  },
  upgrade: {
    summary: "Move to a newer version, and list what is left to decide",
    about: `Takes the newest version of Livery and of the style, changes in the code what has another name now,
and lists the places where somebody has to decide. What has changed is in the changelogs of the
packages, which it reads.`,
    options: {
      to: { takes: "<version>", text: "Another version than the newest, or a tag such as next" },
      from: {
        takes: "<version>",
        text: "Reads the changes since then, when the packages are there already",
      },
      ...pictures,
      ...dryRun,
    },
    load: () => import("./upgrade.ts"),
  },
};

/** Every command has these. */
export const everywhere: Readonly<Record<string, Option>> = {
  json: { text: "Writes the answer for a program, to the standard output" },
  help: { text: "Says this" },
};
