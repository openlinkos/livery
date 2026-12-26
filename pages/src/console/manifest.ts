import type { PageManifest, Screen } from "../page-set.ts";
import { now } from "./data/clock.ts";

/** States of one page, each with the part of its id that follows the point. The first is the usual one. */
const page = <const Id extends string, const States extends Readonly<Record<string, State>>>(
  id: Id,
  name: string,
  route: string,
  shows: string,
  states: States,
) => {
  const usual: Screen = { id, page: name, state: "As usual", route, shows, usual: true };
  const others = Object.entries(states).map(
    ([key, { state, shows, route: own = route }]): Screen => ({
      id: `${id}.${key}`,
      page: name,
      state,
      route: own,
      shows,
    }),
  );
  return [usual, ...others] as readonly (Screen & {
    readonly id: Id | `${Id}.${keyof States & string}`;
  })[];
};

interface State {
  readonly state: string;
  readonly shows: string;
  /** When it is not that of the page. */
  readonly route?: string;
}

const screens = [
  ...page(
    "overview",
    "Overview",
    "/",
    "Figures with something to compare them with, what needs a person, the services, what happened, and charts whose bars lead to the alerts that they count.",
    {
      "first-use": {
        state: "First use",
        shows: "A workspace with nothing in it: the steps that make it useful, one of them done.",
      },
      loading: { state: "Loading", shows: "Every part keeps its place and says that it loads." },
      "part-failed": {
        state: "One part failed",
        shows:
          "What happened and the chart below say why they are empty and offer to load again. All else is there.",
      },
      searching: {
        state: "Searching",
        shows: "The command palette over a page: pages, actions and machines.",
      },
      notified: {
        state: "Notifications open",
        shows: "What happened while a person was away, with what is unread.",
      },
    },
  ),
  ...page(
    "machines",
    "Machines",
    "/machines",
    "A list of 1,284 rows with search, filters, columns that can be hidden, and one action on each row.",
    {
      selected: {
        state: "Rows chosen",
        shows: "A filter is set and twelve rows are chosen: what can be done with all of them.",
      },
      removing: {
        state: "Asking before removing",
        shows: "What will be lost, and a word to type before twelve machines are removed.",
      },
      adding: {
        state: "Adding one",
        shows:
          "A command with a token that is shown once, in a dialog that does not close by accident.",
      },
      "first-use": {
        state: "First use",
        shows: "No machine yet: what one is good for, and how to add it.",
      },
      "no-match": {
        state: "Nothing matches",
        shows: "A search with a typing mistake, and the way out.",
      },
      loading: {
        state: "Loading",
        shows: "The first load: the head and the filters are there already.",
      },
      failed: { state: "Failed", shows: "The list could not be loaded: why, and trying again." },
      stale: {
        state: "Out of date",
        shows: "The connection is lost. The rows stay and say how old they are.",
      },
      "long-names": {
        state: "Long names",
        shows: "Names as people write them: long, without spaces, in Chinese, of one letter.",
      },
    },
  ),
  ...page(
    "machine",
    "Machine",
    "/machines/db-primary",
    "An object with tabs: its condition, its load, its facts, what checks it and who can use it.",
    {
      log: {
        state: "Log",
        route: "/machines/db-primary/log",
        shows: "4,000 lines that keep coming, with errors to find.",
      },
      files: {
        state: "Files",
        route: "/machines/db-primary/files",
        shows: "A tree beside what is picked in it, and files on their way up.",
      },
      offline: {
        state: "Offline",
        route: "/machines/scan-sha-gateway",
        shows:
          "It does not report: what is known, how old it is, and where to go. In part in Chinese.",
      },
      loading: {
        state: "Loading",
        shows: "The name is known from the address. All else is on its way.",
      },
      "long-names": {
        state: "Long names",
        route: "/machines/long-1",
        shows: "A name that needs several lines on a phone, and long tags.",
      },
      "not-found": {
        state: "Not found",
        route: "/machines/web-fra-9999",
        shows: "The address of a machine that is not there any more.",
      },
    },
  ),
  ...page(
    "monitors",
    "Monitors",
    "/monitors",
    "A list in groups, with the last 30 days of each entry and a menu on each row.",
    {
      "first-use": { state: "First use", shows: "No monitor yet." },
      loading: { state: "Loading", shows: "The first load of a list in groups." },
      nested: {
        state: "Under what they belong to",
        shows:
          "A service is a row of its own with its monitors under it. Those with something down are open.",
      },
    },
  ),
  ...page(
    "monitor",
    "Monitor",
    "/monitors/tracking-api",
    "An object with a time axis: 90 days, response times with a limit, an event and a slow stretch, requests, what happened.",
    {
      down: {
        state: "Down",
        route: "/monitors/depot-sync",
        shows: "What is wrong comes first. The chart ends where the answers end.",
      },
      new: {
        state: "Before the first check",
        route: "/monitors/customs-broker",
        shows: "Nothing has been measured: every part says so for itself.",
      },
      loading: { state: "Loading", shows: "Figures, strip, charts and facts keep their places." },
      failed: {
        state: "Chart failed",
        shows:
          "The response times could not be loaded. The rest of the page is of use without them.",
      },
    },
  ),
  ...page(
    "alerts",
    "Alerts",
    "/alerts",
    "A queue with a decision: the list stays while one alert after the other is dealt with.",
    {
      open: {
        state: "One is picked",
        route: "/alerts/a-4102",
        shows: "What was measured, since when, what was tried, and three decisions.",
      },
      muting: {
        state: "Muting one",
        route: "/alerts/a-4102",
        shows: "A short form in a dialog: for how long, and why.",
      },
      "all-clear": { state: "Nothing open", shows: "The good kind of empty." },
      loading: { state: "Loading", shows: "The first load of the queue." },
    },
  ),
  ...page(
    "monitor-form",
    "Create a monitor",
    "/monitors/new",
    "A long form on a page of its own: sections, every kind of field, and what is rarely needed folded away.",
    {
      mistakes: {
        state: "With mistakes",
        shows:
          "It was sent with five mistakes: a summary that leads to each, and words at each field.",
      },
      filled: {
        state: "Filled in",
        shows: "Long and Chinese content in every field, further settings open, checked once.",
      },
      sending: { state: "Being sent", shows: "The button is busy, and nothing can be sent twice." },
      "not-saved": {
        state: "Not taken by the server",
        shows: "What went wrong stands at the button. Nothing that was entered is lost.",
      },
    },
  ),
  ...page(
    "runs",
    "Runs",
    "/runs",
    "What went out to machines, the latest first. Each opens in its place and says how it went.",
    {
      open: {
        state: "One open",
        shows:
          "A failed run under its row: why it stopped, its steps, its last output and the way to its page.",
      },
    },
  ),
  ...page(
    "run-form",
    "Start a run",
    "/runs/new",
    "Which machines get a new version: a tree with boxes, where a region and a group stand for all in them. Those that do not report cannot be chosen.",
    {
      mistakes: {
        state: "Nothing chosen",
        shows: "It was sent without a machine: what is missing stands above the tree.",
      },
    },
  ),
  ...page(
    "run",
    "Run",
    "/runs/2140",
    "Long work: how far it is, what may happen meanwhile, its steps and its output as it comes.",
    {
      failed: {
        state: "Stopped after a failure",
        shows: "Why it stopped and what state things are in now, before the two ways to go on.",
      },
    },
  ),
  ...page(
    "terminal",
    "Terminal",
    "/machines/db-primary/terminal",
    "A shell that takes the window as the machine's tab.",
    {
      connecting: { state: "Connecting", shows: "The screen is there and says what it waits for." },
      lost: {
        state: "Connection lost",
        shows: "What was on the screen stays readable. Why it ended and a way to connect again.",
      },
      watching: {
        state: "Watching somebody else",
        shows: "The shell of another person, at the size of that person's window.",
      },
      replay: {
        state: "Recorded session",
        route: "/audit/sessions/r-18390",
        shows:
          "The same screen played back, with who it was and where. It begins at the command that led there. All commands are marked on the bar, and waiting is shortened.",
      },
    },
  ),
  ...page(
    "vault",
    "Vault",
    "/vault",
    "A tree of folders, each with a star and a menu, beside a list with search, a filter and what expires soon first.",
    {
      item: {
        state: "One secret",
        route: "/vault/s-tracking",
        shows:
          "A secret that can be shown and copied, how a program reads it, and who has read it.",
      },
      "empty-folder": { state: "Empty folder", shows: "A folder in which nothing is yet." },
      "first-use": { state: "First use", shows: "What the vault is for, and two ways to begin." },
      locked: {
        state: "Locked",
        shows: "Asks for a code again before secrets are shown, and says why.",
      },
    },
  ),
  ...page(
    "audit",
    "Audit log",
    "/audit",
    "18,402 records in pages, with search, two filters and a period.",
    {
      record: {
        state: "One record",
        route: "/audit/r-18401",
        shows: "The record in a drawer beside the list, with what was changed as a comparison.",
      },
      file: {
        state: "A changed file",
        route: "/audit/r-18398",
        shows:
          "What an agent changed in a long file, from the patch that it sent: two places, and how much lies between them.",
      },
      "no-match": {
        state: "Nothing matches",
        shows: "Says how far back records go, and takes the filters away.",
      },
      loading: { state: "Loading", shows: "The first load." },
      failed: { state: "Failed", shows: "Why there is nothing, and a way to try again." },
    },
  ),
  ...page(
    "team",
    "Team",
    "/team",
    "People with roles and teams, open invitations, and the teams as cards.",
    {
      inviting: { state: "Inviting", shows: "A form in a dialog, with the roles explained." },
      removing: {
        state: "Asking before removing",
        shows: "What a person loses, and what stays.",
      },
      "no-access": {
        state: "No access",
        shows: "A viewer opens the address: who can change that, and how to ask.",
      },
    },
  ),
  ...page(
    "channels",
    "Channels",
    "/channels",
    "Connections to other services as cards, one of which has run out.",
    {
      editing: {
        state: "Changing one",
        shows: "Its settings in a drawer, with a test that can be sent before saving.",
      },
      "first-use": { state: "First use", shows: "What can be connected, before anything is." },
      loading: { state: "Loading", shows: "Cards that are on their way." },
    },
  ),
  ...page(
    "settings",
    "Settings",
    "/settings",
    "Settings with a navigation of their own, labels beside the fields, and a danger zone.",
    {
      changed: {
        state: "Changed, not saved",
        shows: "The bar that says what was changed and saves all of it at once.",
      },
      "not-saved": {
        state: "Saving failed",
        shows:
          "The address is taken: at the field, and in the bar, which says that nothing is saved.",
      },
      leaving: {
        state: "Leaving without saving",
        shows: "Asks before changes are lost, with staying as the way out.",
      },
      deleting: {
        state: "Deleting the workspace",
        shows: "The hardest question there is: what is lost, in numbers, and the name to type.",
      },
      loading: { state: "Loading", shows: "The navigation works before the settings are there." },
    },
  ),
  ...page(
    "account",
    "Your account",
    "/account",
    "What takes effect at once, devices, tokens and the second factor of one person.",
    {
      "second-factor": {
        state: "Setting up a second factor",
        shows: "A picture for the phone, the same as text, and the code to prove that it worked.",
      },
      "new-token": {
        state: "A new token",
        shows: "A secret that is shown once, in a dialog that does not close by accident.",
      },
      unprotected: {
        state: "Without a second factor",
        shows: "Says what can happen and from when it is required.",
      },
    },
  ),
  ...page(
    "areas",
    "Areas",
    "/depots",
    "The same product for a workspace whose people each use another part of it: the areas in the bar, and beside the page only what belongs to one. Here the scanners of the depots, with one kept at the top.",
    {
      "single-page": {
        state: "An area of one page",
        route: "/",
        shows: "The overview has no sidebar. The areas stay where they are.",
      },
      none: {
        state: "In no area",
        route: "/account",
        shows: "The account of a person belongs to nobody's work, and no area is marked.",
      },
      crowded: {
        state: "More areas than room",
        shows:
          "Six more areas are switched on. The first ones and the current one stay, and a button has the others.",
      },
      "first-use": {
        state: "First use",
        shows: "No handheld yet: how one is paired.",
      },
      loading: { state: "Loading", shows: "The frame is there at once, and the rows follow." },
    },
  ),
  ...page(
    "sign-in",
    "Sign in",
    "/sign-in",
    "One question, with the company account as the other way in.",
    {
      refused: {
        state: "Refused",
        shows: "Does not say which of the two was wrong, and says what comes next.",
      },
      code: {
        state: "Second factor",
        route: "/sign-in/code",
        shows: "Six digits, with a way for those without their phone.",
      },
      "code-refused": {
        state: "Wrong code",
        route: "/sign-in/code",
        shows: "The code was not right. The field is ready for the next one.",
      },
    },
  ),
  ...page(
    "setup",
    "Set up",
    "/setup",
    "The first account of a new workspace, with a password that is measured while it is typed.",
    {
      "recovery-codes": {
        state: "Recovery codes",
        route: "/setup/codes",
        shows: "Codes that are shown once, and a box to tick before one can go on.",
      },
    },
  ),
  ...page(
    "join",
    "Join",
    "/join",
    "An invitation: who invites, into what, and the few things that are missing.",
    { expired: { state: "Expired", shows: "Whom to ask for a new one." } },
  ),
  ...page(
    "reset",
    "Forgot the password",
    "/reset",
    "Asks for the address, and says what will happen.",
    {
      sent: {
        state: "Link sent",
        shows: "Says the same whether the account exists or not.",
      },
      "new-password": {
        state: "New password",
        route: "/reset/new",
        shows: "Setting the new one, after the link in the mail.",
      },
      "too-weak": {
        state: "Password too weak",
        route: "/reset/new",
        shows: "The rule is said before, and the reason after.",
      },
    },
  ),
  ...page(
    "verify",
    "Address confirmed",
    "/verify",
    "The end of a link in a mail: done, and where to go.",
    {},
  ),
  ...page("problem", "Not found", "/nowhere", "An address that leads nowhere, inside the frame.", {
    "no-access": {
      state: "No access",
      route: "/vault/break-glass",
      shows: "What is closed, to whom it is open, and who can change that.",
    },
    failed: {
      state: "Failed",
      route: "/broken",
      shows: "A page that could not be drawn: whose mistake it is, and a number to refer to.",
    },
  }),
] as const;

export type ScreenId = (typeof screens)[number]["id"];

export const manifest: PageManifest = {
  name: "console",
  description:
    "Tarnwick, a console for the machines, monitors, alerts and secrets of a parcel service.",
  now,
  timeZone: "Europe/Berlin",
  locales: ["en", "zh-CN"],
  screens,
};
