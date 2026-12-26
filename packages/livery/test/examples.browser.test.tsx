/**
 * The examples of the documentation, used the way a person would. `pnpm generate` writes each
 * ```tsx block to docs.generated. Every one is shown here, and every one that does something has a
 * use below, so an example that only looks right does not stay.
 */
import "@openlinkos/livery/base.css";
import { LiveryProvider, Toasts } from "@openlinkos/livery";
import { type ComponentType, createElement, type ReactNode, StrictMode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

type Module = Readonly<Record<string, unknown>>;

const modules = import.meta.glob<Module>("./docs.generated/*.tsx", { eager: true });
const sources = import.meta.glob<string>("./docs.generated/*.tsx", {
  eager: true,
  query: "?raw",
  import: "default",
});
const nameOf = (path: string) => path.replace(/^.*\/(.*)\.tsx$/, "$1");
const examples = Object.entries(modules).map(([path, module]) => ({
  name: nameOf(path),
  module,
  code: sources[path] ?? "",
}));

const machines = ["api-1", "api-2", "db-1"].map((name, index) => ({
  id: name,
  name,
  region: ["Frankfurt", "Virginia", "Frankfurt"][index],
  owner: null,
  cpu: 10 * index,
}));
const moments = ["2026-05-04T08:00:00Z", "2026-05-04T09:00:00Z", "2026-05-04T10:00:00Z"];
const points = moments.map((at, index) => ({ at, value: index }));

/** What the examples expect that are functions of something. */
const given: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
  "app-shell-1": { page: "The page", current: "/machines" },
  "bulk-bar-1": {
    machines,
    total: 5,
    allIds: ["api-1", "api-2", "db-1", "db-2", "db-3"],
    restart: vi.fn(),
    remove: vi.fn(),
  },
  "bulk-bar-3": { count: 2 },
  "button-2": { name: "api-1", restart: vi.fn(async () => {}) },
  "checkbox-3": { machines },
  "code-3": { version: "2.4.1" },
  "command-palette-1": { onRestart: vi.fn() },
  "copy-button-3": { item: "db-1" },
  "date-time-input-1": { at: null, change: vi.fn() },
  "diff-3": {
    files: [{ path: "server/limits.ts", patch: "@@ -8 +8 @@\n-machines: 5\n+machines: 8\n" }],
  },
  "diff-1": { running: "a: 1\n", proposed: "a: 2\n", apply: vi.fn() },
  "empty-state-3": { load: vi.fn(async () => {}) },
  "filter-bar-1": { machines },
  "line-chart-2": { points },
  "line-chart-3": { passed: points, failed: points },
  "live-indicator-1": {
    connected: false,
    connecting: false,
    lastData: moments[0],
    connect: vi.fn(),
  },
  "log-viewer-1": { service: "api" },
  "log-viewer-4": {
    lines: [{ id: "1", text: "Started" }],
    hasEarlier: true,
    fetching: false,
    fetchEarlier: vi.fn(),
  },
  "log-viewer-5": { entries: [{ offset: 0, text: "Started" }] },
  "pagination-1": { total: 120 },
  "pagination-3": { events: [{ id: "1" }], hasMore: true, fetching: false, fetchMore: vi.fn() },
  "save-bar-1": { saved: "api", save: vi.fn(async () => {}) },
  "skeleton-1": { names: undefined },
  "stack-2": { alerts: 3 },
  "status-badge-1": { state: "up" },
  "table-1": { machines },
  "table-2": { keys: [{ id: "1", label: "Deploy", created: "4 May" }] },
  "table-3": {
    signIns: [{ id: "1", person: "Ada", moment: moments[0] }],
    sort: null,
    fetching: false,
    onSortChange: vi.fn(),
    reload: vi.fn(),
  },
  "table-4": { checks: [{ id: "1", name: "Certificate", service: "api", up: true }] },
  "table-5": {
    runs: [
      {
        id: "1",
        version: "v2.14.0",
        machines: 48,
        lines: [{ id: "1", text: "The disk is full." }],
      },
      { id: "2", version: "v2.13.6", machines: 48, lines: [] },
    ],
  },
  "table-6": {
    monitors: [
      { id: "1", name: "Shop", up: false, group: null },
      { id: "2", name: "Certificate", up: false, group: "1" },
      { id: "3", name: "Office", up: true, group: null },
      { id: "4", name: "Printer", up: true, group: "3" },
    ],
  },
  "terminal-1": { address: "ws://machine.test/" },
  "terminal-3": {
    size: { columns: 100, rows: 12 },
    onOutput: (give: (data: string) => void) => {
      give("db-primary $ ");
      return () => {};
    },
    onInput: vi.fn(),
  },
  "terminal-4": {
    from: 70,
    file: [
      { version: 2, width: 60, height: 8 },
      [0, "o", "db-primary $ "],
      [4.5, "o", "df -h /var/lib/postgresql\r\n"],
      [62, "o", "restarting\r\n"],
      [90, "o", "logout\r\n"],
    ]
      .map((line) => JSON.stringify(line))
      .join("\n"),
  },
  "terminal-6": { mine: { textSize: 18 }, children: "The page" },
  "time-range-input-1": { range: null, change: vi.fn(), load: vi.fn() },
  "toasts-1": { children: "The page" },
  "toasts-2": { archive: vi.fn(async () => {}), restore: vi.fn() },
};

/** Not something to show: what else the documents have as code. */
const others = ["style-package-1"];

/** What the server answers in an example, and what it was asked. */
const answer = vi.fn(
  async (_address: string, _request?: RequestInit): Promise<Response> => new Response("[]"),
);
class Socket {
  static last: Socket;
  readonly sent: string[] = [];
  open = false;
  onopen?: () => void;
  onmessage?: (event: { data: unknown }) => void;
  close = vi.fn();
  constructor() {
    Socket.last = this;
  }
  send(data: string) {
    if (!this.open) throw new DOMException("Still connecting", "InvalidStateError");
    this.sent.push(data);
  }
  accept() {
    this.open = true;
    this.onopen?.();
  }
}

class Request {
  static last: Request;
  readonly upload: { onprogress?: (at: { loaded: number; total: number }) => void } = {};
  open = vi.fn();
  send = vi.fn();
  constructor() {
    Request.last = this;
  }
}

let complaints: unknown[];
const complain = (...all: unknown[]) => complaints.push(all.map(String).join(" "));
const stay = (event: Event) => {
  if ((event.target as Element).closest("a")) event.preventDefault();
};
beforeEach(() => {
  complaints = [];
  vi.spyOn(console, "error").mockImplementation(complain);
  vi.spyOn(console, "warn").mockImplementation(complain);
  addEventListener("error", complain);
  addEventListener("unhandledrejection", complain);
  // The links lead to pages that are not there.
  document.addEventListener("click", stay, { capture: true });
  answer.mockReset();
  answer.mockImplementation(async () => new Response("[]"));
  vi.stubGlobal("fetch", answer);
  vi.stubGlobal("WebSocket", Socket);
  vi.stubGlobal("EventSource", Socket);
});
afterEach(() => {
  removeEventListener("error", complain);
  removeEventListener("unhandledrejection", complain);
  document.removeEventListener("click", stay, { capture: true });
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const isComponent = (value: unknown): value is ComponentType<object> => typeof value === "function";

async function show(name: string) {
  const example = examples.find((one) => one.name === name);
  if (!example) throw new Error(`the documents have no example ${name}`);
  const { module } = example;
  const component = Object.values(module).find(isComponent);
  const shown = component
    ? createElement(component, given[name] ?? {})
    : (module.example as ReactNode);
  const showsMessages = name === "toasts-1";
  await render(
    <StrictMode>
      <LiveryProvider>
        {shown}
        {!showsMessages && <Toasts />}
      </LiveryProvider>
    </StrictMode>,
  );
}

const button = (name: string | RegExp) => page.getByRole("button", { name, exact: true });
const press = (name: string | RegExp) => userEvent.click(button(name));
const field = (name: string) => page.getByRole("textbox", { name });
const said = (words: string | RegExp) => expect.element(page.getByText(words).first());
/** What a terminal shows comes to the page a while after it is drawn. */
const written = (words: string) =>
  expect.poll(() => document.body.textContent, { timeout: 4000 }).toContain(words);
const isGone = (role: "dialog" | "alertdialog") =>
  expect.poll(() => document.querySelector(`[role=${role}]`), { message: role }).toBe(null);
const hasFocus = (name: string) =>
  expect.poll(() => (document.activeElement as HTMLInputElement | null)?.name).toBe(name);
/** The address that the server was asked for last, and what it was sent. */
const asked = () => {
  const [address, request] = answer.mock.lastCall ?? [];
  const { method, body } = request ?? {};
  const sent = body instanceof FormData ? Object.fromEntries(body) : body;
  return [method ?? "GET", address, ...(sent === undefined ? [] : [sent])];
};
const called = (name: string, prop: string) =>
  vi.mocked(given[name]?.[prop] as () => void).mock.lastCall;

const uses: Readonly<Record<string, () => Promise<unknown>>> = {
  "bulk-bar-1": async () => {
    await userEvent.click(page.getByRole("checkbox", { name: "Select api-1" }));
    await userEvent.click(page.getByRole("checkbox", { name: "Select db-1" }));
    await press("Restart");
    expect(called("bulk-bar-1", "restart")).toEqual([["api-1", "db-1"]]);
    await press(/all 5/);
    await press("Delete");
    expect(called("bulk-bar-1", "remove")).toEqual([given["bulk-bar-1"]?.allIds]);
    await press(/^Clear/);
    await expect.poll(() => document.querySelectorAll("[role=toolbar]").length).toBe(0);
  },
  "button-2": async () => {
    await press("Restart api-1");
    expect(called("button-2", "restart")).toEqual([]);
    await expect.element(button("Restart api-1")).not.toHaveAttribute("aria-busy", "true");
  },
  "callout-3": async () => {
    await said(/You can compare/).toBeVisible();
    await press(/./);
    await expect.poll(() => document.body.textContent).not.toContain("You can compare");
  },
  "checkbox-3": async () => {
    const all = page.getByRole("checkbox", { name: "All machines" });
    await userEvent.click(page.getByRole("checkbox", { name: "api-2" }));
    await expect.element(all).toHaveAttribute("aria-checked", "mixed");
    await userEvent.click(all);
    await expect
      .poll(() => document.querySelectorAll('[role=checkbox][aria-checked="true"]').length)
      .toBe(4);
  },
  "collapsible-2": async () => {
    await press("Save");
    await said("Enter a port between 1 and 65535.").toBeVisible();
  },
  "combobox-3": async () => {
    answer.mockResolvedValue(new Response('[{"id":"bob","label":"Bob"}]'));
    await userEvent.fill(page.getByRole("combobox"), "bo");
    await userEvent.click(page.getByRole("option", { name: "Bob" }));
    expect(asked()).toEqual(["GET", "/api/people?words=bo"]);
    await expect.element(page.getByRole("combobox")).toHaveValue("Bob");
  },
  "command-palette-2": async () => {
    answer.mockResolvedValue(new Response('[{"id":"web-1","label":"web-1"}]'));
    const mod = /Mac/.test(navigator.platform) ? "Meta" : "Control";
    await userEvent.keyboard(`{${mod}>}k{/${mod}}`);
    await userEvent.fill(page.getByRole("combobox"), "web");
    await expect.element(page.getByRole("option", { name: "web-1" })).toBeVisible();
    expect(asked()).toEqual(["GET", "/api/machines?words=web"]);
  },
  "command-palette-3": async () => {
    const mod = /Mac/.test(navigator.platform) ? "Meta" : "Control";
    await userEvent.keyboard(`{${mod}>}k{/${mod}}`);
    await userEvent.fill(page.getByRole("combobox"), "web");
    await expect
      .element(page.getByRole("option", { name: "Create a machine “web”" }))
      .toBeVisible();
  },
  "confirm-dialog-1": async () => {
    await press("Delete machine");
    await userEvent.click(page.getByRole("alertdialog").getByRole("button", { name: /Delete/ }));
    await isGone("alertdialog");
    expect(asked()).toEqual(["DELETE", "/api/machines/api-gateway"]);
  },
  "confirm-dialog-2": async () => {
    answer.mockResolvedValue(new Response("", { status: 409 }));
    await press("Delete project");
    await userEvent.fill(page.getByRole("alertdialog").getByRole("textbox"), "production");
    await userEvent.keyboard("{Enter}");
    await said(/A deployment is running/).toBeVisible();
    // The example throws on purpose, and the reason is written down for whoever looks for it.
    expect(complaints.splice(0)).toEqual(["Error: The project was not deleted."]);
    answer.mockResolvedValue(new Response(""));
    await userEvent.keyboard("{Enter}");
    await isGone("alertdialog");
  },
  "confirm-dialog-3": async () => {
    await press("Delete machine");
    await userEvent.click(page.getByRole("alertdialog").getByRole("button", { name: /Delete/ }));
    await isGone("alertdialog");
  },
  "dialog-1": async () => {
    for (const send of [() => press("Add machine"), () => userEvent.keyboard("{Enter}")]) {
      await press("Add a machine");
      await userEvent.click(field("Name"));
      await userEvent.keyboard("web-1");
      await send();
      await isGone("dialog");
      expect(document.querySelector("[role=alertdialog]")).toBe(null);
    }
  },
  "dialog-3": async () => uses["confirm-dialog-3"]?.(),
  "drawer-1": async () => {
    await press("db-primary");
    await expect.element(page.getByRole("dialog", { name: "db-primary" })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await isGone("dialog");
  },
  "drawer-2": async () => {
    await press("Edit");
    await userEvent.fill(field("Label"), "Gateway 2");
    await press("Save changes");
    await isGone("dialog");
  },
  "empty-state-3": async () => {
    await press("Try again");
    expect(called("empty-state-3", "load")).toEqual([]);
  },
  "field-2": async () => {
    await userEvent.fill(field("Host"), "a b");
    await said(/A host name has no spaces/).toBeVisible();
  },
  "file-input-3": async () => {
    vi.stubGlobal("XMLHttpRequest", Request);
    const input = document.querySelector<HTMLInputElement>("input[type=file]");
    await userEvent.upload(input as HTMLElement, new File(["abc"], "db.tar.gz"));
    expect(Request.last.send).toHaveBeenCalledOnce();
    Request.last.upload.onprogress?.({ loaded: 1, total: 4 });
    await expect.element(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "25");
  },
  "filter-bar-1": async () => {
    const names = () => document.querySelectorAll("tbody tr").length;
    await userEvent.fill(page.getByRole("searchbox"), "api");
    await expect.poll(names).toBe(2);
    await userEvent.click(page.getByText("Region", { exact: true }));
    await userEvent.click(page.getByRole("option", { name: "Frankfurt" }));
    await expect.poll(names).toBe(1);
  },
  "form-1": async () => {
    await userEvent.fill(field("E-mail"), "ada@example.com");
    await press("Sign in");
    await expect.poll(asked).toEqual(["POST", "/api/sign-in", { email: "ada@example.com" }]);
  },
  "form-2": async () => {
    await press("Add machine");
    await hasFocus("name");
    await userEvent.keyboard("web-1");
    await press("Add machine");
    await hasFocus("host");
    await userEvent.keyboard("10.0.0.4{Enter}");
    await expect
      .poll(asked)
      .toEqual(["POST", "/api/machines", { name: "web-1", host: "10.0.0.4" }]);
  },
  "form-3": async () => {
    await userEvent.fill(field("Address"), "example.com");
    await press("Create monitor");
    const sent = { address: "example.com", failures: "2", team: "" };
    await expect.poll(asked).toEqual(["POST", "/api/monitors", sent]);
  },
  "form-4": async () => {
    answer.mockResolvedValue(new Response("", { status: 503 }));
    await press("Save");
    await said(/The name was not saved/).toBeVisible();
    answer.mockResolvedValue(new Response(""));
    await press("Save");
    await expect.poll(() => document.body.textContent).not.toContain("was not saved");
  },
  "form-5": async () => {
    await press("Save");
    await hasFocus("name");
    await said("Enter a name.").toBeVisible();
    await userEvent.keyboard("web-1");
    await press("Save");
    await expect.poll(() => document.body.textContent).not.toContain("Enter a name.");
  },
  "icon-button-2": async () => {
    await press("Follow the end of the log");
    await expect
      .element(button("Follow the end of the log"))
      .toHaveAttribute("aria-pressed", "false");
  },
  "list-detail-1": async () => {
    await userEvent.click(page.getByText("Disk almost full"));
    await said("No answer for 11 minutes.").toBeVisible();
  },
  "log-viewer-1": async () => {
    Socket.last.accept();
    Socket.last.onmessage?.({ data: '{"id":"1","text":"Listening on 8080"}' });
    await said("Listening on 8080").toBeVisible();
  },
  "menu-1": async () => {
    await press("More actions for api-gateway");
    await userEvent.click(page.getByRole("menuitem", { name: "Delete" }));
    await userEvent.click(page.getByRole("alertdialog").getByRole("button", { name: /Delete/ }));
    await isGone("alertdialog");
    expect(asked()).toEqual(["DELETE", "/api/machines/api-gateway"]);
  },
  "menu-2": async () => {
    await press("Columns");
    await userEvent.click(page.getByRole("menuitemcheckbox", { name: "Region" }));
    await press("Columns");
    await expect
      .element(page.getByRole("menuitemcheckbox", { name: "Region" }))
      .toHaveAttribute("aria-checked", "false");
  },
  "one-time-code-input-2": async () => {
    answer.mockResolvedValue(new Response("", { status: 401 }));
    await userEvent.click(page.getByRole("textbox").first());
    await userEvent.keyboard("123456");
    await said(/This code is not right/).toBeVisible();
    expect(asked()).toEqual(["POST", "/api/second-factor", "123456"]);
  },
  "page-2": async () => {
    await userEvent.fill(field("Name"), "web-1");
    await press("Create machine");
    await expect.poll(asked).toEqual(["POST", "/api/machines", { name: "web-1" }]);
  },
  "page-3": async () => {
    await userEvent.fill(field("E-mail"), "ada@example.com");
    await press("Sign in");
    await expect.poll(asked).toEqual(["POST", "/api/sign-in", { email: "ada@example.com" }]);
  },
  "pagination-1": async () => {
    await press(/next/i);
    await said(/51.*100/).toBeVisible();
  },
  "popover-2": async () => {
    await press("Rename api-gateway");
    await userEvent.fill(field("Name"), "gateway");
    await userEvent.keyboard("{Enter}");
    await isGone("dialog");
    await expect.element(button("Rename gateway")).toBeVisible();
  },
  "save-bar-1": async () => {
    await userEvent.fill(field("Name"), "gateway");
    await press("Discard");
    await expect.element(field("Name")).toHaveValue("api");
    await userEvent.fill(field("Name"), "gateway");
    await press("Save changes");
    expect(called("save-bar-1", "save")).toEqual(["gateway"]);
  },
  "save-bar-2": () => press("Save and restart"),
  "save-bar-4": () => press("Save changes"),
  "search-input-1": async () => {
    await userEvent.fill(page.getByRole("searchbox"), "DB");
    await expect.poll(() => document.querySelectorAll("li").length).toBe(2);
  },
  "secret-input-2": async () => {
    const input = document.querySelector<HTMLInputElement>("input");
    await userEvent.fill(input as HTMLElement, "short");
    await said(/weak/i).toBeVisible();
    await press(/generate/i);
    await said(/strong/i).toBeVisible();
  },
  "select-3": async () => {
    await userEvent.click(page.getByRole("combobox"));
    await userEvent.click(page.getByRole("option", { name: "Databases" }));
    await expect.element(page.getByRole("combobox")).toHaveTextContent("Databases");
  },
  "switch-2": async () => {
    answer.mockResolvedValue(new Response("", { status: 503 }));
    await userEvent.click(page.getByRole("switch"));
    await said("The server did not answer. Nothing has changed.").toBeVisible();
    await expect.element(page.getByRole("switch")).toHaveAttribute("aria-checked", "false");
  },
  "table-2": async () => {
    await userEvent.click(page.getByRole("checkbox", { name: "Select Deploy" }));
    await expect
      .element(page.getByRole("row", { name: /Deploy/ }))
      .toHaveAttribute("aria-selected", "true");
  },
  "table-5": async () => {
    await press("Details of v2.14.0");
    await said("The disk is full.").toBeVisible();
    expect(page.getByRole("button", { name: "Details of v2.13.6" }).elements()).toEqual([]);
  },
  "table-6": async () => {
    await said("Certificate").toBeVisible();
    await press("Rows under Office");
    await said("Printer").toBeVisible();
    await press("Rows under Shop");
    await expect.poll(() => document.body.textContent).not.toContain("Certificate");
  },
  "tag-2": async () => {
    await press("Remove eu-central");
    await expect.poll(() => document.body.textContent).not.toContain("eu-central");
  },
  "terminal-1": async () => {
    await expect.poll(() => document.querySelector("textarea")).toBeTruthy();
    await expect.poll(() => Socket.last?.onopen).toBeTruthy();
    // It becomes narrower while the machine has not answered.
    const { style } = document.querySelector('[data-livery="terminal"]') as HTMLElement;
    style.inlineSize = "480px";
    await new Promise((resolve) => setTimeout(resolve, 300));
    const socket = Socket.last;
    socket.accept();
    const size = JSON.parse(socket.sent[0] ?? "{}");
    expect(size.columns, "the size that the machine is told first").toBeGreaterThan(20);
    expect(size.columns).toBeLessThan(80);
    style.inlineSize = "640px";
    await expect.poll(() => JSON.parse(socket.sent.at(-1) ?? "{}").columns).not.toBe(size.columns);
    socket.onmessage?.({ data: new TextEncoder().encode("web-01 $ ").buffer });
    await userEvent.click(page.getByRole("textbox"));
    await userEvent.keyboard("ls");
    expect(socket.sent.slice(-2).join(""), "what is typed").toBe("ls");
  },
  "terminal-2": async () => {
    await written("Booting");
    await press("Try again");
  },
  "terminal-3": async () => {
    await written("db-primary $");
    await press("Check the database");
    expect(called("terminal-3", "onInput")).toEqual(["systemctl status postgresql"]);
    await expect.poll(() => document.activeElement?.tagName).toBe("TEXTAREA");
  },
  "terminal-4": async () => {
    await written("restarting");
    expect(document.body.textContent).not.toContain("logout");
    const command = page.getByRole("combobox", { name: "Go to…" });
    await expect.element(command).toHaveValue("sudo systemctl restart postgresql");
  },
  "terminal-7": () => written("web-01"),
  "text-input-4": async () => {
    await userEvent.fill(field("Host"), "10.0.0.4");
    await expect.element(field("Host")).toHaveValue("10.0.0.4");
  },
  "timeline-3": async () => {
    await press("Show older entries");
    await said("Created").toBeVisible();
  },
  "toasts-2": async () => {
    await press("Archive");
    await press("Undo");
    expect(called("toasts-2", "restore")).toEqual([]);
  },
  "tree-2": async () => {
    await userEvent.click(page.getByText("logs"));
    await said("2026-03-01.log").toBeVisible();
  },
  "tree-3": async () => {
    const star = page.getByRole("button", { name: "web-2 is a favourite" });
    await userEvent.click(star);
    await expect.element(star).toHaveAttribute("aria-pressed", "true");
  },
  "tree-4": async () => {
    await userEvent.keyboard("{Tab} ");
    await said("2 machines").toBeVisible();
  },
};

const doesSomething = /\buse(State|Ref|Effect)\b|\bsubmit\b|\bonSubmit\b|\boutput=|\bonConfirm\b/;

test("every example is shown, and every one that does something is used", () => {
  const names = examples.map(({ name }) => name);
  expect(names.length).toBeGreaterThan(200);
  for (const name of [...Object.keys(uses), ...Object.keys(given), ...others]) {
    expect(names, "the examples").toContain(name);
  }
  const withProps = examples.filter(
    ({ module }) => (Object.values(module).find(isComponent)?.length ?? 0) > 0,
  );
  expect(
    withProps.map(({ name }) => name).filter((name) => !given[name] && !others.includes(name)),
  ).toEqual([]);
  const unused = examples.filter(
    ({ name, code }) => doesSomething.test(code) && !uses[name] && !others.includes(name),
  );
  // What it does cannot be seen in it: it loads something when the time changes.
  expect(unused.map(({ name }) => name)).toEqual(["time-range-input-1"]);
});

test.each(examples.filter(({ name }) => !others.includes(name)))("$name", async ({ name }) => {
  await show(name);
  await uses[name]?.();
  await new Promise(requestAnimationFrame);
  expect(complaints, "errors and warnings").toEqual([]);
});
