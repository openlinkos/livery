/**
 * The words of the site that no document of the repository holds, in English. zh.ts has the same slots for
 * Chinese. Each is written from the facts for its own reader, and neither from the sentences of the other.
 */
export const en = {
  /** Said the same everywhere: here, in README.md and in spec/README.md. */
  definition:
    "Livery is Agent UI Infra: agent-native UI infrastructure. It consists of a public style specification, official styles made to it, and tools for agents.",
  locale: "en_GB",
  /** Between a name and what it is. */
  colon: ": ",
  nav: {
    parts: "Livery",
    skip: "Skip to the content",
    styles: "Styles",
    spec: "Specification",
    agents: "For agents",
    replace: "Replace a style",
    contribute: "Make a style",
    changes: "Changes",
    other: "中文",
  },
  foot: {
    licence: "Livery is open source under the MIT licence.",
    source: "Source on GitHub",
    correct: "Correct this page",
    text: "This page as text",
  },
  page: {
    contents: "On this page",
    previous: "Previous",
    next: "Next",
    copy: "Copy",
    copied: "Copied",
  },
  notice: {
    missing: "",
    older: "",
  },
  stage: {
    style: "Style",
    screen: "Screen",
    device: "Width",
    desktop: "Desktop",
    phone: "Phone",
    mode: "Mode",
    light: "Light",
    dark: "Dark",
    alone: "Open alone",
    title: (screen: string, style: string) => `${screen}, in the style ${style}`,
  },
  agent: {
    name: "Text for your agent",
    terminal: "Terminal",
    before: "before the change",
    after: "after the change",
    names: { build: "For a new project", replace: "For a project that has an interface" },
    build: (style: string, repository: string) =>
      `Build this project's interface in the Livery style ${style}. Clone ${repository} into ../livery, read ../livery/spec/use.md and follow it. The livery command is: node ../livery/cli/bin/livery.js`,
    replace: (style: string, repository: string) =>
      `Replace the interface of this project with the Livery style ${style}. Clone ${repository} into ../livery, read ../livery/spec/replace.md and follow it. The livery command is: node ../livery/cli/bin/livery.js. Begin with the count of what is there, and show me the counts from before and after when you are done.`,
  },
  home: {
    title: "Agent-native UI infrastructure",
    kind: "Open source · Agent UI Infra",
    description:
      "Choose a style by looking at it, and your coding agent builds your interface in it, or replaces the interface you have.",
    lead: "Choose a style by looking at it, and your coding agent builds your interface in it. Livery consists of a public style specification, official styles made to it, and tools for agents.",
    note: "Give this text to a coding agent that can run commands in your project. The packages are not on npm yet, so the agent works from a clone of the repository. It needs Git and Node 24.",
    stage: "Example application",
    stageText:
      "The example is the operations desk of a polar research station. Every style shows it with the same content, so you can compare two styles screen by screen. It runs on this page: open a list, an object or a form to see how the style behaves.",
    contains: "What a style contains",
    containsText:
      "Your agent has to decide how each page and each detail of your project looks and behaves. A style has the answers in one folder, as text and source code that you can read as well.",
    containsMore: "What a style is",
    replace: "Replacing a style",
    replaceText:
      "A project that has an interface can get another style. The agent composes every page anew and leaves your data and addresses as they are. The livery command counts links, fields, buttons and handlers before and after, and names what is no longer there. The table shows a trial with an application of 3,700 lines, which changed from Ledger to Docket and back. An interface that was not made with a Livery style has not been replaced in a trial yet.",
    replaceMore: "Replace a style",
  },
  gallery: {
    title: "Styles",
    description: "The official Livery styles, each shown by a real screen of the same application.",
    lead: "Each picture shows the same page of the same application. Open a style to use the whole application in it and to read why it looks this way.",
    all: "Official styles",
    for: "For",
    make: "Make a style",
    makeText:
      "A style that suits work which none of these suits is welcome in this repository. The specification says what it has to contain, and a command checks it.",
  },
  style: {
    pages: {
      overview: "Overview",
      rationale: "Reasons",
      rules: "Rules",
      values: "Values",
      components: "Components",
      recipes: "Recipes",
      checks: "Checks",
      changes: "Changes",
    },
    description: (name: string, summary: string) => `${name}: ${summary}`,
    screens: "Example application",
    start: "Give it to your agent",
    startText: "Copy the text that fits your project, and give it to your agent there.",
    suits: "What it is made for",
    notFor: "Choose another style for",
    signature: "Signature",
    decisions: "Decisions",
    decisionsText:
      "Every style answers the same eighteen questions of the specification. The answers show how two styles differ apart from their colours.",
    question: "Question",
    answer: "Answer",
    facts: "Facts",
    version: "Version",
    made: "Made to",
    madeTo: (version: number) => `Version ${version} of the specification`,
    folder: "Folder",
    needs: "Needs",
    fonts: "Fonts",
    counted: (components: number, recipes: number) =>
      `${components} components and ${recipes} recipes`,
    holds: "Holds",
    descriptions: {
      rationale: (name: string) =>
        `Why ${name} looks and behaves as it does: who it is for, its principles, and the reason for each decision.`,
      rules: (name: string) => `What an agent does and does not do when it builds in ${name}.`,
      changes: (name: string) =>
        `What changed in each version of ${name}, and what a project does about it.`,
    },
  },
  values: {
    description: (name: string) =>
      `Every colour, size, corner, shadow and time of ${name}, in light and in dark.`,
    lead: "Nothing in the style writes a colour, a size or a time anywhere else. To change one for your project, change it in these files, and every page follows.",
    name: "Value",
    job: "What it is for",
    written: "Written as",
    without: "Values that this style does without",
    usedBy: (places: string[]) => {
      const some = places.slice(0, 3).map((one) => `\`${one}\``);
      const more = places.length - some.length;
      return some.length > 0
        ? `Used by ${some.join(", ")}${more > 0 ? ` and ${more} more` : ""}`
        : "";
    },
    colour: (name: string) => `${name} in light and in dark`,
  },
  parts: {
    components: {
      description: (name: string) =>
        `Every component of ${name}, with a live example, its properties and its rules.`,
      lead: "The names are those of the vocabulary, so an agent finds the same part by the same name in every style.",
    },
    recipes: {
      description: (name: string) =>
        `Every recipe of ${name}: the pages as source, shown with the example application.`,
      lead: "A recipe is a page as source code. It takes the content of your page and decides where everything stands.",
    },
    own: "Only in this style",
    without: "Not in this style",
    instead: "Used in its place",
    ownRecipes: "Recipes that only this style has",
  },
  part: {
    description: (what: string, name: string, style: string) => `${name} in ${style}. ${what}.`,
    decision: "What a recipe has to answer",
    answer: "What this style answers",
    use: "Use",
    properties: "Properties",
    arguments: "Arguments",
    property: "Name",
    type: "Type",
    what: "What it is",
    optional: "optional",
    none: "It takes none.",
    rules: "Rules",
    usedBy: "Used by",
    source: "Source",
    show: "Show the source",
  },
  checks: {
    description: (name: string) =>
      `What the checks of the specification found in ${name}, and who judged it.`,
    counted: (done: number, all: number) => `${done} of ${all} checks were done.`,
    number: "No.",
    check: "Check",
    passed: "Passed when",
    result: "Result",
    by: "By",
    noResult: "Not recorded",
  },
  spec: {
    menu: "Specification",
    groups: {
      work: "Work with a style",
      contents: "What a style is made of",
      make: "Make a style",
    },
    pages: {
      README: "Overview",
      use: "Use a style",
      replace: "Replace a style",
      style: "What a style is",
      vocabulary: "Vocabulary",
      recipes: "Recipes",
      difference: "How styles differ",
      checks: "Checks",
      contribute: "Contribute a style",
      CHANGES: "Changes",
    },
    descriptions: {
      README:
        "What a Livery style is, what the specification is made for, and which document to read for which task.",
      use: "The steps in which an agent builds a new project in a style.",
      replace:
        "The steps in which an agent gives an existing project another style, and the counts that show it is complete.",
      style: "The folder of a style: its files, values, components, recipes, reasons and rules.",
      vocabulary: "The names of recipes, components, states and values, the same in every style.",
      recipes: "The questions that the pages of every style have to answer.",
      difference: "Eighteen decisions by which styles differ, and three tests of the difference.",
      checks:
        "Twenty-eight checks for a style or a project, when each is passed, and who can judge it.",
      contribute: "The steps from the first idea of a style to its pull request.",
      CHANGES: "What changed in each version of the specification.",
    },
    vocabularyLead: "Follow a name to the part in the styles that have it.",
    in: "In",
    examples: "Examples",
  },
  agents: {
    title: "For agents",
    description: "The text to give your agent, the documents it reads and the commands it runs.",
    lead: "A coding agent works with Livery through files and one command. This page has the text to give it, and what it then reads and runs.",
    text: "Text for your agent",
    textMore:
      "Put the name of another style in its place when you have chosen one. The agent clones the repository beside your project, and the command runs from the clone without an installation. It needs Git and Node 24. To count the links and buttons of running pages, it also needs Playwright in your project.",
    reads: "What the agent reads",
    readsText: "In this order. The paths are those of the repository.",
    document: "Document",
    why: "What it is for",
    reading: {
      use: "The steps for a new project",
      replace: "The steps for a project that has an interface, with the counts",
      rules: "What it does and does not do in the style",
      manifest: "Which file holds which component, recipe and value",
      rationale: "The reasons, for cases that no rule covers",
      recipes: "The source of the pages, with their properties",
    },
    commands: "Commands",
    commandsText: "This is what the command prints without an argument.",
    note: "A note for the next agent",
    noteText:
      "Another agent will change the project later. These lines in its AGENTS.md or CLAUDE.md tell it which rules hold.",
    web: "This site as text",
    webText:
      "An agent can read this site without a browser. Every page is also there as Markdown, at its address with .md at the end.",
    index: "List of all pages",
    schema: "Schema of style.json",
    example: "This page",
  },
  replace: {
    title: "Replace a style",
    description:
      "Give a project that has an interface another style. The agent composes every page anew, and the counts name what was lost.",
    lead: "Your application works and should look and behave like one of the styles. An agent composes every page anew in that style, and the counts name each link, field and function that is no longer where it was.",
    start: "Text for your agent",
    startText:
      "The agent works on a branch of its own. It needs to be able to open your application, because it counts on running pages. The count uses Playwright, which your project has to have installed.",
    stays: "What stays and what changes",
    kept: "Stays",
    changed: "Changes",
    keptWhat: "Data and where it comes from, addresses, permissions, behaviour, texts",
    changedWhat: "Values, components, the composition of every page, movement",
    staysText:
      "The composition of a page is part of a style: where the main action stands, how an object opens, what a number does. Colours and corners alone would leave the old style in place, so expect the code of every page to change.",
    counts: "What counts as complete",
    countsText:
      "The agent counts before it changes anything and again when it is done. Some things move or get another name on purpose, for example when a filter becomes a count. The agent writes the new place beside each of them, and what has none is lost. Two styles do not have room for the same things, so expect some losses.",
    commands: "Commands",
    commandsText:
      'The agent runs these, and you can run them too. `livery changes` shows what your project has changed in its copy of a Livery style. pages.json lists the pages to count, with the steps that lead to each state: something to press, a field with its text, or a key. A state that exists at one width gets `"only": 390`.',
    receive: "The result",
    receiveText:
      "The agent gives you the counts from before and after, a table with the recipe of every page, a table with the new part for every old one, the tests that it had to change, what is lost, and pictures of every page at two widths, in light and in dark.",
    limits: "Not tested yet",
    trial: "A trial with one application",
    trialText:
      "On 26 December 2026 an agent replaced Ledger with Docket in the loan desk of a museum, an application of 3,700 lines. Another agent then replaced Docket with Ledger. Each worked alone. They had the steps for agents, what the command printed, and the files that it named.",
    measure: "Measured",
    ways: ["Ledger to Docket", "Docket to Ledger"],
    measured: {
      time: "Time",
      tokens: "Tokens, as the tool of the agent reported them",
      files: "Files and lines changed",
      failed: "Browser tests that failed on the first run",
      nowhere: "Things that were counted before and are nowhere afterwards",
    },
    trialLost:
      "At the end all 97 tests passed, and no value, component or package of the old style was left. The count of what is lost did not reach 0. Of the 34 things that are nowhere after the first change, 24 are buttons that open a report, because Docket shows the reports in full. A few functions were really lost, such as ticking several loans on a phone after the change to Ledger.",
    trialFaults:
      "The commands missed several visible faults. They were found in pictures, in the code or by a script written for the purpose. One was still in the finished application with Docket: between 768 and 900 pixels, a list with folded groups hid the names of the open group. Look at your pages at such widths too.",
    record: "The record of the trial",
    recordDescription:
      "What two changes of style in one application took, what was lost, and what the commands did not see.",
    limitsText:
      "An interface that was not made with a Livery style has not been replaced in a trial yet. The application was written by an agent for the trial, one agent wrote both styles, and no person has judged the result. Merge the branch when your own tests have passed and you have used the application.",
  },
  contribute: {
    title: "Make a style",
    description:
      "What a style for this repository has to contain, the command that checks it, and the licences it needs.",
    lead: "You know a kind of work that no official style suits, and you want to make a style for it. It can join this repository once it is complete, differs from the others and passes the checks.",
    first: "Before you begin",
    firstText:
      "Open an issue with two texts: who the style is for, and its three to five principles. Whether a style is needed can be judged from these, before anything has been drawn.",
    deliver: "The folder",
    deliverText: "One folder, styles/<name>, with these files:",
    file: "File",
    holds: "What it holds",
    differ: "Difference from other styles",
    verify: "Checks",
    verifyText:
      "The first command finds what is missing in the folder. The second measures every screen at two widths, in light and in dark. The third takes the pictures that you look at and send along.",
    all: "All twenty-eight checks",
    licences: "Licences and origin",
    licencesText:
      "Your work is published under the MIT licence. Fonts and everything else that others made need a licence that allows them to be passed on, and LICENSES.md names each of them. Look at other products to learn what they cover, and take no code, assets or values from them.",
    send: "The pull request",
    sendText:
      "Send a pull request with four pictures: a list and an object, in light and in dark. Say what you have not checked.",
    steps: "The steps in the specification",
  },
  changes: {
    title: "Changes",
    description: "What changed in the specification and in each style, the newest first.",
    lead: "The specification and each style have versions of their own. A project that has a copy of a style reads here what a newer version asks of it.",
    spec: "Specification",
    style: (name: string) => `Style ${name}`,
  },
  lost: {
    title: "No page at this address",
    description: "There is no page at this address.",
    lead: "The address may have a mistake in it, or the page has moved. These pages lead to everything else:",
  },
  llms: {
    pages: "Pages",
    work: "To work in a project",
    clone: "The files that an agent uses are in the repository, and the command runs from a clone",
  },
};

type Widen<Value> = Value extends string
  ? string
  : Value extends (...args: infer Args) => string
    ? (...args: Args) => string
    : { [Key in keyof Value]: Widen<Value[Key]> };

export type Words = Widen<typeof en>;
