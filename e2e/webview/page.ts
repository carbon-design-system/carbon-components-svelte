/**
 * The Playwright `Page` and `Locator` subset the e2e suite uses, on raw CDP
 * over Chrome's debugging pipe (cdp.ts). Locators resolve in the page
 * (inject.ts), one `Runtime.evaluate` per read.
 */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Connection, connection, type Session } from "./cdp";
import type { Step, TextMatch } from "./inject";
import { keyDefinition, MAC_COMMANDS, MODIFIER_BITS } from "./keys";

export const DEFAULT_VIEWPORT = { width: 1280, height: 720 };
export const ACTION_TIMEOUT = 10_000;
const IS_MAC = process.platform === "darwin";
const MODIFIER_ORDER = ["Shift", "Control", "Alt", "Meta"];
// "Shift++" names the plus key: split on a plus that is not the last.
const COMBO_SPLIT = /\+(?!$)/;

let injected: Promise<string> | undefined;
/** inject.ts bundled for the browser, once per process. */
function injectSource() {
  injected ??= Bun.build({
    entrypoints: [join(import.meta.dir, "inject.ts")],
    target: "browser",
    format: "iife",
    minify: true,
  }).then((out) => {
    if (!out.success)
      throw new AggregateError(out.logs, "inject.ts build failed");
    return out.outputs[0].text();
  });
  return injected;
}

const LEADING_ERROR_NAME = /^\w*Error: /;
const STALE_OBJECT = /context|object/i;

export const baseURL = `http://localhost:${process.env.E2E_PORT ?? 4173}`;

function serializeMatch(m: string | RegExp): TextMatch {
  return typeof m === "string" ? m : { source: m.source, flags: m.flags };
}

const fnSource = (fn: unknown) =>
  typeof fn === "function" ? fn.toString() : `() => (${String(fn)})`;

type Box = { x: number; y: number; width: number; height: number };
type MouseButton = "left" | "right" | "middle";
type Modifier = "Shift" | "Control" | "Alt" | "Meta" | "ControlOrMeta";

class Keyboard {
  readonly pressed = new Set<string>();
  private page: Page;
  constructor(page: Page) {
    this.page = page;
  }

  get modifiers() {
    let bits = 0;
    for (const k of this.pressed) bits |= MODIFIER_BITS[k] ?? 0;
    return bits;
  }

  async down(name: string) {
    const def = keyDefinition(
      name === "ControlOrMeta" ? (IS_MAC ? "Meta" : "Control") : name,
    );
    const autoRepeat = this.pressed.has(def.key);
    this.pressed.add(def.key);
    // Modifiers in one order, as the command table names them.
    const shortcut = MODIFIER_ORDER.filter(
      (k) => this.pressed.has(k) && k !== def.key,
    );
    const command = IS_MAC
      ? MAC_COMMANDS[[...shortcut, def.key].join("+")]
      : undefined;
    // A modifier other than Shift turns a printable key into a shortcut.
    const text = this.modifiers & ~MODIFIER_BITS.Shift ? undefined : def.text;
    await this.page.cdp("Input.dispatchKeyEvent", {
      type: text ? "keyDown" : "rawKeyDown",
      modifiers: this.modifiers,
      windowsVirtualKeyCode: def.keyCode,
      code: def.code,
      key: def.key,
      text,
      unmodifiedText: text,
      autoRepeat,
      location: def.location ?? 0,
      isKeypad: false,
      commands: command ? [command] : undefined,
    });
  }

  async up(name: string) {
    const def = keyDefinition(
      name === "ControlOrMeta" ? (IS_MAC ? "Meta" : "Control") : name,
    );
    this.pressed.delete(def.key);
    await this.page.cdp("Input.dispatchKeyEvent", {
      type: "keyUp",
      modifiers: this.modifiers,
      key: def.key,
      windowsVirtualKeyCode: def.keyCode,
      code: def.code,
      location: def.location ?? 0,
    });
  }

  async press(combo: string, options: { delay?: number } = {}) {
    // "Shift++" names the plus key.
    const parts = combo.length > 1 ? combo.split(COMBO_SPLIT) : [combo];
    const key = parts.pop() as string;
    if (!options.delay) {
      // One round trip, as for a click: key events run in the order sent.
      await Promise.all([
        ...parts.map((m) => this.down(m)),
        this.down(key),
        this.up(key),
        ...parts.reverse().map((m) => this.up(m)),
      ]);
      return;
    }
    for (const m of parts) await this.down(m);
    await this.down(key);
    await Bun.sleep(options.delay);
    await this.up(key);
    for (const m of parts.reverse()) await this.up(m);
  }

  async type(text: string, options: { delay?: number } = {}) {
    for (const ch of text) {
      let known = true;
      try {
        keyDefinition(ch);
      } catch {
        known = false;
      }
      if (known) await this.press(ch);
      else await this.insertText(ch);
      if (options.delay) await Bun.sleep(options.delay);
    }
  }

  async insertText(text: string) {
    await this.page.cdp("Input.insertText", { text });
  }
}

class Mouse {
  x = 0;
  y = 0;
  private buttons = new Set<MouseButton>();
  private page: Page;
  constructor(page: Page) {
    this.page = page;
  }

  private get buttonBits() {
    let bits = 0;
    if (this.buttons.has("left")) bits |= 1;
    if (this.buttons.has("right")) bits |= 2;
    if (this.buttons.has("middle")) bits |= 4;
    return bits;
  }

  async move(x: number, y: number, options: { steps?: number } = {}) {
    const steps = options.steps ?? 1;
    const fromX = this.x;
    const fromY = this.y;
    for (let i = 1; i <= steps; i++) {
      this.x = fromX + ((x - fromX) * i) / steps;
      this.y = fromY + ((y - fromY) * i) / steps;
      await this.page.cdp("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x: this.x,
        y: this.y,
        button: [...this.buttons][0] ?? "none",
        buttons: this.buttonBits,
        modifiers: this.page.keyboard.modifiers,
      });
    }
  }

  async down(options: { button?: MouseButton; clickCount?: number } = {}) {
    const button = options.button ?? "left";
    this.buttons.add(button);
    await this.page.cdp("Input.dispatchMouseEvent", {
      type: "mousePressed",
      x: this.x,
      y: this.y,
      button,
      buttons: this.buttonBits,
      clickCount: options.clickCount ?? 1,
      modifiers: this.page.keyboard.modifiers,
    });
  }

  async up(options: { button?: MouseButton; clickCount?: number } = {}) {
    const button = options.button ?? "left";
    this.buttons.delete(button);
    await this.page.cdp("Input.dispatchMouseEvent", {
      type: "mouseReleased",
      x: this.x,
      y: this.y,
      button,
      buttons: this.buttonBits,
      clickCount: options.clickCount ?? 1,
      modifiers: this.page.keyboard.modifiers,
    });
  }

  async click(
    x: number,
    y: number,
    options: { button?: MouseButton; clickCount?: number; delay?: number } = {},
  ) {
    const count = options.clickCount ?? 1;
    if (!options.delay) {
      // One round trip: the session runs Input commands in the order sent,
      // and each call reads the pointer state before it awaits.
      const sent: Promise<void>[] = [this.move(x, y)];
      for (let i = 1; i <= count; i++) {
        sent.push(this.down({ button: options.button, clickCount: i }));
        sent.push(this.up({ button: options.button, clickCount: i }));
      }
      await Promise.all(sent);
      return;
    }
    await this.move(x, y);
    for (let i = 1; i <= count; i++) {
      await this.down({ button: options.button, clickCount: i });
      await Bun.sleep(options.delay);
      await this.up({ button: options.button, clickCount: i });
    }
  }

  async dblclick(x: number, y: number, options: { button?: MouseButton } = {}) {
    await this.click(x, y, { ...options, clickCount: 2 });
  }

  async wheel(deltaX: number, deltaY: number) {
    await this.page.cdp("Input.dispatchMouseEvent", {
      type: "mouseWheel",
      x: this.x,
      y: this.y,
      deltaX,
      deltaY,
      modifiers: this.page.keyboard.modifiers,
    });
    // Playwright waits for the scroll to land; a frame is enough here.
    await this.page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => r(null))),
    );
  }
}

type CallResult<T> = {
  result: { value?: T };
  exceptionDetails?: { exception?: { description?: string }; text: string };
};

type NavigateOptions = {
  waitUntil?: "load" | "domcontentloaded" | "commit" | "networkidle";
  timeout?: number;
};

type MediaOptions = {
  media?: "screen" | "print" | null;
  colorScheme?: "light" | "dark" | "no-preference" | null;
  reducedMotion?: "reduce" | "no-preference" | null;
  forcedColors?: "active" | "none" | null;
  contrast?: "more" | "no-preference" | null;
};

export class Page {
  readonly keyboard = new Keyboard(this);
  readonly mouse = new Mouse(this);
  private currentUrl = "about:blank";
  private mainFrameId = "";
  private routes: { pattern: RegExp; handler: (route: Route) => unknown }[] =
    [];
  private mobile = false;
  private deviceScaleFactor = 1;
  private ready: Promise<void>;
  private viewport = { ...DEFAULT_VIEWPORT };
  private media: MediaOptions = {};
  private initScripts: string[] = [];
  private listeners = new Map<string, Set<(arg: unknown) => void>>();
  private closed = false;
  /** Overridden by the host fixture to remount instead of navigating. */
  goto: (url: string, options?: NavigateOptions) => Promise<null> = (
    url,
    options,
  ) => this.navigate(url, options);
  reload: (options?: unknown) => Promise<null> = async () => {
    await this.ready;
    const loaded = this.session.once("Page.loadEventFired");
    await this.session.send("Page.reload");
    await loaded;
    await this.install();
    return null;
  };

  readonly context: () => BrowserContext;
  private session!: Session;
  private targetId = "";
  // The page's globalThis, to call functions on; a navigation releases it.
  private globalObject: Promise<string> | undefined;

  constructor(context: () => BrowserContext, browserContextId: string) {
    this.context = context;
    this.ready = this.boot(browserContextId);
  }

  private async boot(browserContextId: string) {
    const target = await this.context().conn.newTarget(browserContextId);
    this.session = target.session;
    this.targetId = target.targetId;
    const send = (method: string, params?: object) =>
      this.session.send(method, params);
    // Sent together: Chrome runs a session's commands in order.
    const [, , , , tree] = await Promise.all([
      send("Runtime.enable"),
      send("Page.enable"),
      injectSource().then((source) =>
        send("Page.addScriptToEvaluateOnNewDocument", { source }),
      ),
      send("Emulation.setDeviceMetricsOverride", {
        ...this.viewport,
        deviceScaleFactor: 1,
        mobile: false,
      }),
      send("Page.getFrameTree") as Promise<{
        frameTree: { frame: { id: string } };
      }>,
      // A headless tab is never the focused window; Playwright emulates focus
      // so :focus-visible and focus events behave as in a foreground tab.
      send("Emulation.setFocusEmulationEnabled", { enabled: true }),
      // A picker can't open headless; hand it to `waitForEvent("filechooser")`.
      send("Page.setInterceptFileChooserDialog", { enabled: true }),
    ]);
    this.mainFrameId = tree.frameTree.frame.id;
    this.session.on("detached", () => {
      this.closed = true;
    });
    this.onCdp("Page.frameNavigated", (payload) => {
      const { frame } = payload as {
        frame: { id: string; url: string; urlFragment?: string };
      };
      if (frame.id === this.mainFrameId)
        this.currentUrl = frame.url + (frame.urlFragment ?? "");
    });
    this.onCdp("Page.navigatedWithinDocument", (payload) => {
      const d = payload as { frameId: string; url: string };
      if (d.frameId === this.mainFrameId) this.currentUrl = d.url;
    });
    this.onCdp("Page.javascriptDialogOpening", (payload) => {
      const d = payload as {
        type: string;
        message: string;
        defaultPrompt?: string;
      };
      let handled = false;
      const answer = (accept: boolean, promptText?: string) => {
        handled = true;
        return this.cdp("Page.handleJavaScriptDialog", {
          accept,
          promptText,
        }).then(() => {});
      };
      const dialog = {
        type: () => d.type,
        message: () => d.message,
        defaultValue: () => d.defaultPrompt ?? "",
        accept: (text?: string) => answer(true, text),
        dismiss: () => answer(false),
      };
      // Playwright dismisses a dialog nobody listens for. Read that before
      // emitting: a `waitForEvent` listener removes itself when it fires.
      const heard = !!this.listeners.get("dialog")?.size;
      this.emit("dialog", dialog);
      if (!heard && !handled) void dialog.dismiss();
    });
    this.onCdp("Fetch.requestPaused", (payload) => {
      const d = payload as { requestId: string; request: RouteRequest };
      const match = this.routes.find((r) => r.pattern.test(d.request.url));
      const route = new Route(this, d.requestId, d.request);
      // A request the page has moved on from can't be continued; Playwright
      // ignores that too.
      const settle = () => route.continue().catch(() => {});
      if (match) Promise.resolve(match.handler(route)).catch(settle);
      else void settle();
    });
    this.onCdp("Page.fileChooserOpened", (payload) => {
      const { backendNodeId, mode } = payload as {
        backendNodeId: number;
        mode: "selectSingle" | "selectMultiple";
      };
      this.emit("filechooser", {
        isMultiple: () => mode === "selectMultiple",
        page: () => this,
        setFiles: (files: FileInput) =>
          this.cdp("DOM.setFileInputFiles", {
            files: filePaths(files),
            backendNodeId,
          }),
      });
    });
    this.onCdp("Runtime.consoleAPICalled", (payload) => {
      const data = payload as {
        type: string;
        args: { value?: unknown; description?: string }[];
      };
      const text = data.args
        .map((a) => a.value ?? a.description ?? "")
        .join(" ");
      this.emit("console", { type: () => data.type, text: () => text });
    });
    this.onCdp("Runtime.exceptionThrown", (payload) => {
      const d = payload as {
        exceptionDetails: {
          exception?: { description?: string };
          text: string;
        };
      };
      this.emit(
        "pageerror",
        new Error(
          d.exceptionDetails.exception?.description ?? d.exceptionDetails.text,
        ),
      );
    });
  }

  /** Subscribes to a CDP event of this page's session. */
  onCdp(event: string, fn: (payload: unknown) => void) {
    if (this.session) this.session.on(event, fn);
    else void this.ready.then(() => this.session.on(event, fn));
  }

  private emit(event: string, arg: unknown) {
    for (const fn of this.listeners.get(event) ?? []) fn(arg);
  }

  on(event: string, fn: (arg: never) => void) {
    let set = this.listeners.get(event);
    if (!set) this.listeners.set(event, (set = new Set()));
    set.add(fn as (arg: unknown) => void);
    return this;
  }

  off(event: string, fn: (arg: never) => void) {
    this.listeners.get(event)?.delete(fn as (arg: unknown) => void);
    return this;
  }

  removeAllListeners() {
    this.listeners.clear();
  }

  /**
   * Sends a command on this page's session. Commands pipeline: callers that
   * await keep their order, and a route or dialog can answer while an
   * evaluate or navigation is in flight.
   */
  cdp<T = Record<string, unknown>>(
    method: string,
    params?: Record<string, unknown>,
  ) {
    return this.ready.then(() => this.session.send<T>(method, params));
  }

  async evalExpression<T = unknown>(expression: string): Promise<T> {
    const r = await this.cdp<{
      result: { value?: T };
      exceptionDetails?: { exception?: { description?: string }; text: string };
    }>("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (r.exceptionDetails) {
      const message =
        r.exceptionDetails.exception?.description ?? r.exceptionDetails.text;
      throw new Error(message.replace(LEADING_ERROR_NAME, ""));
    }
    return r.result.value as T;
  }

  /** The current document's globalThis, as a remote object id. */
  private global() {
    this.globalObject ??= this.session
      .send<{ result: { objectId: string } }>("Runtime.evaluate", {
        expression: "globalThis",
      })
      .then((r) => r.result.objectId);
    return this.globalObject;
  }

  /**
   * Runs `functionDeclaration` in the page with `args` passed as CDP call
   * arguments, so test data never becomes code.
   */
  async call<T = unknown>(functionDeclaration: string, args: unknown[] = []) {
    await this.ready;
    const send = async () =>
      this.session.send<CallResult<T>>("Runtime.callFunctionOn", {
        functionDeclaration,
        objectId: await this.global(),
        arguments: args.map((value) => (value === undefined ? {} : { value })),
        awaitPromise: true,
        returnByValue: true,
        userGesture: true,
      });
    let r: CallResult<T>;
    try {
      r = await send();
    } catch (e) {
      // A navigation released the old document's globalThis: fetch the new.
      if (!STALE_OBJECT.test(String(e))) throw e;
      this.globalObject = undefined;
      r = await send();
    }
    if (r.exceptionDetails) {
      const message =
        r.exceptionDetails.exception?.description ?? r.exceptionDetails.text;
      throw new Error(message.replace(LEADING_ERROR_NAME, ""));
    }
    return r.result.value as T;
  }

  /** Calls `window.__wv[fn](...args)` in the page. */
  wv<T = unknown>(fn: string, ...args: unknown[]): Promise<T> {
    return this.call<T>(
      "function (name, ...args) { return window.__wv[name](...args); }",
      [fn, ...args],
    );
  }

  async evaluate<T = unknown, A = unknown>(
    fn: ((arg: A) => T) | string,
    arg?: A,
  ): Promise<Awaited<T>> {
    if (typeof fn === "string") return this.evalExpression<Awaited<T>>(fn);
    return deserialize(
      await this.call(
        `function (arg) { return Promise.resolve((${fnSource(fn)})(arg)).then(${SERIALIZE}); }`,
        [arg],
      ),
    ) as Awaited<T>;
  }

  evaluateHandle(): Promise<never> {
    return Promise.reject(
      new Error("evaluateHandle is not supported in the WebView harness"),
    );
  }

  async install() {
    const has = await this.evalExpression<boolean>(
      "typeof window.__wv === 'object'",
    );
    if (!has) await this.evalExpression(await injectSource());
  }

  async navigate(url: string, options: NavigateOptions = {}) {
    const target = new URL(url, baseURL).href;
    await this.ready;
    const waitUntil = options.waitUntil ?? "load";
    const event =
      waitUntil === "domcontentloaded"
        ? "Page.domContentEventFired"
        : "Page.loadEventFired";
    const loaded = this.session.once(event);
    // Page.navigate answers once the navigation commits.
    const r = await this.session.send<{
      loaderId?: string;
      errorText?: string;
    }>("Page.navigate", { url: target });
    if (r.errorText) throw new Error(`navigate to ${target}: ${r.errorText}`);
    this.currentUrl = target;
    // A same-document navigation (a hash change) loads nothing.
    if (waitUntil === "commit" || !r.loaderId) return null;
    await loaded;
    await this.install();
    return null;
  }

  /** History steps, same-document ones included, wait for the URL to move. */
  private async traverse(delta: number) {
    const before = this.currentUrl;
    await this.evaluate((d) => history.go(d), delta);
    try {
      await poll(
        () => Promise.resolve(this.currentUrl !== before),
        5_000,
        "history",
      );
    } catch {
      return null;
    }
    await this.install();
    return null;
  }

  goBack() {
    return this.traverse(-1);
  }

  goForward() {
    return this.traverse(1);
  }

  /** Follows same-document changes too: hash links and the History API. */
  url() {
    return this.currentUrl;
  }

  title() {
    return this.evalExpression<string>("document.title");
  }

  content() {
    return this.evalExpression<string>("document.documentElement.outerHTML");
  }

  async setContent(html: string) {
    await this.evaluate((h) => {
      document.open();
      document.write(h);
      document.close();
    }, html);
    await this.install();
  }

  async waitForLoadState() {}

  async waitForURL(url: string | RegExp, options: { timeout?: number } = {}) {
    await poll(
      () => {
        const current = this.url();
        return Promise.resolve(
          typeof url === "string"
            ? current.endsWith(url) || current === url
            : url.test(current),
        );
      },
      options.timeout ?? ACTION_TIMEOUT,
      `waitForURL(${url})`,
    );
  }

  async waitForTimeout(ms: number) {
    await Bun.sleep(ms);
  }

  async waitForFunction<A>(
    fn: ((arg: A) => unknown) | string,
    arg?: A,
    options: { timeout?: number; polling?: number | "raf" } = {},
  ) {
    let value: unknown;
    await poll(
      async () => {
        value = await this.evaluate(fn as (arg: A) => unknown, arg);
        return !!value;
      },
      options.timeout ?? ACTION_TIMEOUT,
      "waitForFunction",
    );
    return {
      jsonValue: () => Promise.resolve(value),
      dispose: () => Promise.resolve(),
    };
  }

  async waitForSelector(
    selector: string,
    options: { state?: WaitState; timeout?: number } = {},
  ) {
    await this.locator(selector).waitFor({
      state: options.state ?? "visible",
      ...options,
    });
    return null;
  }

  viewportSize() {
    return { ...this.viewport };
  }

  /** What Playwright sets on a new context's pages. */
  async applyContextOptions(options: ContextOptions) {
    this.mobile = !!options.isMobile;
    this.deviceScaleFactor = options.deviceScaleFactor ?? 1;
    if (options.hasTouch)
      await this.cdp("Emulation.setTouchEmulationEnabled", {
        enabled: true,
        maxTouchPoints: 1,
      });
    if (options.locale)
      await this.cdp("Emulation.setLocaleOverride", { locale: options.locale });
    if (options.timezoneId)
      await this.cdp("Emulation.setTimezoneOverride", {
        timezoneId: options.timezoneId,
      });
    await this.setViewportSize(options.viewport ?? this.viewport);
    const { colorScheme, reducedMotion, forcedColors, contrast } = options;
    if (colorScheme || reducedMotion || forcedColors || contrast)
      await this.emulateMedia({
        colorScheme,
        reducedMotion,
        forcedColors,
        contrast,
      });
  }

  async setViewportSize(size: { width: number; height: number }) {
    this.viewport = { width: size.width, height: size.height };
    await this.cdp("Emulation.setDeviceMetricsOverride", {
      ...this.viewport,
      deviceScaleFactor: this.deviceScaleFactor,
      mobile: this.mobile,
    });
    // The resize lands with the next frame; resize listeners run before it.
    await this.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => r(null))),
    );
  }

  async emulateMedia(options: MediaOptions = {}) {
    for (const [k, v] of Object.entries(options))
      if (v !== undefined) (this.media as Record<string, unknown>)[k] = v;
    const features = [
      ["prefers-color-scheme", this.media.colorScheme],
      ["prefers-reduced-motion", this.media.reducedMotion],
      ["forced-colors", this.media.forcedColors],
      ["prefers-contrast", this.media.contrast],
    ].map(([name, value]) => ({ name, value: value ?? "" }));
    await this.cdp("Emulation.setEmulatedMedia", {
      media: this.media.media ?? "",
      features,
    });
  }

  async addInitScript(
    script:
      | ((arg: unknown) => unknown)
      | string
      | { path?: string; content?: string },
    arg?: unknown,
  ) {
    const source =
      typeof script === "function"
        ? `(${script.toString()})(${serializeArg(arg)})`
        : typeof script === "string"
          ? script
          : (script.content ?? (await Bun.file(script.path as string).text()));
    const { identifier } = await this.cdp<{ identifier: string }>(
      "Page.addScriptToEvaluateOnNewDocument",
      { source },
    );
    this.initScripts.push(identifier);
  }

  async clearInitScripts() {
    for (const identifier of this.initScripts.splice(0))
      await this.cdp("Page.removeScriptToEvaluateOnNewDocument", {
        identifier,
      });
  }

  async addStyleTag(options: {
    content?: string;
    path?: string;
    url?: string;
  }) {
    const content = options.path
      ? await Bun.file(options.path).text()
      : options.content;
    await this.evaluate(
      ({ content, url }) =>
        new Promise((resolve, reject) => {
          if (url) {
            const link = document.createElement("link");
            link.rel = "stylesheet";
            link.href = url;
            link.onload = () => resolve(null);
            link.onerror = reject;
            document.head.append(link);
            return;
          }
          // Playwright waits for the sheet's load event, a task later even
          // for inline CSS. Wait a frame too: Chrome restyles the viewport's
          // scrollbar there, which Playwright's slower calls always cover.
          const style = document.createElement("style");
          style.textContent = content ?? "";
          style.onload = () => requestAnimationFrame(() => resolve(null));
          style.onerror = reject;
          document.head.append(style);
        }),
      { content, url: options.url },
    );
    return null;
  }

  async addScriptTag(options: {
    content?: string;
    path?: string;
    url?: string;
  }) {
    if (options.url) {
      await this.evaluate(
        (src) =>
          new Promise((resolve, reject) => {
            const s = document.createElement("script");
            s.src = src;
            s.onload = () => resolve(null);
            s.onerror = reject;
            document.head.append(s);
          }),
        options.url,
      );
      return null;
    }
    const content = options.path
      ? await Bun.file(options.path).text()
      : (options.content ?? "");
    await this.evalExpression(content);
    return null;
  }

  async screenshot(
    options: { path?: string; clip?: Box; fullPage?: boolean } = {},
  ) {
    // Playwright waits for web fonts before it captures.
    await this.evalExpression("document.fonts.ready.then(() => null)");
    // Playwright's clip is in viewport coordinates; CDP's is in the page's.
    let clip: (Box & { scale: number }) | undefined;
    if (options.clip) {
      const scroll = await this.evalExpression<{ x: number; y: number }>(
        "({ x: visualViewport.pageLeft, y: visualViewport.pageTop })",
      );
      clip = {
        ...options.clip,
        x: options.clip.x + scroll.x,
        y: options.clip.y + scroll.y,
        scale: 1,
      };
    }
    const { data } = await this.cdp<{ data: string }>(
      "Page.captureScreenshot",
      {
        format: "png",
        clip,
        captureBeyondViewport: !!options.fullPage,
      },
    );
    const buffer = Buffer.from(data, "base64");
    if (options.path) writeFileSync(options.path, buffer);
    return buffer;
  }

  async bringToFront() {}

  isClosed() {
    return this.closed;
  }

  async close(options: { runBeforeUnload?: boolean } = {}) {
    if (this.closed) return;
    if (options.runBeforeUnload) {
      // Runs the page's beforeunload, which may keep it open; the page
      // counts as closed once its target detaches.
      await this.cdp("Page.close");
      return;
    }
    this.closed = true;
    await this.ready.catch(() => {});
    await this.context()
      .conn.send("Target.closeTarget", { targetId: this.targetId })
      .catch(() => {});
  }

  // Locator entry points and their Page shorthands.
  locator(selector: string, options?: FilterOptions) {
    return new Locator(this, []).locator(selector, options);
  }
  getByTestId(id: string | RegExp) {
    return new Locator(this, []).getByTestId(id);
  }
  getByRole(role: string, options?: RoleOptions) {
    return new Locator(this, []).getByRole(role, options);
  }
  getByText(text: string | RegExp, options?: { exact?: boolean }) {
    return new Locator(this, []).getByText(text, options);
  }
  getByLabel(text: string | RegExp, options?: { exact?: boolean }) {
    return new Locator(this, []).getByLabel(text, options);
  }
  getByPlaceholder(text: string | RegExp, options?: { exact?: boolean }) {
    return new Locator(this, []).getByPlaceholder(text, options);
  }
  getByAltText(text: string | RegExp, options?: { exact?: boolean }) {
    return new Locator(this, []).getByAltText(text, options);
  }
  getByTitle(text: string | RegExp, options?: { exact?: boolean }) {
    return new Locator(this, []).getByTitle(text, options);
  }
  click(selector: string, options?: ClickOptions) {
    return this.locator(selector).first().click(options);
  }
  dblclick(selector: string, options?: ClickOptions) {
    return this.locator(selector).first().dblclick(options);
  }
  hover(selector: string, options?: ClickOptions) {
    return this.locator(selector).first().hover(options);
  }
  focus(selector: string) {
    return this.locator(selector).first().focus();
  }
  fill(selector: string, value: string) {
    return this.locator(selector).first().fill(value);
  }
  press(selector: string, key: string) {
    return this.locator(selector).first().press(key);
  }
  textContent(selector: string) {
    return this.locator(selector).first().textContent();
  }
  innerText(selector: string) {
    return this.locator(selector).first().innerText();
  }
  getAttribute(selector: string, name: string) {
    return this.locator(selector).first().getAttribute(name);
  }
  isVisible(selector: string) {
    return this.locator(selector).first().isVisible();
  }
  dispatchEvent(
    selector: string,
    type: string,
    init?: Record<string, unknown>,
  ) {
    return this.locator(selector).first().dispatchEvent(type, init);
  }
  $eval<A>(selector: string, fn: (el: never, arg: A) => unknown, arg?: A) {
    return this.locator(selector).first().evaluate(fn, arg);
  }
  $$eval<A>(selector: string, fn: (els: never[], arg: A) => unknown, arg?: A) {
    return this.locator(selector).evaluateAll(fn, arg);
  }
  async route(url: string | RegExp, handler: (route: Route) => unknown) {
    this.routes.unshift({
      pattern: typeof url === "string" ? globToRegExp(url) : url,
      handler,
    });
    await this.cdp("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
  }

  async unrouteAll() {
    if (!this.routes.length) return;
    this.routes = [];
    await this.cdp("Fetch.disable");
  }

  waitForEvent(
    event: string,
    options:
      | { timeout?: number; predicate?: (arg: never) => boolean }
      | ((arg: never) => boolean) = {},
  ) {
    const opts =
      typeof options === "function" ? { predicate: options } : options;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.off(event, listener);
        reject(new Error(`waitForEvent("${event}"): timed out`));
      }, opts.timeout ?? ACTION_TIMEOUT);
      const listener = (arg: never) => {
        if (opts.predicate && !opts.predicate(arg)) return;
        clearTimeout(timer);
        this.off(event, listener);
        resolve(arg);
      };
      this.on(event, listener);
    });
  }

  private storage(kind: "localStorage" | "sessionStorage") {
    const call = (method: string, ...args: string[]) =>
      this.evaluate(
        ([k, m, a]) =>
          (
            window[k as "localStorage"] as unknown as Record<
              string,
              (...x: string[]) => unknown
            >
          )[m](...(a as string[])),
        [kind, method, args] as const,
      );
    return {
      getItem: (key: string) => call("getItem", key) as Promise<string | null>,
      setItem: (key: string, value: string) =>
        call("setItem", key, value).then(() => {}),
      removeItem: (key: string) => call("removeItem", key).then(() => {}),
      clear: () => call("clear").then(() => {}),
    };
  }

  get localStorage() {
    return this.storage("localStorage");
  }

  get sessionStorage() {
    return this.storage("sessionStorage");
  }

  readonly touchscreen = {
    tap: async (x: number, y: number) => {
      const touchPoints = [{ x, y }];
      await Promise.all([
        this.cdp("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints,
        }),
        this.cdp("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        }),
      ]);
    },
  };

  /** Playwright's `context.setOffline`, per page. */
  async setOffline(offline: boolean) {
    await this.cdp("Network.enable");
    await this.cdp("Network.emulateNetworkConditions", {
      offline,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1,
    });
  }

  frameLocator(selector: string) {
    return new FrameLocator(
      this,
      [{ kind: "frame", selector }],
      `frameLocator('${selector}')`,
    );
  }

  /** Playwright's page.clock, on fake timers in the page (inject.ts). */
  readonly clock = {
    install: async (options: { time?: number | string | Date } = {}) => {
      const time =
        options.time === undefined
          ? undefined
          : new Date(options.time).getTime();
      const install = (t: number | undefined) =>
        (
          window as unknown as {
            __wv?: { installClock: (t?: number) => void };
          }
        ).__wv?.installClock(t);
      await this.addInitScript(install as (arg: unknown) => unknown, time);
      await this.call(install.toString(), [time]);
    },
    runFor: (ms: number | string) => this.wv<void>("runClock", clockMs(ms)),
    fastForward: (ms: number | string) =>
      this.wv<void>("runClock", clockMs(ms)),
    setSystemTime: (time: number | string | Date) =>
      this.wv<void>("setClockTime", new Date(time).getTime()),
  };
}

function serializeArg(arg: unknown) {
  return arg === undefined ? "undefined" : JSON.stringify(arg);
}

const GLOB_SPECIAL = /[.+^${}()|[\]\\?]/g;
const GLOB_STARS = /\*\*|\*/g;

/** Playwright's URL glob: `**` crosses slashes, `*` doesn't. */
function globToRegExp(glob: string) {
  const source = glob
    .replace(GLOB_SPECIAL, "\\$&")
    .replace(GLOB_STARS, (m) => (m === "**" ? ".*" : "[^/]*"));
  return new RegExp(`^${source}$`);
}

type RouteRequest = {
  url: string;
  method: string;
  headers?: Record<string, string>;
  postData?: string;
};

export class Route {
  private page: Page;
  private requestId: string;
  private req: RouteRequest;
  constructor(page: Page, requestId: string, req: RouteRequest) {
    this.page = page;
    this.requestId = requestId;
    this.req = req;
  }
  request() {
    return {
      url: () => this.req.url,
      method: () => this.req.method,
      headers: () => this.req.headers ?? {},
      postData: () => this.req.postData ?? null,
    };
  }
  /** The response the request would get, fetched from Bun. */
  async fetch() {
    const response = await fetch(this.req.url, {
      method: this.req.method,
      headers: this.req.headers,
      body: this.req.postData,
    });
    const body = Buffer.from(await response.arrayBuffer());
    return {
      status: () => response.status,
      headers: () => Object.fromEntries(response.headers),
      text: () => Promise.resolve(body.toString("utf8")),
      body: () => Promise.resolve(body),
      json: () => Promise.resolve(JSON.parse(body.toString("utf8"))),
    };
  }
  async fulfill(options: {
    status?: number;
    contentType?: string;
    body?: string | Buffer;
    headers?: Record<string, string>;
    json?: unknown;
    response?: Awaited<ReturnType<Route["fetch"]>>;
  }) {
    const isJson = options.json !== undefined;
    const base = options.response;
    const body = isJson
      ? JSON.stringify(options.json)
      : (options.body ?? (base ? await base.body() : ""));
    // The body changed, so its length and encoding no longer hold.
    const inherited = Object.fromEntries(
      Object.entries(base?.headers() ?? {}).filter(
        ([name]) => !["content-length", "content-encoding"].includes(name),
      ),
    );
    const headers = { ...inherited, ...options.headers };
    const type = isJson ? "application/json" : options.contentType;
    if (type) headers["content-type"] = type;
    await this.page.cdp("Fetch.fulfillRequest", {
      requestId: this.requestId,
      responseCode: options.status ?? base?.status() ?? 200,
      responseHeaders: Object.entries(headers).map(([name, value]) => ({
        name,
        value,
      })),
      body: Buffer.from(body).toString("base64"),
    });
  }
  async continue() {
    await this.page.cdp("Fetch.continueRequest", { requestId: this.requestId });
  }
  async abort() {
    await this.page.cdp("Fetch.failRequest", {
      requestId: this.requestId,
      errorReason: "Failed",
    });
  }
}

/**
 * Wraps a page value for `returnByValue`, which drops what only `toJSON`
 * exposes (a DOMRect reads `{}`); Playwright's serializer keeps it.
 */
const SERIALIZE = `(function ser(v) {
  if (typeof v === "number") {
    if (Number.isNaN(v)) return { __wv: "NaN" };
    if (v === Infinity) return { __wv: "Infinity" };
    if (v === -Infinity) return { __wv: "-Infinity" };
    if (Object.is(v, -0)) return { __wv: "-0" };
    return v;
  }
  if (v === undefined) return { __wv: "undefined" };
  if (v === null || typeof v !== "object") return v;
  if (typeof Node !== "undefined" && v instanceof Node) return {};
  if (typeof v.toJSON === "function" && !(v instanceof Date)) return ser(v.toJSON());
  if (Array.isArray(v)) return v.map(ser);
  const out = {};
  for (const k of Object.keys(v)) out[k] = ser(v[k]);
  return out;
})`;

const SPECIAL: Record<string, unknown> = {
  NaN: Number.NaN,
  Infinity: Number.POSITIVE_INFINITY,
  "-Infinity": Number.NEGATIVE_INFINITY,
  "-0": -0,
  undefined,
};

/** Undoes SERIALIZE's tags for the values JSON can't carry. */
function deserialize(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(deserialize);
  if (v && typeof v === "object") {
    const keys = Object.keys(v);
    if (keys.length === 1 && keys[0] === "__wv")
      return SPECIAL[(v as { __wv: string }).__wv];
    const out: Record<string, unknown> = {};
    for (const k of keys)
      out[k] = deserialize((v as Record<string, unknown>)[k]);
    return out;
  }
  return v;
}

type FilePayload = { name: string; mimeType: string; buffer: Buffer };
type FileInput = string | string[] | FilePayload | FilePayload[];

/** Paths for CDP: payloads are written to a temporary directory first. */
function filePaths(files: FileInput) {
  const dir = mkdtempSync(join(tmpdir(), "e2e-files-"));
  return [files].flat().map((f) => {
    if (typeof f === "string") return f;
    const path = join(dir, f.name);
    writeFileSync(path, f.buffer);
    return path;
  });
}

/** Playwright's clock durations: milliseconds, or "mm:ss" / "hh:mm:ss". */
function clockMs(value: number | string) {
  if (typeof value === "number") return value;
  return (
    value.split(":").reduce((total, part) => total * 60 + Number(part), 0) *
    1000
  );
}

export async function poll(
  check: () => Promise<boolean>,
  timeout: number,
  what: string,
) {
  const deadline = Date.now() + timeout;
  const intervals = [0, 20, 50, 100, 100, 250];
  let lastError: unknown;
  for (let i = 0; ; i++) {
    try {
      if (await check()) return;
    } catch (e) {
      if (String(e).includes("strict mode violation")) throw e;
      lastError = e;
    }
    if (Date.now() >= deadline)
      throw new Error(
        `${what}: timed out after ${timeout}ms${lastError ? `\n${lastError}` : ""}`,
      );
    await Bun.sleep(intervals[Math.min(i, intervals.length - 1)]);
  }
}

type WaitState = "attached" | "detached" | "visible" | "hidden";
type ClickOptions = {
  button?: MouseButton;
  clickCount?: number;
  delay?: number;
  force?: boolean;
  modifiers?: Modifier[];
  position?: { x: number; y: number };
  timeout?: number;
  trial?: boolean;
  noWaitAfter?: boolean;
};
type FilterOptions = {
  hasText?: string | RegExp;
  hasNotText?: string | RegExp;
  has?: Locator;
  hasNot?: Locator;
  visible?: boolean;
};
type RoleOptions = {
  name?: string | RegExp;
  exact?: boolean;
  checked?: boolean;
  pressed?: boolean;
  selected?: boolean;
  expanded?: boolean;
  disabled?: boolean;
  level?: number;
  includeHidden?: boolean;
};

const quote = (m: string | RegExp) =>
  typeof m === "string" ? `'${m}'` : String(m);

export class Locator {
  readonly pageRef: Page;
  readonly steps: Step[];
  readonly description: string;
  constructor(pageRef: Page, steps: Step[], description = "locator") {
    this.pageRef = pageRef;
    this.steps = steps;
    this.description = description;
  }

  page() {
    return this.pageRef;
  }

  toString() {
    return this.description;
  }

  private with(step: Step, desc: string) {
    const prefix = this.steps.length ? `${this.description}.` : "";
    return new Locator(this.pageRef, [...this.steps, step], `${prefix}${desc}`);
  }

  private filterStep(options: FilterOptions): Step {
    return {
      kind: "filter",
      hasText:
        options.hasText === undefined
          ? undefined
          : serializeMatch(options.hasText),
      hasNotText:
        options.hasNotText === undefined
          ? undefined
          : serializeMatch(options.hasNotText),
      has: options.has?.steps,
      hasNot: options.hasNot?.steps,
      visible: options.visible,
    };
  }

  locator(selector: string | Locator, options?: FilterOptions): Locator {
    let next =
      typeof selector === "string"
        ? this.with({ kind: "css", selector }, `locator('${selector}')`)
        : new Locator(
            this.pageRef,
            [...this.steps, ...selector.steps],
            `${this.description}.locator(${selector.description})`,
          );
    if (options) next = next.filter(options);
    return next;
  }
  getByTestId(id: string | RegExp) {
    return this.with(
      { kind: "testid", id: serializeMatch(id) },
      `getByTestId(${quote(id)})`,
    );
  }
  getByRole(role: string, options: RoleOptions = {}) {
    return this.with(
      {
        kind: "role",
        role,
        ...options,
        name:
          options.name === undefined ? undefined : serializeMatch(options.name),
      },
      `getByRole('${role}'${options.name === undefined ? "" : `, { name: ${quote(options.name)} }`})`,
    );
  }
  getByText(text: string | RegExp, options: { exact?: boolean } = {}) {
    return this.with(
      { kind: "text", text: serializeMatch(text), exact: options.exact },
      `getByText(${quote(text)})`,
    );
  }
  getByLabel(text: string | RegExp, options: { exact?: boolean } = {}) {
    return this.with(
      { kind: "label", text: serializeMatch(text), exact: options.exact },
      `getByLabel(${quote(text)})`,
    );
  }
  getByPlaceholder(text: string | RegExp, options: { exact?: boolean } = {}) {
    return this.with(
      { kind: "placeholder", text: serializeMatch(text), exact: options.exact },
      `getByPlaceholder(${quote(text)})`,
    );
  }
  getByAltText(text: string | RegExp, options: { exact?: boolean } = {}) {
    return this.with(
      { kind: "alt", text: serializeMatch(text), exact: options.exact },
      `getByAltText(${quote(text)})`,
    );
  }
  getByTitle(text: string | RegExp, options: { exact?: boolean } = {}) {
    return this.with(
      { kind: "title", text: serializeMatch(text), exact: options.exact },
      `getByTitle(${quote(text)})`,
    );
  }
  first() {
    return this.with({ kind: "nth", n: 0 }, "first()");
  }
  last() {
    return this.with({ kind: "nth", n: -1 }, "last()");
  }
  nth(n: number) {
    return this.with({ kind: "nth", n }, `nth(${n})`);
  }
  filter(options: FilterOptions) {
    return this.with(this.filterStep(options), "filter(…)");
  }
  and(other: Locator) {
    return this.with(
      { kind: "and", steps: other.steps },
      `and(${other.description})`,
    );
  }
  or(other: Locator) {
    return this.with(
      { kind: "or", steps: other.steps },
      `or(${other.description})`,
    );
  }
  /** Playwright's YAML aria tree of the element. */
  ariaSnapshot(options?: { timeout?: number }) {
    return this.evaluate(
      (el: Element) =>
        (
          window as unknown as {
            __wv: { ariaSnapshot: (e: Element) => string };
          }
        ).__wv.ariaSnapshot(el),
      undefined,
      options,
    );
  }
  contentFrame() {
    return new FrameLocator(
      this.pageRef,
      [...this.steps, { kind: "frame" }],
      `${this.description}.contentFrame()`,
    );
  }
  frameLocator(selector: string) {
    return new FrameLocator(
      this.pageRef,
      [...this.steps, { kind: "frame", selector }],
      `${this.description}.frameLocator('${selector}')`,
    );
  }

  /** Evaluates `fn(element, arg)` once the locator resolves to one element. */
  private async withElement<T>(
    fnSrc: string,
    arg: unknown,
    timeout = ACTION_TIMEOUT,
  ): Promise<T> {
    let value: T | undefined;
    await poll(
      async () => {
        const r = await this.pageRef.call<{ missing?: true; v?: T }>(
          `function (steps, desc, arg) { const el = window.__wv.resolveOne(steps, desc); if (!el) return { missing: true }; return Promise.resolve((${fnSrc})(el, arg)).then((v) => ({ v: (${SERIALIZE})(v) })); }`,
          [this.steps, this.description, arg],
        );
        if (r.missing) return false;
        value = deserialize(r.v) as T;
        return true;
      },
      timeout,
      `waiting for ${this.description}`,
    );
    return value as T;
  }

  evaluate<R, A = unknown>(
    fn: (el: never, arg: A) => R,
    arg?: A,
    options: { timeout?: number } = {},
  ) {
    return this.withElement<Awaited<R>>(fnSource(fn), arg, options.timeout);
  }

  async evaluateAll<R, A = unknown>(
    fn: (els: never[], arg: A) => R,
    arg?: A,
  ): Promise<Awaited<R>> {
    const value = await this.pageRef.call(
      `function (steps, arg) { return Promise.resolve((${fnSource(fn)})(window.__wv.resolve(steps), arg)).then(${SERIALIZE}); }`,
      [this.steps, arg],
    );
    return deserialize(value) as Awaited<R>;
  }

  count() {
    return this.pageRef.call<number>(
      "function (steps) { return window.__wv.resolve(steps).length; }",
      [this.steps],
    );
  }

  async all() {
    const n = await this.count();
    return Array.from({ length: n }, (_, i) => this.nth(i));
  }

  allTextContents() {
    return this.evaluateAll((els: Element[]) =>
      els.map((el) => el.textContent ?? ""),
    );
  }

  allInnerTexts() {
    return this.evaluateAll((els: HTMLElement[]) =>
      els.map((el) => el.innerText),
    );
  }

  textContent(options?: { timeout?: number }) {
    return this.evaluate((el: Element) => el.textContent, undefined, options);
  }
  innerText(options?: { timeout?: number }) {
    return this.evaluate((el: HTMLElement) => el.innerText, undefined, options);
  }
  innerHTML(options?: { timeout?: number }) {
    return this.evaluate((el: Element) => el.innerHTML, undefined, options);
  }
  getAttribute(name: string, options?: { timeout?: number }) {
    return this.evaluate(
      (el: Element, n: string) => el.getAttribute(n),
      name,
      options,
    );
  }
  inputValue(options?: { timeout?: number }) {
    return this.evaluate(
      (el: HTMLInputElement) => el.value,
      undefined,
      options,
    );
  }
  boundingBox(options?: { timeout?: number }): Promise<Box | null> {
    return this.evaluate(
      (el: Element) =>
        (
          window as unknown as {
            __wv: { boundingBox: (e: Element) => Box | null };
          }
        ).__wv.boundingBox(el),
      undefined,
      options,
    );
  }
  isChecked() {
    return this.evaluate(
      (el: Element) =>
        (
          window as unknown as {
            __wv: { checkedState: (e: Element) => unknown };
          }
        ).__wv.checkedState(el) === true,
    );
  }
  isDisabled() {
    return this.evaluate((el: Element) =>
      (
        window as unknown as { __wv: { isDisabled: (e: Element) => boolean } }
      ).__wv.isDisabled(el),
    );
  }
  async isEnabled() {
    return !(await this.isDisabled());
  }
  isEditable() {
    return this.evaluate(
      (el: HTMLInputElement) =>
        !el.disabled &&
        !el.readOnly &&
        el.getAttribute("aria-readonly") !== "true",
    );
  }
  isVisible() {
    return this.pageRef.call<boolean>(
      "function (steps, desc) { const el = window.__wv.resolveOne(steps, desc); return !!el && window.__wv.isVisible(el); }",
      [this.steps, this.description],
    );
  }
  async isHidden() {
    return !(await this.isVisible());
  }

  async waitFor(options: { state?: WaitState; timeout?: number } = {}) {
    const state = options.state ?? "visible";
    await poll(
      async () => {
        const r = await this.pageRef.call<{ n: number; visible: boolean }>(
          "function (steps) { const all = window.__wv.resolve(steps); return { n: all.length, visible: all.length === 1 && window.__wv.isVisible(all[0]) }; }",
          [this.steps],
        );
        if (r.n > 1 && state !== "detached")
          throw new Error(
            `strict mode violation: ${this.description} resolved to ${r.n} elements`,
          );
        if (state === "attached") return r.n === 1;
        if (state === "detached") return r.n === 0;
        if (state === "visible") return r.visible;
        return !r.visible;
      },
      options.timeout ?? ACTION_TIMEOUT,
      `${this.description}.waitFor(${state})`,
    );
  }

  /** Waits until the element can take a pointer action and returns the point. */
  private async actionPoint(options: ClickOptions & { enabled?: boolean }) {
    let point: { x: number; y: number } | undefined;
    const timeout = options.timeout ?? ACTION_TIMEOUT;
    const deadline = Date.now() + timeout;
    await poll(
      async () => {
        const r = await this.pageRef.wv<{
          ok?: boolean;
          x: number;
          y: number;
          reason?: string;
          error?: string;
        }>(
          "actionPointUntil",
          this.steps,
          this.description,
          {
            force: options.force,
            position: options.position,
            enabled: options.enabled,
            // E2E_QUIET=0 waits two frames before every action, as Playwright.
            quiet: process.env.E2E_QUIET !== "0",
          },
          Math.max(0, deadline - Date.now()),
        );
        if (!r.ok) throw new Error(r.reason ?? r.error);
        point = { x: r.x, y: r.y };
        return true;
      },
      timeout,
      `waiting for ${this.description} to be actionable`,
    );
    return point as { x: number; y: number };
  }

  private async withModifiers(
    modifiers: Modifier[] | undefined,
    fn: () => Promise<void>,
  ) {
    const keys = (modifiers ?? []).map((m) =>
      m === "ControlOrMeta" ? (IS_MAC ? "Meta" : "Control") : m,
    );
    for (const k of keys) await this.pageRef.keyboard.down(k);
    try {
      await fn();
    } finally {
      for (const k of keys.reverse()) await this.pageRef.keyboard.up(k);
    }
  }

  async click(options: ClickOptions = {}) {
    const { x, y } = await this.actionPoint({ ...options, enabled: true });
    if (options.trial) return;
    await this.withModifiers(options.modifiers, () =>
      this.pageRef.mouse.click(x, y, {
        button: options.button,
        clickCount: options.clickCount,
        delay: options.delay,
      }),
    );
  }

  async dblclick(options: ClickOptions = {}) {
    await this.click({ ...options, clickCount: 2 });
  }

  tap(options: ClickOptions = {}) {
    return this.click(options);
  }

  async hover(options: ClickOptions = {}) {
    const { x, y } = await this.actionPoint(options);
    if (options.trial) return;
    await this.withModifiers(options.modifiers, () =>
      this.pageRef.mouse.move(x, y),
    );
  }

  async focus(options?: { timeout?: number }) {
    await this.evaluate((el: HTMLElement) => el.focus(), undefined, options);
  }

  async blur(options?: { timeout?: number }) {
    await this.evaluate((el: HTMLElement) => el.blur(), undefined, options);
  }

  async scrollIntoViewIfNeeded(options?: { timeout?: number }) {
    await this.evaluate(
      (el: HTMLElement & { scrollIntoViewIfNeeded?: (c: boolean) => void }) =>
        el.scrollIntoViewIfNeeded?.(true),
      undefined,
      options,
    );
  }

  async fill(
    value: string,
    options: { timeout?: number; force?: boolean } = {},
  ) {
    const mode = await this.evaluate(
      (el: HTMLElement, v: string) => {
        const setTypes = [
          "date",
          "time",
          "datetime-local",
          "month",
          "week",
          "color",
          "range",
        ];
        if (el instanceof HTMLInputElement && setTypes.includes(el.type)) {
          el.value = v;
          el.dispatchEvent(
            new Event("input", { bubbles: true, composed: true }),
          );
          el.dispatchEvent(new Event("change", { bubbles: true }));
          return "set";
        }
        el.focus();
        if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)
          el.select();
        else {
          const range = document.createRange();
          range.selectNodeContents(el);
          const sel = getSelection();
          sel?.removeAllRanges();
          sel?.addRange(range);
        }
        return "type";
      },
      value,
      options,
    );
    if (mode === "set") return;
    if (value) await this.pageRef.keyboard.insertText(value);
    else await this.pageRef.evaluate(() => document.execCommand("delete"));
  }

  clear(options?: { timeout?: number }) {
    return this.fill("", options);
  }

  async press(key: string, options: { delay?: number; timeout?: number } = {}) {
    await this.focus(options);
    await this.pageRef.keyboard.press(key, options);
  }

  async pressSequentially(
    text: string,
    options: { delay?: number; timeout?: number } = {},
  ) {
    await this.focus(options);
    await this.pageRef.keyboard.type(text, options);
  }

  type(text: string, options?: { delay?: number; timeout?: number }) {
    return this.pressSequentially(text, options);
  }

  async setChecked(checked: boolean, options: ClickOptions = {}) {
    if ((await this.isChecked()) === checked) return;
    await this.click(options);
    if ((await this.isChecked()) !== checked)
      throw new Error(
        `${this.description}: clicking did not change its checked state`,
      );
  }
  check(options?: ClickOptions) {
    return this.setChecked(true, options);
  }
  uncheck(options?: ClickOptions) {
    return this.setChecked(false, options);
  }

  selectOption(
    values:
      | string
      | string[]
      | { value?: string; label?: string; index?: number }
      | { value?: string; label?: string; index?: number }[],
    options?: { timeout?: number },
  ) {
    const list = (Array.isArray(values) ? values : [values]).map((v) =>
      typeof v === "string" ? { value: v, label: v } : v,
    );
    return this.evaluate(
      (
        el: HTMLSelectElement,
        wanted: { value?: string; label?: string; index?: number }[],
      ) => {
        const picked = [...el.options].filter((o, i) =>
          wanted.some(
            (w) => w.value === o.value || w.label === o.label || w.index === i,
          ),
        );
        for (const o of el.options) o.selected = picked.includes(o);
        el.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
        return picked.map((o) => o.value);
      },
      list,
      options,
    );
  }

  async selectText(options?: { timeout?: number }) {
    await this.evaluate(
      (el: HTMLElement) => {
        if (
          el instanceof HTMLInputElement ||
          el instanceof HTMLTextAreaElement
        ) {
          el.select();
          return;
        }
        const range = document.createRange();
        range.selectNodeContents(el);
        getSelection()?.removeAllRanges();
        getSelection()?.addRange(range);
      },
      undefined,
      options,
    );
  }

  async dispatchEvent(type: string, init: Record<string, unknown> = {}) {
    await this.evaluate(
      (el: Element, [t, i]: [string, Record<string, unknown>]) => {
        const base = { bubbles: true, cancelable: true, composed: true, ...i };
        let event: Event;
        // Runs in the page, so no top-level constants: prefixes, not regexes.
        const is = (...prefixes: string[]) =>
          prefixes.some((p) => t.startsWith(p));
        if (is("pointer")) event = new PointerEvent(t, base);
        else if (is("click", "dblclick", "mouse", "contextmenu", "auxclick"))
          event = new MouseEvent(t, base);
        else if (is("key")) event = new KeyboardEvent(t, base);
        else if (is("focus", "blur")) event = new FocusEvent(t, base);
        else if (is("drag", "drop")) event = new DragEvent(t, base);
        else if (t === "wheel") event = new WheelEvent(t, base);
        else event = new Event(t, base);
        el.dispatchEvent(event);
      },
      [type, init],
    );
  }

  async setInputFiles(
    files:
      | string
      | string[]
      | { name: string; mimeType: string; buffer: Buffer }
      | { name: string; mimeType: string; buffer: Buffer }[],
  ) {
    // As Playwright does: build the files in the page, assign them through
    // a DataTransfer, then fire input and change.
    const list = (Array.isArray(files) ? files : [files]).map((f) =>
      typeof f === "string"
        ? {
            name: f.split("/").pop() as string,
            mimeType: Bun.file(f).type,
            buffer: readFileSync(f),
          }
        : f,
    );
    const payload = list.map((f) => ({
      name: f.name,
      mimeType: f.mimeType,
      data: Buffer.from(f.buffer).toString("base64"),
    }));
    await this.evaluate(
      (
        input: HTMLInputElement,
        items: { name: string; mimeType: string; data: string }[],
      ) => {
        const transfer = new DataTransfer();
        for (const item of items) {
          const bytes = Uint8Array.from(atob(item.data), (c) =>
            c.charCodeAt(0),
          );
          transfer.items.add(
            new File([bytes], item.name, { type: item.mimeType }),
          );
        }
        input.files = transfer.files;
        input.dispatchEvent(
          new Event("input", { bubbles: true, composed: true }),
        );
        input.dispatchEvent(new Event("change", { bubbles: true }));
      },
      payload,
    );
  }

  async screenshot(options: { path?: string } = {}) {
    await this.scrollIntoViewIfNeeded();
    const box = await this.boundingBox();
    if (!box) throw new Error(`${this.description} is not visible`);
    return this.pageRef.screenshot({ ...options, clip: box });
  }

  async highlight() {}
}

/**
 * Playwright's FrameLocator, for same-origin iframes: its locators resolve
 * inside the frame's document.
 */
export class FrameLocator {
  private root: Locator;
  constructor(page: Page, steps: Step[], description: string) {
    this.root = new Locator(page, steps, description);
  }
  owner() {
    return new Locator(
      this.root.pageRef,
      this.root.steps.slice(0, -1),
      this.root.description,
    );
  }
  locator(selector: string | Locator, options?: FilterOptions) {
    return this.root.locator(selector, options);
  }
  getByTestId(id: string | RegExp) {
    return this.root.getByTestId(id);
  }
  getByRole(role: string, options?: RoleOptions) {
    return this.root.getByRole(role, options);
  }
  getByText(text: string | RegExp, options?: { exact?: boolean }) {
    return this.root.getByText(text, options);
  }
  getByLabel(text: string | RegExp, options?: { exact?: boolean }) {
    return this.root.getByLabel(text, options);
  }
  frameLocator(selector: string) {
    return this.root.frameLocator(selector);
  }
}

export type ContextOptions = {
  baseURL?: string;
  viewport?: { width: number; height: number } | null;
  hasTouch?: boolean;
  isMobile?: boolean;
  deviceScaleFactor?: number;
  colorScheme?: "light" | "dark" | "no-preference";
  reducedMotion?: "reduce" | "no-preference";
  forcedColors?: "active" | "none";
  contrast?: "more" | "no-preference";
  locale?: string;
  timezoneId?: string;
  launchOptions?: { ignoreDefaultArgs?: string[] };
};

/** A CDP browser context: its pages share storage and no other's. */
export class BrowserContext {
  readonly pages: Page[] = [];
  private origin: string;
  private options: ContextOptions;
  private id: Promise<string> | undefined;
  readonly conn: Connection;
  constructor(options: ContextOptions = {}) {
    this.options = options;
    this.conn = connection(options.launchOptions?.ignoreDefaultArgs);
    this.origin = new URL(options.baseURL || baseURL).origin;
  }

  private contextId() {
    this.id ??= this.conn
      .send<{ browserContextId: string }>("Target.createBrowserContext")
      .then((r) => r.browserContextId);
    return this.id;
  }

  async newPage() {
    const page = new Page(() => this, await this.contextId());
    this.pages.push(page);
    await page.applyContextOptions(this.options);
    return page;
  }

  async grantPermissions(
    permissions: string[],
    options: { origin?: string } = {},
  ) {
    const map: Record<string, string> = {
      "clipboard-read": "clipboardReadWrite",
      "clipboard-write": "clipboardSanitizedWrite",
      geolocation: "geolocation",
      notifications: "notifications",
    };
    await this.conn.send("Browser.grantPermissions", {
      permissions: permissions.map((p) => map[p] ?? p),
      origin: options.origin ?? this.origin,
      browserContextId: await this.contextId(),
    });
  }

  async clearPermissions() {
    if (!this.id) return;
    await this.conn
      .send("Browser.resetPermissions", { browserContextId: await this.id })
      .catch(() => {});
  }

  async addInitScript(
    script: string | ((arg: unknown) => unknown),
    arg?: unknown,
  ) {
    for (const page of this.pages) await page.addInitScript(script, arg);
  }

  async setOffline(offline: boolean) {
    for (const page of this.pages) await page.setOffline(offline);
  }

  newCDPSession(page: Page) {
    return Promise.resolve({
      send: (method: string, params?: Record<string, unknown>) =>
        page.cdp(method, params),
      on: (event: string, fn: (data: unknown) => void) => page.onCdp(event, fn),
      detach: () => Promise.resolve(),
    });
  }

  async close() {
    await Promise.all(this.pages.splice(0).map((page) => page.close()));
    if (!this.id) return;
    const browserContextId = await this.id;
    this.id = undefined;
    await this.conn
      .send("Target.disposeBrowserContext", { browserContextId })
      .catch(() => {});
  }
}

export const browser = {
  newContext(options: ContextOptions = {}) {
    return Promise.resolve(new BrowserContext(options));
  },
  newPage(options: ContextOptions = {}) {
    return new BrowserContext(options).newPage();
  },
  version: () => "chrome-headless-shell",
  browserType: () => ({ name: () => "chromium" }),
};
