/**
 * The two functions here run in the browser, before anything of the application does. They are sent there as text and
 * know nothing of this file. Each stops what `guard` would not see in the network.
 */

/** Requests to this address are for `guard`, and never leave the browser. */
export const door = "/livery-held";

/**
 * In a page: what it sends while it goes away leaves the browser without anybody being asked. And a worker is given
 * `inWorker` before its own words, because a socket that it opens is seen by nobody.
 */
export function inPage({ door, first }: { door: string; first: string }) {
  const kept = "livery-held";
  const { fetch: real, setTimeout: later, XMLHttpRequest: Asking, Worker: RealWorker } = window;
  // As they are now. The application, and what counts its requests, put others in their place.
  const { open, send } = Asking.prototype as {
    open: (method: string, url: string, isLater: boolean) => void;
    send: () => void;
  };
  /**
   * The page that is going away, and not only that one is: a new window is empty at first, and the page of its
   * address comes into the same one, where all of this is still there.
   */
  let left: Document | undefined;
  const isLeaving = () => left === document;

  /** Goes on only when `guard` has heard it, so that it knows of a worker before that is loaded. */
  const knock = (query: string) => {
    const asking = new Asking();
    open.call(asking, "GET", `${location.origin}${door}?${query}`, false);
    send.call(asking);
    if (asking.status !== 204) throw new Error("Nobody has heard it.");
  };
  const tell = (said: string) => {
    if (!isLeaving())
      try {
        knock(`said=${encodeURIComponent(said)}`);
        return;
      } catch {
        // The page may not ask anybody. Then the next one says it.
      }
    try {
      sessionStorage.setItem(kept, `${sessionStorage.getItem(kept) ?? ""}${said}\n`);
    } catch {
      // A page without storage has nobody to tell. It is held back all the same.
    }
  };
  const pathOf = (url: string | URL) => new URL(url, location.href).pathname;
  try {
    const said = sessionStorage.getItem(kept);
    sessionStorage.removeItem(kept);
    if (said) for (const one of said.trim().split("\n")) tell(one);
  } catch {
    // There is no storage here.
  }

  window.addEventListener(
    "pagehide",
    () => {
      left = document;
    },
    true,
  );
  window.addEventListener(
    "beforeunload",
    () => {
      left = document;
      // The page can still ask whether one wants to leave, and then it stays.
      later(() => {
        left = undefined;
      }, 0);
    },
    true,
  );
  window.fetch = (...words) => {
    const [to, how] = words;
    const isRequest = to instanceof Request;
    const method = (how?.method ?? (isRequest ? to.method : "GET")).toUpperCase();
    if (!isLeaving() || ["GET", "HEAD", "OPTIONS"].includes(method)) return real(...words);
    tell(`${method} ${pathOf(isRequest ? to.url : to)}`);
    return Promise.reject(new TypeError("Failed to fetch"));
  };
  navigator.sendBeacon = (url, body) => {
    if (isLeaving()) tell(`POST ${pathOf(url)}`);
    // As a request it can be seen, and held back or let through like every other.
    else real(url, { method: "POST", body: body ?? null }).catch(() => undefined);
    return true;
  };

  /** One that never says anything. The page has it, and nothing runs in it. */
  const still = (name: string, url: string | URL) => {
    tell(`${name} ${pathOf(url)}`);
    const { port1, port2 } = new MessageChannel();
    return Object.assign(port1, { port: port2, terminate: () => port1.close(), onerror: null });
  };
  const texts = new Map<string, Blob>();
  const { createObjectURL } = URL;
  URL.createObjectURL = (of) => {
    const url = createObjectURL.call(URL, of);
    if (of instanceof Blob && /javascript|^$/.test(of.type)) texts.set(url, of);
    return url;
  };
  if (RealWorker)
    window.Worker = new Proxy(RealWorker, {
      construct(Real, [to, how]: [string | URL, WorkerOptions?]) {
        const url = new URL(to, location.href).href;
        const text = texts.get(url);
        if (text) return new Real(createObjectURL.call(URL, new Blob([first, text], text)), how);
        try {
          knock(`worker=${encodeURIComponent(url)}`);
        } catch {
          return still("Worker", url);
        }
        return new Real(to, how);
      },
    });
  // Several pages share it, and none of them can be asked what it sends.
  if (window.SharedWorker)
    window.SharedWorker = new Proxy(window.SharedWorker, {
      construct: (_, [to]: [string | URL]) => still("SharedWorker", to),
    });
  Reflect.deleteProperty(window, "WebTransport");
}

/** In a worker, also in one that answers for the network. A module can come here as well that a page has loaded. */
export function inWorker(door: string) {
  const scope = globalThis as unknown as Record<string, unknown> & typeof globalThis;
  if (typeof document !== "undefined" || scope.liveryIsHere) return;
  scope.liveryIsHere = true;
  const { fetch: real, setTimeout: later } = globalThis;
  const pathOf = (url: string | URL) => {
    try {
      return new URL(url, location.href).pathname;
    } catch {
      return String(url);
    }
  };
  const tell = (name: string, url: string | URL) =>
    real(
      `${location.origin}${door}?said=${encodeURIComponent(`${name} ${pathOf(url)} in a worker`)}`,
    ).catch(() => undefined);

  /** It is open, and nobody answers. */
  class Still extends EventTarget {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSING = 2;
    static CLOSED = 3;
    url: string;
    readyState = 0;
    bufferedAmount = 0;
    binaryType = "blob";
    protocol = "";
    extensions = "";
    onopen: ((event: Event) => void) | null = null;
    onclose: ((event: Event) => void) | null = null;
    onmessage = null;
    onerror = null;
    constructor(url: string | URL) {
      super();
      this.url = String(url);
      tell("WebSocket", url);
      this.addEventListener("open", (event) => this.onopen?.(event));
      this.addEventListener("close", (event) => this.onclose?.(event));
      later(() => this.turn(1, "open"), 0);
    }
    turn(state: number, name: "open" | "close") {
      if (this.readyState >= state) return;
      this.readyState = state;
      this.dispatchEvent(new Event(name));
    }
    send() {}
    close() {
      later(() => this.turn(3, "close"), 0);
    }
  }
  Object.assign(scope, { WebSocket: Still });
  Reflect.deleteProperty(scope, "WebTransport");
  // The words of a worker that comes from here pass nobody who could put these before them.
  if (scope.Worker)
    scope.Worker = new Proxy(scope.Worker, {
      construct(_, [to]: [string | URL]) {
        tell("Worker", to);
        return Object.assign(new MessageChannel().port1, { terminate() {}, onerror: null });
      },
    });
}
