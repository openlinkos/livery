import { execFileSync } from "node:child_process";
import { type Recipe, type Screen, screens } from "@openlinkos/livery-example";
import type { Run } from "../../trials/harness/runs.ts";
import type {
  ChangesPage,
  ChecksPage,
  Code,
  DemoAct,
  DocumentPage,
  GalleryPage,
  GuidePage,
  HomePage,
  Language,
  LostPage,
  Page,
  PartPage,
  PartSummary,
  PartsPage,
  Shown,
  StylePage,
  ValuesPage,
  VocabularyPage,
} from "./model.ts";
import {
  answerOf,
  auditOf,
  capabilitiesOf,
  changesOf,
  checksOf,
  completeOf,
  differencesOf,
  folderOf,
  questionsOf,
  rulesAbout,
  switchesOf,
} from "./sources/documents.ts";
import { leadFrom, place, type SpecDocument, specification, specPath } from "./sources/links.ts";
import { sections, titled, withLinks } from "./sources/markdown.ts";
import { partAt, usersOf } from "./sources/parts.ts";
import { chineseJson, origin, readJson, repository, root, textOf } from "./sources/repository.ts";
import { ids, manifestOf, paintsOf, sentencesOf, summaryOf } from "./sources/styles.ts";
import { valuesOf } from "./sources/values.ts";
import { vocabularyOf } from "./sources/vocabulary.ts";
import { en, type Words } from "./text/en.ts";
import { screensInChinese, zh } from "./text/zh.ts";

/** Every page of the site, made from the repository. Nothing here knows the name of a style. */

export const languages: Language[] = ["en", "zh"];
export const wordsOf = (language: Language): Words => (language === "en" ? en : zh);

const titleOf = (screen: Screen, language: Language) =>
  (language === "zh" && screensInChinese[screen.id]) || screen.title;
const shownScreen = (screen: Screen, language: Language): Shown => ({
  id: screen.id,
  title: titleOf(screen, language),
  address: screen.address,
});
const shownPart = (name: string): Shown => ({
  id: `part-${name}`,
  title: name,
  address: `/parts/${name}`,
});

/** The style that a new visitor sees first: the first of the list in the preview. */
const first = ids[0] ?? "";

/** The short page of a style, with the two lines that bring it into a project. */
const shortPageOf = (id: string) => `${origin}/${id}.md`;

const agentText = (kind: "build" | "replace", id: string, words: Words): Code => ({
  name: words.agent.names[kind],
  lines: words.agent[kind](shortPageOf(id)),
  syntax: "words",
});

/** The whole text for an agent, for a button that copies it. */
export const textFor = (kind: "build" | "replace", id: string, language: Language) =>
  agentText(kind, id, wordsOf(language)).lines;

/** The commands of a change of style, in the order in which the agent runs them. */
const switching = (id: string, { agent }: Words): Code => ({
  name: agent.terminal,
  lines: `# ${agent.before}
livery switch ${id} --plan
livery switch ${id}
livery record

# ${agent.after}
livery compare
livery check
livery look`,
  syntax: "sh",
});

const trialPath = "/replace/loans";

/** How many components and recipes a style has, with those that only it has. */
function holdsOf(id: string, words: Words) {
  const manifest = manifestOf(id);
  const count = (of: Record<string, unknown>) => Object.keys(of).length;
  const own = Object.values(manifest.own);
  const ownRecipes = own.filter((one) => one.file.startsWith("recipes/")).length;
  return words.style.counted(
    count(manifest.components) + own.length - ownRecipes,
    count(manifest.recipes) + ownRecipes,
  );
}

/** One screen for each of these recipes: the kinds of page that differ most between two styles. */
const showing: Recipe[] = ["overview", "list", "object", "form", "settings"];
const screensToShow = (language: Language) =>
  showing.flatMap((recipe) => {
    const found = screens.find((one) => one.recipe === recipe);
    return found ? [shownScreen(found, language)] : [];
  });

/** An interface is built in the first style and then gets every other one. */
const actsOf = (words: Words): DemoAct[] =>
  ids.map((id, index) => {
    const { name } = manifestOf(id);
    const kind = index === 0 ? "build" : "replace";
    return {
      style: id,
      name,
      label: words.demo.labels[kind](name),
      says: words.agent[kind](shortPageOf(id)),
      steps: words.demo.steps[kind],
      holds: holdsOf(id, words),
      paints: paintsOf(id),
    };
  });

function home(language: Language): HomePage {
  const words = wordsOf(language);
  const text = words.home;
  const folder = folderOf(language, first);
  const { kept, keptWhat, changed, changedWhat, record } = words.replace;
  return {
    type: "home",
    path: "/",
    language,
    source: `site/src/text/${language}.ts`,
    title: text.title,
    description: text.description,
    kind: text.kind,
    lead: text.lead,
    more: text.more,
    demo: {
      title: words.demo.title,
      acts: actsOf(words),
      screens: screensToShow(language).slice(0, 3),
      note: words.demo.note,
      record: { to: place(trialPath, language), label: words.demo.record },
    },
    styles: {
      title: text.styles,
      text: text.stylesText,
      styles: ids.map((id) => summaryOf(id, language)),
      screens: screensToShow(language),
    },
    start: {
      title: text.start,
      code: { ...agentText("build", first, words), name: words.agent.name },
      note: text.note,
    },
    contains: {
      title: text.contains,
      text: text.containsText,
      parts: folder.filter((one) => one.to || one.file === "style.json"),
      more: { to: place("/spec/style", language), label: text.containsMore },
    },
    replace: {
      title: text.replace,
      text: text.replaceText,
      rows: [
        { label: kept, what: keptWhat },
        { label: changed, what: changedWhat },
      ],
      record: { to: place(trialPath, language), label: record },
      more: { to: place("/replace", language), label: text.replaceMore },
    },
  };
}

function gallery(language: Language): GalleryPage {
  const words = wordsOf(language);
  return {
    type: "gallery",
    path: "/styles",
    language,
    source: "preview/src/styles.ts",
    title: words.gallery.title,
    description: words.gallery.description,
    lead: words.gallery.lead,
    styles: ids.map((id) => summaryOf(id, language)),
    screens: screensToShow(language),
    make: {
      text: words.gallery.makeText,
      more: { to: place("/contribute", language), label: words.gallery.make },
    },
  };
}

function overview(id: string, language: Language): StylePage {
  const words = wordsOf(language);
  const text = words.style;
  const manifest = manifestOf(id);
  const sentences = sentencesOf(id, language);
  const questions = differencesOf(language);
  const libraries = readJson<{
    dependencies?: Record<string, string>;
    peerDependencies?: Record<string, string>;
  }>(`styles/${id}/package.json`);
  return {
    type: "style",
    path: `/styles/${id}`,
    language,
    source: `styles/${id}/style.json`,
    title: manifest.name,
    description: text.description(manifest.name, sentences.summary),
    style: summaryOf(id, language),
    screens: screens.map((one) => shownScreen(one, language)),
    start: {
      title: text.start,
      text: text.startText,
      code: [agentText("build", manifest.id, words), agentText("replace", manifest.id, words)],
    },
    suits: {
      title: text.suits,
      for: sentences.for,
      notForTitle: text.notFor,
      notFor: sentences.notFor,
    },
    capabilities: canOf(id, language),
    signature: { title: text.signature, text: sentences.signature },
    decisions: {
      title: text.decisions,
      text: text.decisionsText,
      rows: Object.keys(manifest.decisions).map((name) => ({
        name,
        question: questions[name] ?? name,
        answer: sentences.decisions[name] ?? "",
      })),
    },
    facts: {
      title: text.facts,
      rows: [
        {
          label: text.version,
          value: manifest.version,
          to: place(`/styles/${id}/changes`, language),
        },
        { label: text.made, value: text.madeTo(manifest.spec), to: place("/spec", language) },
        { label: text.holds, value: holdsOf(id, words) },
        {
          label: text.fonts,
          value: manifest.fonts.map((one) => `${one.family} (${one.licence})`).join(", ") || "—",
          to: `${repository}/blob/main/styles/${id}/LICENSES.md`,
        },
        {
          label: text.needs,
          value: Object.entries({ ...libraries.peerDependencies, ...libraries.dependencies })
            .map(([name, version]) => `${name} ${version}`)
            .join(", "),
        },
        {
          label: text.folder,
          value: `styles/${id}`,
          to: `${repository}/tree/main/styles/${id}`,
        },
      ],
    },
  };
}

/** What people can do in a style, as its style.json declares it. */
function canOf(id: string, language: Language): StylePage["capabilities"] {
  const words = wordsOf(language);
  const { capabilities = {} } = manifestOf(id);
  const { capabilities: reasons } = sentencesOf(id, language);
  const groups = capabilitiesOf(language);
  const all = groups.flatMap((one) => one.lines);
  return {
    title: words.style.can,
    text: words.style.canText(all.length, all.filter((one) => one.required).length),
    more: { to: place("/spec/capabilities", language), label: words.spec.pages.capabilities },
    groups: groups.map(({ title, recipe, lines }) => ({
      title: recipe === "frame" ? words.style.everyPage : title,
      lines: lines.map(({ name, what }) => {
        const said = capabilities[name];
        const how = said === "has" ? "has" : said && "stands-in" in said ? "stands-in" : "has-not";
        const why = reasons[name];
        return { name, what, how, ...(why && { why }) };
      }),
    })),
  };
}

function document(
  path: string,
  file: string,
  language: Language,
  description: string,
  style?: string,
): DocumentPage {
  const text = textOf(file, language);
  const { title, body } = titled(text.markdown);
  return {
    type: "document",
    path,
    language,
    source: text.file,
    title,
    description,
    text: { ...text, markdown: body },
    ...(style && { style: summaryOf(style, language) }),
  };
}

function values(id: string, language: Language): ValuesPage {
  const words = wordsOf(language);
  const manifest = manifestOf(id);
  const jobs = new Map(vocabularyOf(language).values.entries.map((one) => [one.name, one.what]));
  const titles: Record<string, string[]> =
    language === "zh"
      ? (chineseJson<{ values: Record<string, string[]> }>(`styles/${id}/style.json`).values ?? {})
      : {};
  const sentence = (words: string) => words.replace(/^./, (one) => one.toUpperCase());
  const groups = valuesOf(id, manifest.values);
  const all = groups.flatMap((one) => one.values);
  const page = all.find((one) => one.name === manifest.values.page);
  return {
    type: "values",
    path: `/styles/${id}/values`,
    language,
    source: `styles/${id}/values`,
    title: words.style.pages.values,
    description: words.values.description(manifest.name),
    style: summaryOf(id, language),
    lead: words.values.lead,
    titles: groups.every((one) => titles[one.title]) ? "zh" : "en",
    without: withoutOf(id, "values", language),
    on: { light: page?.light ?? "#fff", dark: page?.dark ?? "#000" },
    groups: groups.map(({ title, text, ...group }) => ({
      ...group,
      title: titles[title]?.[0] ?? sentence(title),
      ...(text && { text: titles[title]?.[1] ?? `${sentence(text).replace(/\.$/, "")}.` }),
      values: group.values.map((one) => {
        const note = language === "en" ? one.note : titles[one.name]?.[0];
        const what =
          note ?? (one.job ? jobs.get(one.job) : undefined) ?? words.values.usedBy(one.usedBy);
        return what ? { ...one, what } : one;
      }),
    })),
  };
}

type What = "components" | "recipes";
/** Names of one kind that a style does without. A name of the vocabulary says by its place which kind it is. */
function withoutOf(id: string, kind: What | "values", language: Language) {
  const { without = {} } = manifestOf(id);
  const names = vocabularyOf("en");
  const values = new Set(names.values.entries.map((one) => one.name));
  const recipes = new Set(names.recipes.entries.map((one) => one.name));
  const kindOf = (name: string) =>
    values.has(name) ? "values" : recipes.has(name) ? "recipes" : "components";
  const sentences = sentencesOf(id, language);
  return Object.keys(without)
    .filter((name) => kindOf(name) === kind)
    .map((name) => ({
      name,
      instead: sentences.without[name] ?? without[name] ?? "",
      language: sentences.language,
    }));
}
interface Placed extends PartSummary {
  file: string;
}
/** The components or the recipes of a style, in the groups of the vocabulary, and then its own. */
function partsOf(id: string, what: What, language: Language) {
  const words = wordsOf(language);
  const manifest = manifestOf(id);
  const names = vocabularyOf(language);
  const sentences = sentencesOf(id, language);
  const known = what === "components" ? names.components : [names.recipes];
  const groups = known.map((group) => ({
    id: group.id,
    title: group.title,
    parts: group.entries.flatMap(({ name, what: job }): Placed[] => {
      const file = manifest[what][name];
      return file ? [{ name, what: job, whatLanguage: names.language, file }] : [];
    }),
  }));
  const own = Object.entries(manifest.own)
    .filter(([, one]) => one.file.startsWith("recipes/") === (what === "recipes"))
    .map(
      ([name, one]): Placed => ({
        name,
        what: sentences.own[name] ?? one.what,
        whatLanguage: sentences.language,
        file: one.file,
      }),
    );
  if (own.length > 0)
    groups.push({
      id: "own",
      title: what === "recipes" ? words.parts.ownRecipes : words.parts.own,
      parts: own,
    });
  return groups.filter((one) => one.parts.length > 0);
}

/** What the site shows of a part: a recipe on the screens that are made with it, everything else alone. */
const shownOf = (name: string, what: What, language: Language): Shown[] => {
  const made = screens.filter((one) => one.recipe === (name as Recipe));
  if (what === "recipes" && made.length > 0) return made.map((one) => shownScreen(one, language));
  // The frame is around every page, and the first one shows it.
  if (name === "frame") return screens.slice(0, 1).map((one) => shownScreen(one, language));
  return [shownPart(name)];
};

function parts(id: string, what: What, language: Language): PartsPage {
  const words = wordsOf(language);
  const { name } = manifestOf(id);
  return {
    type: "parts",
    path: `/styles/${id}/${what}`,
    language,
    source: `styles/${id}/${what}`,
    title: words.style.pages[what],
    description: words.parts[what].description(name),
    style: summaryOf(id, language),
    lead: words.parts[what].lead,
    what,
    groups: partsOf(id, what, language).map((group) => ({
      ...group,
      parts: group.parts.map(({ file: _, ...part }) => ({
        ...part,
        shown: shownOf(part.name, what, language)[0] ?? shownPart(part.name),
        to: place(`/styles/${id}/${what}/${part.name}`, language),
      })),
    })),
    without: withoutOf(id, what, language),
  };
}

function part(id: string, what: What, one: Placed, language: Language): PartPage {
  const words = wordsOf(language);
  const manifest = manifestOf(id);
  const folder = `styles/${id}`;
  const source = partAt(folder, one.file);
  const rules = rulesAbout(id, source.name, language);
  const questions = what === "recipes" ? questionsOf(one.name, language) : [];
  const answer = what === "recipes" ? answerOf(id, one.name, language) : undefined;
  const { file: _, ...summary } = one;
  return {
    type: "part",
    path: `/styles/${id}/${what}/${one.name}`,
    language,
    source: source.file,
    title: one.name,
    description: words.part.description(one.what.replace(/[.。]$/, ""), one.name, manifest.name),
    style: summaryOf(id, language),
    what,
    part: summary,
    ...(source.remark && { remark: source.remark }),
    shown: shownOf(one.name, what, language),
    ...((questions.length > 0 || answer) && {
      decision: { questions, ...(answer && { answer }) },
    }),
    use: {
      name: `src/${id}/${source.path}`,
      lines: `import { ${source.name} } from "./${id}/${source.path.replace(/\.tsx?$/, "")}";`,
      syntax: "ts",
    },
    properties: source.properties,
    takes: source.takes === "values" ? "values" : "properties",
    rules: rules.rules,
    rulesLanguage: rules.language,
    usedBy: usersOf(folder, source.name, source.file),
    sourceCode: { name: source.file, lines: source.source.trimEnd(), syntax: "ts" },
  };
}

function checks(id: string, language: Language): ChecksPage {
  const words = wordsOf(language);
  const audit = auditOf(id, language);
  const all = checksOf(language);
  // A check of a project alone is not one that a style can pass.
  const groups = all.groups.map((group) => ({
    title: group.title,
    language: all.language,
    checks: group.checks.map(({ number, what, passed }) => ({
      number,
      what,
      passed,
      ...audit.results.get(number),
    })),
  }));
  return {
    type: "checks",
    path: `/styles/${id}/checks`,
    language,
    source: audit.text.file,
    title: words.style.pages.checks,
    description: words.checks.description(manifestOf(id).name),
    style: summaryOf(id, language),
    lead: audit.lead,
    counted: { done: audit.done, all: groups.flatMap((one) => one.checks).length },
    groups,
    ...(audit.rest && { rest: audit.rest }),
  };
}

function vocabulary(language: Language): VocabularyPage {
  const words = wordsOf(language);
  const names = vocabularyOf(language);
  const text = textOf("spec/vocabulary.md", language);
  const { title, body } = titled(text.markdown);
  const manifests = ids.map(manifestOf);
  const places = (kind: What | "values" | "states") => (entry: { name: string }) => ({
    ...entry,
    places: manifests.flatMap(({ id, name, ...manifest }) => {
      if (kind === "states") return [];
      const own = manifest[kind][entry.name];
      if (!own) return [];
      const path =
        kind === "values"
          ? `/styles/${id}/values#${own.slice(2)}`
          : `/styles/${id}/${kind}/${entry.name}`;
      return [{ to: place(path, language), label: name }];
    }),
  });
  type Group = VocabularyPage["groups"][number];
  const group = (one: (typeof names)["values"], kind: Parameters<typeof places>[0]): Group => ({
    ...one,
    entries: one.entries.map(places(kind)) as Group["entries"],
  });
  return {
    type: "vocabulary",
    path: "/spec/vocabulary",
    language,
    source: text.file,
    title,
    description: words.spec.descriptions.vocabulary,
    lead: `${sections(body).before.split("\n\n")[0]}`,
    written: names.language,
    groups: [
      group(names.recipes, "recipes"),
      ...names.components.map((one) => group(one, "components")),
      group(names.states, "states"),
      group(names.values, "values"),
    ],
  };
}

/** What the command prints about itself. */
let help = "";
const helpText = () => {
  help ||= execFileSync(process.execPath, ["cli/bin/livery.js"], {
    cwd: root,
    encoding: "utf8",
  }).trimEnd();
  return help;
};

/** The skills that come into a project with a style, by what they are for. */
const skills = { build: "build-ui", switch: "switch-style", review: "review-ui" };

const table = (head: string[], rows: string[][]) =>
  [head, head.map(() => "---"), ...rows].map((row) => `| ${row.join(" | ")} |`).join("\n");

function agents(language: Language): GuidePage {
  const words = wordsOf(language);
  const text = words.agents;
  const { id } = manifestOf(first);
  const to = (path: string, label: string) => `[${label}](${place(path, language)})`;
  const onGitHub = (path: string) => `[\`${path}\`](${repository}/blob/main/${path})`;
  const found =
    /```markdown\n([\s\S]*?)```/.exec(textOf("spec/use.md", language).markdown)?.[1] ?? "";
  // It stands in a list, so its lines are set in. A sentence that goes on in the next line is one again.
  const note = found.replace(/^ +/gm, "").replace(/\n(?=[a-z])/g, " ");
  return {
    type: "guide",
    path: "/agents",
    language,
    source: `site/src/text/${language}.ts`,
    title: text.title,
    description: text.description,
    lead: text.lead,
    sections: [
      {
        id: "text",
        title: text.text,
        blocks: [agentText("build", id, words), agentText("replace", id, words), text.textMore],
      },
      {
        id: "documents",
        title: text.reads,
        blocks: [
          text.readsText,
          table(
            [text.document, text.why],
            [
              ...(["build", "switch", "review"] as const).map((name) => [
                onGitHub(`skills/livery-${skills[name]}/SKILL.md`),
                text.reading[name],
              ]),
              [to(`/styles/${id}/rules`, `\`styles/${id}/RULES.md\``), text.reading.rules],
              [onGitHub(`styles/${id}/style.json`), text.reading.manifest],
              [
                to(`/styles/${id}/rationale`, `\`styles/${id}/RATIONALE.md\``),
                text.reading.rationale,
              ],
              [to(`/styles/${id}/recipes`, `\`styles/${id}/recipes/\``), text.reading.recipes],
            ],
          ),
        ],
      },
      {
        id: "commands",
        title: text.commands,
        blocks: [
          text.commandsText,
          { name: "node .livery/livery.mjs", lines: helpText(), syntax: "text" },
        ],
      },
      {
        id: "note",
        title: text.note,
        blocks: [text.noteText, { name: "AGENTS.md", lines: note.trim(), syntax: "words" }],
      },
      {
        id: "site",
        title: text.web,
        blocks: [
          text.webText,
          [
            `- ${text.index}${words.colon}[\`/llms.txt\`](/llms.txt)`,
            `- ${text.example}${words.colon}[\`${place("/agents", language)}.md\`](${place("/agents", language)}.md)`,
            `- ${text.schema}${words.colon}${onGitHub("spec/style.schema.json")}`,
          ].join("\n"),
        ],
      },
    ],
  };
}

function replace(language: Language): GuidePage {
  const words = wordsOf(language);
  const text = words.replace;
  const complete = completeOf(language);
  const lead = leadFrom("spec/replace.md", language);
  const steps = `[${words.agents.reading.switch}](${repository}/blob/main/skills/livery-${skills.switch}/SKILL.md)`;
  return {
    type: "guide",
    path: "/replace",
    language,
    source: `site/src/text/${language}.ts`,
    title: text.title,
    description: text.description,
    lead: text.lead,
    sections: [
      {
        id: "start",
        title: text.start,
        blocks: [text.startText, agentText("replace", first, words)],
      },
      {
        id: "what",
        title: text.stays,
        blocks: [
          table([text.kept, text.changed], [[text.keptWhat, text.changedWhat]]),
          text.staysText,
        ],
      },
      {
        id: "asked",
        title: text.asked,
        blocks: [
          text.askedText,
          `[${words.spec.pages.capabilities}](${place("/spec/capabilities", language)})`,
        ],
      },
      {
        id: "complete",
        title: text.complete,
        blocks: [
          text.completeText,
          table(
            complete.head,
            complete.rows.map((row) => row.map((cell) => withLinks(cell, lead))),
          ),
        ],
      },
      {
        id: "commands",
        title: text.commands,
        blocks: [text.commandsText, switching(first, words)],
      },
      { id: "result", title: text.receive, blocks: [text.receiveText, steps] },
      {
        id: "trial",
        title: text.trial,
        blocks: [
          text.trialText,
          runsTable(words),
          text.trialDecisions,
          trialPicture(language),
          `[${text.record}](${place(trialPath, language)})`,
        ],
      },
    ],
  };
}
/** What the newest runs came to, one column for each change of style. */
function runsTable({ replace: { measure, measured, minutes, of, facts } }: Words) {
  const runs = switchesOf();
  const row = (name: keyof typeof measured, say: (run: Run) => string | undefined) => {
    const cells = runs.map((run) => say(run) ?? "—");
    return cells.some((one) => one !== "—") ? [[measured[name], ...cells]] : [];
  };
  const style = (words = "") => words.replace(/ \S+$/, "");
  return table(
    [measure, ...runs.map((one) => `${style(one.from)} → ${style(one.to)}`)],
    [
      ...row("model", (one) => one.model),
      ...row("time", (one) => (one.minutes ? minutes(one.minutes) : undefined)),
      ...row("calls", (one) => one.calls?.toString()),
      ...row("tests", ({ works: { logic, browser } }) =>
        of(logic.passed + (browser?.passed ?? 0), logic.all + (browser?.all ?? 0)),
      ),
      ...row("wiring", ({ compare }) => compare && of(compare.wiring.there, compare.wiring.all)),
      ...row("flows", ({ compare }) => compare && of(compare.flows.done, compare.flows.all)),
      ...row("facts", ({ compare }) => compare && facts(compare.facts.there, compare.facts.open)),
      ...row("left", (one) => String(one.left ?? 0)),
    ],
  );
}

/** The first picture of the record with the sentences under it: the same pages in both styles. */
function trialPicture(language: Language) {
  const file = "trials/loans.md";
  const found = /^!\[.+\n\n.+$/m.exec(textOf(file, language).markdown)?.[0];
  if (!found) throw new Error(`${file} has no picture.`);
  return withLinks(found, leadFrom(file, language));
}
function contribute(language: Language): GuidePage {
  const words = wordsOf(language);
  const text = words.contribute;
  const difference = sections(textOf("spec/difference.md", language).markdown).sections[1];
  return {
    type: "guide",
    path: "/contribute",
    language,
    source: `site/src/text/${language}.ts`,
    title: text.title,
    description: text.description,
    lead: text.lead,
    sections: [
      {
        id: "first",
        title: text.first,
        blocks: [`${text.firstText} [GitHub issues](${repository}/issues/new/choose)`],
      },
      {
        id: "deliver",
        title: text.deliver,
        blocks: [
          text.deliverText,
          table(
            [text.file, text.holds],
            folderOf(language).map(({ file, what }) => [`\`${file}\``, what]),
          ),
          `[${words.spec.pages.style}](${place("/spec/style", language)})`,
        ],
      },
      {
        id: "difference",
        title: text.differ,
        blocks: [
          withLinks(difference?.markdown ?? "", leadFrom("spec/difference.md", language)),
          `[${words.spec.pages.difference}](${place("/spec/difference", language)})`,
        ],
      },
      {
        id: "verify",
        title: text.verify,
        blocks: [
          text.verifyText,
          {
            name: words.agent.terminal,
            lines:
              "node cli/bin/livery.js check styles/<name>\npnpm audit-styles\npnpm pictures --style <name> --out pictures",
            syntax: "sh",
          },
          `[${text.all}](${place("/spec/checks", language)})`,
        ],
      },
      { id: "licences", title: text.licences, blocks: [text.licencesText] },
      {
        id: "send",
        title: text.send,
        blocks: [text.sendText, `[${text.steps}](${place("/spec/contribute", language)})`],
      },
    ],
  };
}

function changes(language: Language): ChangesPage {
  const words = wordsOf(language);
  const text = words.changes;
  const of = (what: string, to: string, path: string) =>
    changesOf(path, language).map((one) => ({ what, to: place(to, language), ...one }));
  return {
    type: "changes",
    path: "/changes",
    language,
    source: "spec/CHANGES.md",
    title: text.title,
    description: text.description,
    lead: text.lead,
    changes: [
      ...of(text.spec, "/spec", "spec/CHANGES.md"),
      ...ids.flatMap((id) =>
        of(text.style(manifestOf(id).name), `/styles/${id}`, `styles/${id}/CHANGES.md`),
      ),
    ].sort((one, other) => other.date.localeCompare(one.date)),
  };
}

function lost(language: Language): LostPage {
  const words = wordsOf(language);
  return {
    type: "lost",
    path: "/lost",
    language,
    source: `site/src/text/${language}.ts`,
    title: words.lost.title,
    description: words.lost.description,
    lead: words.lost.lead,
    places: [
      { to: place("/", language), label: "Livery" },
      { to: place("/styles", language), label: words.nav.styles },
      { to: place("/spec", language), label: words.nav.spec },
      { to: place("/agents", language), label: words.nav.agents },
    ],
  };
}

function pagesOf(language: Language): Page[] {
  const words = wordsOf(language);
  const spec = specification.map((name: SpecDocument) =>
    name === "vocabulary"
      ? vocabulary(language)
      : document(specPath(name), `spec/${name}.md`, language, words.spec.descriptions[name]),
  );
  const styles = ids.flatMap((id): Page[] => {
    const { name } = manifestOf(id);
    const own = (page: "rationale" | "rules" | "changes", file: string) => ({
      ...document(
        `/styles/${id}/${page}`,
        `styles/${id}/${file}`,
        language,
        words.style.descriptions[page](name),
        id,
      ),
      title: words.style.pages[page],
    });
    const every = (what: What) =>
      partsOf(id, what, language).flatMap((group) =>
        group.parts.map((one) => part(id, what, one, language)),
      );
    return [
      overview(id, language),
      own("rationale", "RATIONALE.md"),
      own("rules", "RULES.md"),
      values(id, language),
      parts(id, "components", language),
      ...every("components"),
      parts(id, "recipes", language),
      ...every("recipes"),
      checks(id, language),
      own("changes", "CHANGES.md"),
    ];
  });
  return [
    home(language),
    gallery(language),
    ...styles,
    ...spec,
    agents(language),
    replace(language),
    document(trialPath, "trials/loans.md", language, words.replace.recordDescription),
    contribute(language),
    changes(language),
    lost(language),
  ];
}

export interface Site {
  /** By the address, with its language. */
  pages: Map<string, Page>;
}

export function siteOf(): Site {
  const pages = languages.flatMap((language) => pagesOf(language));
  return { pages: new Map(pages.map((page) => [place(page.path, page.language), page])) };
}
