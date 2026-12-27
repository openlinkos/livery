import type { Code, Language, Page, Shown, StyleSummary } from "./model.ts";
import { languages, type Site, wordsOf } from "./site.ts";
import { leadFrom, place } from "./sources/links.ts";
import { withLinks } from "./sources/markdown.ts";
import { onGitHub, origin, repository } from "./sources/repository.ts";

/** Every page as Markdown, for an agent that reads the site without a browser, and llms.txt. */

const cell = (text: string) => text.replace(/\s*\n\s*/g, " ").replace(/(?<!\\)\|/g, "\\|");
const table = (head: string[], rows: string[][]) =>
  [head, head.map(() => "---"), ...rows]
    .map((row) => `| ${row.map(cell).join(" | ")} |`)
    .join("\n");
const list = (items: string[]) => items.map((one) => `- ${one}`).join("\n");
const fence = ({ lines, syntax, name }: Code) =>
  syntax === "words"
    ? lines.replace(/^/gm, "> ")
    : `\`${name}\`\n\n\`\`\`${syntax}\n${lines}\n\`\`\``;

/** The address of a page as Markdown. */
const file = (address: string) => `${origin}${address === "/" ? "/index" : address}.md`;

function contentOf(page: Page, site: Site): (string | false | undefined)[] {
  const { language } = page;
  const words = wordsOf(language);
  const link = ({ to, label }: { to: string; label: string }) => `[${label}](${to})`;
  const withoutIn = (without: { name: string; instead: string }[], title: string) =>
    without.length > 0
      ? [`## ${title}`, list(without.map((one) => `\`${one.name}\`${words.colon}${one.instead}`))]
      : [];
  /** Each style, what it is like, whom it is for, and the application in it. */
  const stylesIn = (page: {
    styles: StyleSummary[] | { styles: StyleSummary[] };
    screens?: Shown[];
  }) => {
    const { styles, screens = [] } = Array.isArray(page.styles)
      ? { styles: page.styles, screens: page.screens }
      : (page.styles as { styles: StyleSummary[]; screens: Shown[] });
    return styles.flatMap((style) => [
      `### ${link({ to: place(`/styles/${style.id}`, language), label: style.name })}`,
      style.summary,
      `${words.gallery.for}${words.colon}`,
      list(style.for),
      `${words.stage.screen}${words.colon}${screens
        .map((one) => `[${one.title}](${origin}/view/${style.id}${one.address})`)
        .join(", ")}`,
    ]);
  };
  const document = (text: { markdown: string; of: string }) =>
    withLinks(text.markdown, leadFrom(text.of, page.language));
  switch (page.type) {
    case "home":
      return [
        page.kind,
        `${page.lead}${language === "en" ? " " : ""}${page.more}`,
        `## ${page.styles.title}`,
        page.styles.text,
        ...stylesIn(page),
        `## ${page.start.title}`,
        page.start.note,
        fence(page.start.code),
        `## ${page.demo.title}`,
        ...page.demo.acts.flatMap((act) => [`> ${act.says}`, list(act.steps)]),
        page.demo.note,
        link(page.demo.record),
        `## ${page.contains.title}`,
        page.contains.text,
        table(
          [words.contribute.file, words.contribute.holds],
          page.contains.parts.map((one) => [
            one.to ? link({ to: one.to, label: one.file }) : `\`${one.file}\``,
            one.what,
          ]),
        ),
        link(page.contains.more),
        `## ${page.replace.title}`,
        page.replace.text,
        list(page.replace.rows.map((one) => `${one.label}${words.colon}${one.what}`)),
        link(page.replace.record),
        link(page.replace.more),
      ];
    case "gallery":
      return [
        page.lead,
        `## ${words.gallery.all}`,
        ...stylesIn(page),
        `## ${words.gallery.make}`,
        page.make.text,
        link(page.make.more),
      ];
    case "style":
      return [
        page.style.summary,
        `## ${page.start.title}`,
        page.start.text,
        ...page.start.code.map(fence),
        `## ${page.suits.title}`,
        list(page.suits.for),
        `${page.suits.notForTitle}${words.colon}`,
        list(page.suits.notFor),
        `## ${page.capabilities.title}`,
        page.capabilities.text,
        ...page.capabilities.groups.flatMap(({ title, lines }) => [
          `### ${title}`,
          table(
            [words.part.what, page.style.name],
            lines.map((one) => [
              one.what,
              [words.style.how[one.how], one.why].filter(Boolean).join(words.colon),
            ]),
          ),
        ]),
        link(page.capabilities.more),
        `## ${page.signature.title}`,
        page.signature.text,
        `## ${page.decisions.title}`,
        page.decisions.text,
        table(
          [words.style.question, words.style.answer],
          page.decisions.rows.map((row) => [row.question, row.answer]),
        ),
        `## ${page.facts.title}`,
        table(
          [words.style.facts, ""],
          page.facts.rows.map((row) => [
            row.label,
            row.to ? link({ to: row.to, label: row.value }) : row.value,
          ]),
        ),
        `## ${words.style.screens}`,
        list(
          page.screens.map(
            (one) => `[${one.title}](${origin}/view/${page.style.id}${one.address})`,
          ),
        ),
        `## ${words.llms.pages}`,
        list(
          [...site.pages]
            .filter(
              ([, one]) =>
                one.language === page.language &&
                one.type !== "part" &&
                one.path.startsWith(`${page.path}/`),
            )
            .map(([address, one]) => link({ to: address, label: one.title })),
        ),
      ];
    case "document":
      return [page.text.behind && words.notice[page.text.behind], document(page.text)];
    case "values":
      return [
        page.lead,
        ...page.groups.flatMap((group) => [
          `## ${group.title}`,
          group.text,
          `\`${group.file}\``,
          table(
            [words.values.name, words.values.job, words.values.written],
            group.values.map((one) => [`\`${one.name}\``, one.what ?? "", `\`${one.written}\``]),
          ),
        ]),
        ...withoutIn(page.without, words.values.without),
      ];
    case "parts":
      return [
        page.lead,
        ...page.groups.flatMap((group) => [
          `## ${group.title}`,
          list(
            group.parts.map(
              (one) => `${link({ to: one.to, label: one.name })}${words.colon}${one.what}`,
            ),
          ),
        ]),
        ...withoutIn(page.without, words.parts.without),
      ];
    case "part":
      return [
        page.part.what,
        `## ${words.part.use}`,
        page.remark,
        fence(page.use),
        page.decision && page.decision.questions.length > 0 && `## ${words.part.decision}`,
        page.decision && list(page.decision.questions),
        page.decision?.answer && `## ${words.part.answer}`,
        page.decision?.answer && document(page.decision.answer),
        `## ${page.takes === "values" ? words.part.arguments : words.part.properties}`,
        page.properties.length > 0
          ? table(
              [words.part.property, words.part.type, words.part.what],
              page.properties.map((one) => [
                `\`${one.name}\`${one.optional ? ` (${words.part.optional})` : ""}`,
                one.type && `\`${one.type}\``,
                one.what ?? "",
              ]),
            )
          : words.part.none,
        page.rules.length > 0 && `## ${words.part.rules}`,
        page.rules.length > 0 && words.part.rulesText,
        ...page.rules.map(
          (rule) => `${rule.number}. ${rule.markdown.replace(/\n(?=.)/g, "\n   ")}`,
        ),
        page.usedBy.length > 0 && `## ${words.part.usedBy}`,
        page.usedBy.length > 0 &&
          list(
            page.usedBy.map((one) => `[\`${one}\`](${onGitHub(`styles/${page.style.id}/${one}`)})`),
          ),
        `## ${words.stage.alone}`,
        list(
          page.shown.map((one) => `[${one.title}](${origin}/view/${page.style.id}${one.address})`),
        ),
        `## ${words.part.source}`,
        fence(page.sourceCode),
      ];
    case "checks":
      return [
        page.lead.behind && words.notice[page.lead.behind],
        words.checks.counted(page.counted.done, page.counted.all),
        document(page.lead),
        ...page.groups.flatMap((group) => [
          `## ${group.title}`,
          table(
            [
              words.checks.number,
              words.checks.check,
              words.checks.passed,
              words.checks.result,
              words.checks.by,
            ],
            group.checks.map((one) => [
              String(one.number),
              withLinks(one.what, leadFrom("spec/checks.md", page.language)),
              one.passed,
              one.result ?? words.checks.noResult,
              one.by ?? "",
            ]),
          ),
        ]),
        page.rest && document(page.rest),
      ];
    case "vocabulary":
      return [
        page.lead,
        ...page.groups.flatMap((group) => {
          const examples = group.entries.some((one) => one.examples);
          return [
            `## ${group.title}`,
            group.text,
            table(
              [words.part.property, words.part.what, ...(examples ? [words.spec.examples] : [])],
              group.entries.map((one) => [
                `\`${one.name}\``,
                one.what,
                ...(examples ? [one.examples ?? ""] : []),
              ]),
            ),
          ];
        }),
      ];
    case "guide":
      return [
        page.lead,
        ...page.sections.flatMap((section) => [
          `## ${section.title}`,
          ...section.blocks.map((block) => (typeof block === "string" ? block : fence(block))),
        ]),
      ];
    case "changes":
      return [
        page.lead,
        ...page.changes.flatMap((one) => [
          `## ${one.what} ${one.version}, ${one.date}`,
          document(one.text),
        ]),
      ];
    case "lost":
      return [page.lead, list(page.places.map(link))];
  }
}

export function markdownOf(page: Page, site: Site): string {
  const content = contentOf(page, site)
    .filter((one): one is string => Boolean(one))
    .join("\n\n");
  // A link to a page leads to its text, and stays within what an agent can read.
  const text = withLinks(content, (href) => {
    const [address = "", hash] = href.split("#");
    if (!site.pages.has(address)) return href.startsWith("/") ? `${origin}${href}` : href;
    return file(address) + (hash ? `#${hash}` : "");
  });
  return `# ${page.title}\n\n${text}\n`;
}

const order = (page: Page) =>
  ["/agents", "/spec", "/styles"].findIndex((one) => page.path.startsWith(one)) + 1 || 9;

/** The list of all pages. Components are listed on the page of their style, to keep it short. */
export function llmsOf(site: Site): string {
  const part = (language: Language) => {
    const words = wordsOf(language);
    return [...site.pages]
      .filter(([, page]) => page.language === language)
      .filter(([, page]) => page.type !== "part" && page.type !== "lost")
      .sort(([, one], [, other]) => order(one) - order(other))
      .map(([address, page]) => {
        const above =
          "style" in page && page.style && page.type !== "style" ? `${page.style.name}, ` : "";
        return `- [${above}${page.title}](${file(address)})${words.colon}${page.description}`;
      })
      .join("\n");
  };
  const words = wordsOf("en");
  const guide = site.pages.get("/agents");
  const texts =
    guide?.type === "guide"
      ? guide.sections[0]?.blocks.map((one) => (typeof one === "string" ? one : fence(one)))
      : [];
  return `${[
    "# Livery",
    `> ${words.definition}`,
    `## ${words.llms.work}`,
    `${words.llms.clone}: ${repository}`,
    ...(texts ?? []),
    `## ${words.llms.pages}`,
    part("en"),
    ...languages
      .filter((one) => one !== "en")
      .flatMap((one) => [`## ${wordsOf(one).llms.pages}`, part(one)]),
  ].join("\n\n")}\n`;
}
