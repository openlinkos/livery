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
    agents: "Use a style",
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
    alone: "Open in a new tab",
    back: "Back to the beginning",
    use: "The application runs on this page. Press anything in it to use it.",
    usePart: "The component runs on this page. Use it to see how it answers.",
    pressed: (name: string) => `Pressed: ${name}`,
    title: (screen: string, style: string) => `${screen}, in the style ${style}`,
  },
  demo: {
    title: "Demonstration",
    you: "You",
    copy: "Copy the text",
    agent: "Your coding agent",
    /** What the agent does, from the skills. */
    steps: {
      build: [
        "Copies the style into the project",
        "Builds the frame around the pages",
        "Composes each page with your data",
        "Runs livery check",
      ],
      replace: [
        "Plans the change and asks once",
        "Records what the interface does",
        "Composes every page anew",
        "Compares it with the record",
      ],
    },
    labels: {
      build: (style: string) => `Build in ${style}`,
      replace: (style: string) => `Change to ${style}`,
    },
    empty: "Your project, before it has an interface",
    use: "The application is real and runs on this page. Press anything in it to use it yourself.",
    used: "You are using the application now. Press play to see the demonstration again.",
    note: "The agent's work is shortened here.",
    record: "What a change of style took in a whole application",
    pause: "Pause",
    play: "Play",
    back: "One step back",
    on: "One step on",
    app: (style: string) => `Example application in the style ${style}`,
  },
  agent: {
    name: "Text for your agent",
    terminal: "Terminal",
    before: "before the change",
    after: "after the change",
    names: { build: "For a new project", replace: "For a project that has an interface" },
    build: (page: string) => `Use ${page} to build this project's interface.`,
    replace: (page: string) => `Use ${page} to redo this project's interface.`,
  },
  home: {
    title: "Agent-native UI infrastructure",
    kind: "Open source · Agent UI Infra",
    description:
      "Complete interface styles for coding agents. Your agent builds an interface in the one that you name, or gives your application another one.",
    lead: "Livery gives coding agents complete interface styles to build with.",
    /** Goes on from the lead. On a phone it stands under the demonstration. */
    more: "Tell your agent which one you want, and it builds your interface with the pages, components and rules of that style. One more sentence gives the whole application another style.",
    choose: "Choose a style",
    copy: "Copy the text for your agent",
    styles: "Official styles",
    stylesText:
      "A style decides everything about an interface, from the place of the main button to the way a list behaves. Choose the one that was made for work like yours, and open it to use the example application in it.",
    start: "Text for your agent",
    note: "Give this text to a coding agent that can run commands in your project. The page that it names has two lines for the agent to run. They need Node 22.",
    contains: "What a style contains",
    containsText:
      "Your agent has to decide how each page and each detail of your project looks and behaves. A style has the answers in one folder, as text and source code that you can read as well.",
    containsMore: "What a style is",
    replace: "Replacing a style",
    replaceText:
      "A project that has an interface can get another style. The agent composes every page anew and leaves your data and addresses as they are. Before a page changes, the livery command records where links lead, what forms send and what people can do. Afterwards it compares the new interface with the record and lists what is not there.",
    replaceMore: "Replace a style",
  },
  gallery: {
    title: "Styles",
    description: "The official Livery styles, each shown by a real screen of the same application.",
    lead: "The pictures show the same application in each style. Open a style to use the whole application in it and to read why it looks this way.",
    all: "Official styles",
    for: "Made for",
    open: (style: string) => `Open ${style}`,
    make: "Make a style",
    makeText:
      "A style that suits work which none of these suits is welcome in this repository. The specification says what it has to contain, and a command checks it.",
  },
  style: {
    /** On a phone the menu is closed and says what it opens. */
    menu: (name: string) => `Pages of ${name}`,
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
    can: "What people can do in it",
    canText: (all: number, required: number) =>
      `The specification lists ${all} things that people do in applications of this kind, such as searching a list or taking back a change. ${required} of them are possible in every official style. The others follow from how a style arranges its pages.`,
    /** Whether something can be done in a style. */
    how: { has: "Yes", "stands-in": "In another way", "has-not": "Not in this style" },
    /** The group of what is the same around every page. The specification calls it the frame. */
    everyPage: "On every page",
    canCounted: (has: number, all: number) => (has === all ? `All ${all}` : `${has} of ${all}`),
    signature: "How you recognise it",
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
      `${components} components, ${recipes} recipes for pages`,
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
    rulesText: "The numbers are those of the style's rules.",
    allRules: "All rules",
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
    menu: "Pages of the specification",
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
      capabilities: "What people can do",
      difference: "How styles differ",
      checks: "Checks",
      contribute: "Contribute a style",
      CHANGES: "Changes",
    },
    descriptions: {
      README:
        "What a Livery style is, what the specification is made for, and which document to read for which task.",
      use: "What to tell an agent that builds a new project in a style, what then stands in the project, and what you decide.",
      replace:
        "What to tell an agent that gives your project another style, what it asks you, and when the work is complete.",
      style: "The folder of a style: its files, values, components, recipes, reasons and rules.",
      vocabulary: "The names of recipes, components, states and values, the same in every style.",
      recipes: "The questions that the pages of every style have to answer.",
      capabilities:
        "What a person can do on each kind of page in every official style, and what a style may leave out.",
      difference: "Eighteen decisions by which styles differ, and three tests of the difference.",
      checks:
        "What livery check measures, what livery look shows, and what else is checked when somebody makes a style.",
      contribute: "The steps from the first idea of a style to its pull request.",
      CHANGES: "What changed in each version of the specification.",
    },
    vocabularyLead: "Follow a name to the part in the styles that have it.",
    in: "In",
    examples: "Examples",
  },
  agents: {
    title: "Use a style",
    description: "The text to give your agent, the documents it reads and the commands it runs.",
    lead: "A coding agent works with Livery through files and one command. This page has the text to give it, and what it then reads and runs.",
    text: "Text for your agent",
    textMore:
      "The address is the short page of a style. Each style has one, and its own page here gives you the sentence with it. The page has two lines for the agent to run. They copy the style and the livery command into your project, and they need Node 22. To open the pages of your application and measure them, the command also needs Playwright in your project.",
    reads: "What the agent reads",
    readsText:
      "The two lines copy these files into your project. The paths are those of the repository.",
    document: "Document",
    why: "What it is for",
    reading: {
      build: "The steps for building and changing pages in a style",
      switch: "The steps for giving a project another style",
      review: "How to judge what a page looks like",
      rules: "What it does and does not do in the style",
      manifest: "Which file holds which component, recipe and value",
      rationale: "The reasons, for cases that no rule covers",
      recipes: "The source of the pages, with their properties",
    },
    commands: "Commands",
    commandsText: "This is what the command prints without an argument.",
    note: "A note for the next agent",
    noteText:
      "Another agent will change the project later. The livery command writes these lines into AGENTS.md, so that it knows how to go on.",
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
      "Give a project that has an interface another style. The agent composes every page anew, and a record from before the change shows what is where now.",
    lead: "Your application works and should look and behave like one of the styles. An agent composes every page anew in that style. Before the first page changes it records what your application does, and at the end it compares the result with this record.",
    start: "Text for your agent",
    startText:
      "Let the agent work on a branch of its own. The livery command opens the pages of your application, so the project has to start on the agent's machine and have Playwright installed.",
    stays: "What stays and what changes",
    kept: "Stays",
    changed: "Changes",
    keptWhat: "Data and where it comes from, addresses, permissions, what every form sends, texts",
    changedWhat: "Values, components, the composition of every page, movement",
    staysText:
      "The composition of a page is part of a style: where the main action stands, how an object opens, what a number does. Colours and corners alone would leave the old style in place, so expect the code of every page to change.",
    asked: "What you are asked",
    askedText:
      "Styles differ in what they let people do. Before a page changes, the agent compares what your application does with what the new style has. When something would be gone, it asks you one question that names all of it. You agree, have the project build one of these things itself, or choose another style.",
    complete: "When the work is complete",
    completeText:
      "The record has three layers. Links, fields and what forms send are kept in full. What people come for every day can still be done to its end. For a fact or a function that is not where it was, the agent writes down where it is now or why it was left out, for example a filter that has become a count.",
    commands: "Commands",
    commandsText:
      "The agent runs these, and you can run them too. In your project `livery` is `node .livery/livery.mjs`. The first one changes nothing, so it also answers whether a style suits an application that you have. Each command says at its end what comes next.",
    receive: "The result",
    receiveText:
      "The agent tells you what is gone and why, what it could not compare, and which tests expect something else now. Pictures of your pages beside those of the style are in `.livery/out`. Do a day's tasks in the application yourself before you merge the branch, on a phone as well.",
    trial: "Results of trials",
    trialText:
      "In a trial an agent gets a fresh copy of one application and one sentence, and a script measures the result. The application is the loan desk of a museum, with 33 files of source and 97 tests. The table shows the newest result for each change of style.",
    measure: "Measured",
    minutes: (one: number) => `${one} minutes`,
    of: (some: number, all: number) => `${some} of ${all}`,
    facts: (there: number, differ: number) => `In ${there} places as before, ${differ} differences`,
    measured: {
      model: "Model of the agent",
      time: "Time",
      calls: "Calls of tools",
      tests: "Tests that pass at the end",
      wiring: "Links, fields and what forms send, still there",
      flows: "Daily tasks that can still be done, at a desk and on a phone",
      facts: "Facts and functions",
      left: "Values, components and packages of the old style left",
    },
    trialDecisions:
      "The styles decide some things differently, and that is why some facts and functions are not where they were. Docket keeps the loans of each state together, so its list has no single order for all of them. Its menu does not fold away, and a loan shows its reports in full. The agent names such differences, and you accept them or have your copy of the style changed.",
    record: "All trials",
    recordDescription:
      "The application of the trials, the tasks that agents get, the result of every run, and what the styles decide differently.",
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
    all: "All checks",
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
    clone: "The source of the styles and of the command",
  },
};

type Widen<Value> = Value extends string
  ? string
  : Value extends (...args: infer Args) => string
    ? (...args: Args) => string
    : { [Key in keyof Value]: Widen<Value[Key]> };

export type Words = Widen<typeof en>;
