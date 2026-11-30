/**
 * A Chrome DevTools Protocol client over WebSocket, to one Chrome per test
 * worker. Unlike Bun.WebView it pipelines commands (many in flight per tab)
 * and creates browser contexts, so tests need share no storage.
 */
import {
  constants,
  existsSync,
  mkdtempSync,
  openSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Bun.WebView's spawn flags, plus Playwright's headless switches that change
// what pages see: no scrollbars in layout, and a fine pointer that hovers.
const CHROME_ARGS = [
  "--headless",
  // Playwright's default (chromiumSandbox: false): Ubuntu 24.04 runners
  // block the user namespaces Chrome's sandbox needs.
  "--no-sandbox",
  "--remote-debugging-port=0",
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-gpu",
  "--disable-extensions",
  "--disable-background-networking",
  "--disable-background-timer-throttling",
  "--disable-backgrounding-occluded-windows",
  "--disable-renderer-backgrounding",
  "--disable-ipc-flooding-protection",
  "--hide-scrollbars",
  "--mute-audio",
  "--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4",
  "--force-color-profile=srgb",
  "--disable-features=Translate,AcceptCHFrame,MediaRouter,OptimizationHints",
  "--disable-back-forward-cache",
  "--disable-popup-blocking",
];

/**
 * Playwright's chrome-headless-shell, the browser CI runs. An installed
 * Google Chrome renders differently. `E2E_CHROME_PATH` overrides it.
 */
function chromePath() {
  if (process.env.E2E_CHROME_PATH) return process.env.E2E_CHROME_PATH;
  const home = process.env.HOME ?? "";
  const caches = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    join(home, "Library/Caches/ms-playwright"),
    join(home, ".cache/ms-playwright"),
  ].filter(Boolean) as string[];
  const glob = new Bun.Glob(
    "chromium_headless_shell-*/chrome-headless-shell-*/chrome-headless-shell",
  );
  // Each platform has only its own cache directory.
  for (const cache of caches.filter((dir) => existsSync(dir))) {
    const found = [...glob.scanSync({ cwd: cache, onlyFiles: true })].sort();
    if (found.length) return join(cache, found[found.length - 1]);
  }
  throw new Error(
    "No chrome-headless-shell: run `bunx playwright install --only-shell chromium` or set E2E_CHROME_PATH",
  );
}

// E2E_CDP_DEBUG=1 logs each command and its reply, to find one that hangs.
const DEBUG = !!process.env.E2E_CDP_DEBUG;
const PROFILE_PREFIX = "e2e-chrome-";
const PROFILE_PID = /^e2e-chrome-(\d+)-/;

/**
 * Deletes the profiles of runs that have exited. A run's own exit can't: Chrome
 * still writes to its profile while it shuts down.
 */
function sweepProfiles() {
  const dir = tmpdir();
  for (const name of readdirSync(dir)) {
    const pid = Number(PROFILE_PID.exec(name)?.[1]);
    if (!pid || pid === process.pid) continue;
    try {
      process.kill(pid, 0);
    } catch {
      rmSync(join(dir, name), { recursive: true, force: true });
    }
  }
}

type Message = {
  id?: number;
  method?: string;
  params?: unknown;
  result?: unknown;
  error?: { message: string };
  sessionId?: string;
};

type Listener = (params: unknown) => void;

export class Session {
  private listeners = new Map<string, Set<Listener>>();
  readonly connection: Connection;
  readonly id: string;
  constructor(connection: Connection, id: string) {
    this.connection = connection;
    this.id = id;
  }
  send<T = Record<string, unknown>>(method: string, params?: object) {
    return this.connection.send<T>(method, params, this.id);
  }
  on(event: string, fn: Listener) {
    let set = this.listeners.get(event);
    if (!set) this.listeners.set(event, (set = new Set()));
    set.add(fn);
  }
  off(event: string, fn: Listener) {
    this.listeners.get(event)?.delete(fn);
  }
  /** The next `event`, optionally the next that passes `test`. */
  once(event: string, test: (params: never) => boolean = () => true) {
    return new Promise<unknown>((resolve) => {
      const fn = (params: unknown) => {
        if (!test(params as never)) return;
        this.off(event, fn);
        resolve(params);
      };
      this.on(event, fn);
    });
  }
  dispatch(event: string, params: unknown) {
    for (const fn of this.listeners.get(event) ?? []) fn(params);
  }
}

/** The DevTools URL of this worker's Chrome for `key`, if it still runs. */
function runningBrowser(key: string) {
  const dir = tmpdir();
  for (const name of readdirSync(dir)) {
    if (!name.startsWith(`${PROFILE_PREFIX}${process.pid}-`)) continue;
    const profile = join(dir, name);
    const keyFile = join(profile, "key");
    const portFile = join(profile, "DevToolsActivePort");
    if (!existsSync(keyFile) || !existsSync(portFile)) continue;
    if (readFileSync(keyFile, "utf8") !== key) continue;
    const [port, path] = readFileSync(portFile, "utf8").split("\n");
    if (port && path) return { profile, url: `ws://127.0.0.1:${port}${path}` };
  }
  return null;
}

/**
 * Starts a Chrome that lives as long as this process and returns its
 * DevTools URL. Under `bun test --parallel` each test file gets fresh
 * modules and environment but the same worker process, so the files a
 * worker runs find its browser by the profile directory, named after the
 * worker's pid, as a Playwright worker keeps one browser. Starting Chrome
 * for each file took about half a second.
 *
 * `bun test` kills the processes a file leaves running, so Chrome starts
 * from a shell that has already exited. Its watchdog waits on a FIFO this
 * process holds open and never closes, and kills Chrome at EOF, which
 * comes only when the worker exits, however it exits.
 */
async function browserUrl(args: string[]) {
  const key = args.join(" ");
  const running = runningBrowser(key);
  if (running) return running;
  sweepProfiles();
  const profile = mkdtempSync(
    join(tmpdir(), `${PROFILE_PREFIX}${process.pid}-`),
  );
  writeFileSync(join(profile, "key"), key);
  const fifo = join(profile, "alive");
  Bun.spawnSync(["mkfifo", fifo]);
  Bun.spawnSync(
    [
      "/bin/sh",
      "-c",
      // Chrome's stderr goes to the profile, for the error if it never starts.
      '( f=$1; shift; "$@" 2> "$f.log" & c=$!; cat "$f" > /dev/null; kill $c ) > /dev/null 2>&1 &',
      "sh",
      fifo,
      chromePath(),
      ...args,
      `--user-data-dir=${profile}`,
    ],
    { stdio: ["ignore", "ignore", "ignore"] },
  );
  const deadline = Date.now() + 30_000;
  // Opening the write end without a reader fails, so wait for the watchdog.
  for (;;) {
    try {
      openSync(fifo, constants.O_WRONLY | constants.O_NONBLOCK);
      break;
    } catch {
      if (Date.now() > deadline)
        throw new Error("Chrome's watchdog never started");
      await Bun.sleep(5);
    }
  }
  // Chrome writes its port and browser path once it listens.
  for (;;) {
    const found = runningBrowser(key);
    if (found?.profile === profile) return found;
    if (Date.now() > deadline) {
      const log = existsSync(`${fifo}.log`)
        ? readFileSync(`${fifo}.log`, "utf8")
            .trim()
            .split("\n")
            .slice(-10)
            .join("\n")
        : "";
      throw new Error(`Chrome never listened${log ? `:\n${log}` : ""}`);
    }
    await Bun.sleep(10);
  }
}

export class Connection {
  private nextId = 0;
  private pending = new Map<
    number,
    { resolve: (v: never) => void; reject: (e: Error) => void; method: string }
  >();
  private sessions = new Map<string, Session>();
  // The browser outlives this file, so its contexts must not.
  private contexts = new Set<string>();
  private socket: Promise<WebSocket>;
  private closed = false;

  constructor(args: string[] = CHROME_ARGS) {
    this.socket = this.open(args);
  }

  private async open(args: string[], retry = true): Promise<WebSocket> {
    const { profile, url } = await browserUrl(args);
    const socket = new WebSocket(url);
    try {
      await new Promise((resolve, reject) => {
        socket.onopen = resolve;
        socket.onerror = () => reject(new Error(`no Chrome at ${url}`));
      });
    } catch (e) {
      // A Chrome that died since an earlier file started it: start another.
      if (!retry) throw e;
      rmSync(profile, { recursive: true, force: true });
      return this.open(args, false);
    }
    socket.onmessage = (event) =>
      this.receive(JSON.parse(event.data as string) as Message);
    socket.onclose = () => this.fail("Chrome closed the connection");
    return socket;
  }

  private receive(message: Message) {
    if (message.id !== undefined) {
      const call = this.pending.get(message.id);
      if (!call) return;
      this.pending.delete(message.id);
      if (DEBUG) console.error(`cdp ← ${message.id} ${call.method}`);
      if (message.error)
        call.reject(new Error(`${call.method}: ${message.error.message}`));
      else call.resolve(message.result as never);
      return;
    }
    if (!message.method) return;
    if (DEBUG && message.method.startsWith("Page."))
      console.error(`cdp ⇠ ${message.method}`);
    if (message.method === "Target.detachedFromTarget") {
      const { sessionId } = message.params as { sessionId: string };
      this.sessions.get(sessionId)?.dispatch("detached", {});
      this.sessions.delete(sessionId);
    }
    const target = message.sessionId
      ? this.sessions.get(message.sessionId)
      : undefined;
    target?.dispatch(message.method, message.params);
  }

  private fail(reason: string) {
    this.closed = true;
    for (const call of this.pending.values()) call.reject(new Error(reason));
    this.pending.clear();
  }

  send<T = Record<string, unknown>>(
    method: string,
    params: object = {},
    sessionId?: string,
  ): Promise<T> {
    if (this.closed)
      return Promise.reject(new Error(`${method}: Chrome is closed`));
    const id = ++this.nextId;
    const message = JSON.stringify({ id, method, params, sessionId });
    if (method === "Target.disposeBrowserContext")
      this.contexts.delete(
        (params as { browserContextId: string }).browserContextId,
      );
    return new Promise<T>((resolve, reject) => {
      const settle = (result: T) => {
        if (method === "Target.createBrowserContext")
          this.contexts.add(
            (result as { browserContextId: string }).browserContextId,
          );
        resolve(result);
      };
      this.pending.set(id, {
        resolve: settle as (v: never) => void,
        reject,
        method,
      });
      if (DEBUG) console.error(`cdp → ${id} ${method}`);
      // In order: an awaited socket resolves its callbacks first-in first-out.
      this.socket.then((socket) => socket.send(message), reject);
    });
  }

  /** A tab in `browserContextId`, attached with a flat session. */
  async newTarget(browserContextId: string) {
    const { targetId } = await this.send<{ targetId: string }>(
      "Target.createTarget",
      { url: "about:blank", browserContextId },
    );
    const { sessionId } = await this.send<{ sessionId: string }>(
      "Target.attachToTarget",
      { targetId, flatten: true },
    );
    const session = new Session(this, sessionId);
    this.sessions.set(sessionId, session);
    return { session, targetId };
  }

  /**
   * Disconnects once the calls in flight settle (a context's disposal at the
   * end of a file); the browser stays up for the worker's next file.
   */
  async close() {
    if (this.closed) return;
    const deadline = Date.now() + 2_000;
    while (this.pending.size && Date.now() < deadline) await Bun.sleep(5);
    await Promise.all(
      [...this.contexts].map((browserContextId) =>
        this.send("Target.disposeBrowserContext", { browserContextId }).catch(
          () => {},
        ),
      ),
    );
    this.closed = true;
    await this.socket.then((socket) => socket.close()).catch(() => {});
  }
}

const shared = new Map<string, Connection>();

/**
 * This file's connection to the worker's Chrome, and
 * one more per set of default flags a file leaves out
 * (`test.use({ launchOptions: { ignoreDefaultArgs } })`).
 */
export function connection(ignoreDefaultArgs: string[] = []) {
  const key = [...ignoreDefaultArgs].sort().join(" ");
  let conn = shared.get(key);
  if (!conn) {
    conn = new Connection(
      CHROME_ARGS.filter((a) => !ignoreDefaultArgs.includes(a)),
    );
    shared.set(key, conn);
  }
  return conn;
}

/** Ends this file's connections; runner.ts calls it after each file. */
export async function closeConnections() {
  const open = [...shared.values()];
  shared.clear();
  await Promise.all(open.map((conn) => conn.close()));
}
