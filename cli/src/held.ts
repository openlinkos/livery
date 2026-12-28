import type { BrowserContext, Request } from "playwright";
import { paths } from "./project.ts";
import { count, list } from "./say.ts";

/** What was kept from the server while a command looked at an application, such as "POST /api/orders". */
export interface Held {
  /** A page sent it by itself while it was opened. */
  opening: string[];
  /** It came after that: from a press, a key or a clock of the page. */
  after: string[];
}

export const nothingHeld = (): Held => ({ opening: [], after: [] });
export const together = (all: Held[]): Held => {
  const sorted = (of: keyof Held) => [...new Set(all.flatMap((one) => one[of]))].sort();
  const opening = sorted("opening");
  return { opening, after: sorted("after").filter((one) => !opening.includes(one)) };
};

export interface GuardWishes {
  /** Requests that only read although they are none with GET, as the project names them. */
  reads?: string[] | undefined;
  /** Everything is let through, because somebody has said so: for signing in, and for flows with data for trying. */
  send?: boolean | undefined;
  /** What was held back is written down here as well. */
  held?: Held | undefined;
}

export interface Guard {
  /** What was held back in this window. */
  held: string[];
  /** Calls this with every request and message that would change something, held back or not. */
  listen: (hears: (said: string) => void) => void;
  /** The page stands. What is sent from now on comes from somebody who uses it. */
  stands: () => void;
}

/** The same path for every object of a kind. */
export const withoutIds = (path: string) =>
  path
    .split("/")
    .map((part) =>
      /\d/.test(part) && part.length > 2 ? ":one" : /^\d+$/.test(part) ? ":one" : part,
    )
    .join("/");

/** What a request carries, by its names, so that two interfaces can be compared. */
function carried(body: string | null): string {
  if (!body) return "";
  try {
    const value = JSON.parse(body) as unknown;
    const names = typeof value === "object" && value !== null ? Object.keys(value).sort() : [];
    return names.length > 0 ? ` with ${names.join(", ")}` : "";
  } catch {
    const form = [...body.matchAll(/name="([^"]+)"/g)].map((one) => one[1] ?? "");
    const names = form.length > 0 ? form : [...new URLSearchParams(body).keys()];
    return names.length > 0 && names.every((one) => /^[\w.[\]-]+$/.test(one))
      ? ` with ${[...new Set(names)].sort().join(", ")}`
      : "";
  }
}

/**
 * What a page sends while it goes away leaves the browser without anybody being asked, so it is stopped in the page.
 * It is sent there as text, and knows nothing of this file.
 */
function staying() {
  const kept = "livery-held";
  const { fetch: real, setTimeout: later } = window;
  const { __liveryHeld: report } = window as { __liveryHeld?: (said: string) => unknown };
  let isLeaving = false;
  /** Nobody hears a page any more that goes away, so the next one says it. */
  const tell = (method: string, url: string | URL) => {
    const said = `${method} ${new URL(url, location.href).pathname}`;
    try {
      sessionStorage.setItem(kept, `${sessionStorage.getItem(kept) ?? ""}${said}\n`);
    } catch {
      // A page without storage has nobody to tell. It is held back all the same.
    }
  };
  try {
    const said = sessionStorage.getItem(kept);
    if (said) for (const one of said.trim().split("\n")) report?.(one);
    sessionStorage.removeItem(kept);
  } catch {
    // There is no storage here.
  }
  window.addEventListener(
    "pagehide",
    () => {
      isLeaving = true;
    },
    true,
  );
  window.addEventListener(
    "beforeunload",
    () => {
      isLeaving = true;
      // The page can still ask whether one wants to leave, and then it stays.
      later(() => {
        isLeaving = false;
      }, 0);
    },
    true,
  );
  window.fetch = (...words) => {
    const [to, how] = words;
    const isRequest = to instanceof Request;
    const method = (how?.method ?? (isRequest ? to.method : "GET")).toUpperCase();
    if (!isLeaving || ["GET", "HEAD", "OPTIONS"].includes(method)) return real(...words);
    tell(method, isRequest ? to.url : to);
    return Promise.reject(new TypeError("Failed to fetch"));
  };
  navigator.sendBeacon = (url, body) => {
    if (isLeaving) tell("POST", url);
    // As a request it can be seen, and held back or let through like every other.
    else real(url, { method: "POST", body: body ?? null }).catch(() => undefined);
    return true;
  };
}

const isMutation = (body: string | null) => /\bmutation\b/.test(body ?? "");

/** GraphQL asks with a POST, and says in its text whether it only reads. */
function isQuery(body: string | null): boolean {
  if (isMutation(body)) return false;
  try {
    const all = [JSON.parse(body ?? "") as unknown].flat() as { query?: unknown }[];
    return (
      all.length > 0 &&
      all.every(
        ({ query }) =>
          typeof query === "string" &&
          /^\s*(#.*\n\s*)*((query|subscription|fragment)\b[^{]*)?\{[\s\S]*\}\s*$/.test(query),
      )
    );
  } catch {
    return false;
  }
}

/** Whether a name of `reads` means this: "POST /api/search", "POST /api/orders/:one/preview" or "POST /rpc/*". */
const isNamed = (reads: string[], method: string, path: string) =>
  reads.some((one) => {
    const [wanted = "", at = ""] = one.trim().split(/\s+/);
    if (wanted.toLowerCase() !== method.toLowerCase()) return false;
    const pattern = at
      .split(/(:one|\*$)/)
      .map((part) =>
        part === ":one"
          ? "[^/]+"
          : part === "*"
            ? ".*"
            : part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      )
      .join("");
    return new RegExp(`^${pattern}$`).test(path);
  });

/** Sockets of a server for development, over which a page hears that a file has changed. */
const isOfTools = (url: string) => /webpack-hmr|sockjs-node|livereload|\/\?token=[\w-]+$/.test(url);

/**
 * Keeps everything from the server that would change something there, whoever in the window sends it: the page, a
 * form, a worker, another window that it opens. It is there before the first page is, and it is the only place that
 * lets a request through.
 */
export async function guard(
  context: BrowserContext,
  { reads = [], send = false, held }: GuardWishes,
): Promise<Guard> {
  const listeners: ((said: string) => void)[] = [];
  let isOpening = true;
  const own: string[] = [];
  const add = (all: string[] | undefined, one: string) => {
    if (all && !all.includes(one)) all.push(one);
  };
  const hold = (what: string) => {
    add(own, what);
    add(isOpening ? held?.opening : held?.after, what);
  };
  const hear = (said: string) => {
    for (const one of listeners) one(said);
  };

  const isRead = (request: Request, path: string) => {
    const body = request.postData();
    return isQuery(body) || (isNamed(reads, request.method(), path) && !isMutation(body));
  };
  await context.route("**/*", async (route, request) => {
    const method = request.method();
    // By the rules of the web these change nothing, so an address can be opened.
    if (["GET", "HEAD", "OPTIONS"].includes(method)) return route.continue().catch(() => undefined);
    const { pathname } = new URL(request.url());
    const what = `${method} ${withoutIds(pathname)}`;
    hear(`${what}${carried(request.postData())}`);
    if (send || isRead(request, pathname)) return route.continue().catch(() => undefined);
    hold(what);
    // After an answer without anything in it a page stays where it is. After none it would be gone, with its form.
    const work = request.isNavigationRequest() ? route.fulfill({ status: 204 }) : route.abort();
    return work.catch(() => undefined);
  });

  if (!send) {
    await context.exposeBinding("__liveryHeld", (_, said: string) => {
      const what = withoutIds(said);
      hear(what);
      hold(what);
    });
    await context.addInitScript(staying);
  }

  // A socket can carry anything, and with some servers it changes something that it was opened at all.
  await context.routeWebSocket?.(/./, (socket) => {
    const { pathname } = new URL(socket.url());
    const what = `WebSocket ${withoutIds(pathname)}`;
    const isLetIn = isNamed(reads, "WebSocket", pathname);
    const server =
      send || isLetIn || isOfTools(socket.url()) ? socket.connectToServer() : undefined;
    // The page has a socket that is open and on which nobody answers.
    if (isOfTools(socket.url())) return;
    if (!isOpening) hear(what);
    if (!server) hold(what);
    socket.onMessage((message) => {
      if (!isOpening) hear(`${what}${carried(String(message))}`);
      // What a page says while it comes asks for its data.
      if (server && (send || isOpening)) server.send(message);
      else hold(what);
    });
  });

  return {
    held: own,
    listen: (hears) => listeners.push(hears),
    stands: () => {
      isOpening = false;
    },
  };
}

/** Says what was held back, for the end of a report. Nothing when there was nothing. */
export function heldText({ opening, after }: Held, most = 12): string[] {
  const some = (all: string[]) =>
    all.length > most
      ? `${all.slice(0, most).join(", ")} and ${all.length - most} more`
      : list(all);
  if (opening.length + after.length === 0) return [];
  return [
    `Kept from the server, because it would have changed something there: ${count(opening.length + after.length, "kind")} of requests.`,
    ...(after.length > 0 ? [`  After a press: ${some(after)}`] : []),
    ...(opening.length > 0
      ? [
          `  While pages opened: ${some(opening)}`,
          `  A page that shows what one of these answers was looked at without it. When it only reads, name it in ${paths.project}: { "reads": ["${opening[0]}"] }`,
        ]
      : []),
  ];
}
