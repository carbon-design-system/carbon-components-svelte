/**
 * Playwright's `test` on bun:test: fixtures (`page`, `context`, `browser`,
 * `browserName`), `describe`, hooks, `use`, `skip`/`fixme` and `step`.
 * Hooks run inside each bun test, so the fixtures exist before them.
 */
import {
  afterAll as bunAfterAll,
  beforeAll as bunBeforeAll,
  describe as bunDescribe,
  test as bunTest,
} from "bun:test";
import { closeConnections } from "./cdp";
import { softErrors } from "./expect";
import {
  baseURL,
  browser,
  BrowserContext,
  type ContextOptions,
  DEFAULT_VIEWPORT,
  type Page,
} from "./page";

const TEST_TIMEOUT = Number(process.env.E2E_TEST_TIMEOUT ?? 30_000);

type Viewport = { width: number; height: number };
export type UseOptions = {
  viewport?: Viewport | null;
  colorScheme?: "light" | "dark" | "no-preference";
  reducedMotion?: "reduce" | "no-preference";
  forcedColors?: "active" | "none";
  contrast?: "more" | "no-preference";
  [k: string]: unknown;
};

export type Fixtures = {
  page: Page;
  context: BrowserContext;
  browser: typeof browser;
  browserName: "chromium";
  baseURL: string;
  viewport: Viewport;
  isMobile: false;
  hasTouch: false;
};

type Hook = (fixtures: Fixtures, info: TestInfo) => unknown;
type Condition = boolean | ((fixtures: Fixtures) => boolean);

type Scope = {
  parent?: Scope;
  titles: string[];
  beforeEach: Hook[];
  afterEach: Hook[];
  use: UseOptions;
  skips: { kind: "skip" | "fixme"; condition: Condition; reason?: string }[];
};

class Skip extends Error {}

export type TestInfo = {
  title: string;
  titlePath: string[];
  retry: number;
  project: { name: string; use: { viewport: Viewport; baseURL: string } };
  annotations: { type: string; description?: string }[];
  timeout: number;
  outputDir: string;
  outputPath: (...parts: string[]) => string;
  skip: (condition?: Condition, reason?: string) => void;
  fixme: (condition?: Condition, reason?: string) => void;
  setTimeout: (ms: number) => void;
  slow: () => void;
  attach: () => Promise<void>;
  config: { workers: number };
};

/** Workers in this run, as run.ts passes them from `--parallel`. */
const WORKERS = Number(process.env.E2E_WORKERS ?? 1);

/** What a Playwright worker-scoped hook receives. */
const workerFixtures = { browser, browserName: "chromium" as const };

/** Per-file state: a mode's page lives for the file, like a worker page. */
export type Mode = {
  /** Opens or resets the page before each test. */
  setup: (use: UseOptions) => Promise<{ page: Page; context: BrowserContext }>;
  teardown: (page: Page) => Promise<void>;
};

let running: { fixtures: Fixtures } | null = null;
// The scope whose beforeAll or afterAll is running.
let hookScope: Scope | null = null;

type WorkerHook = (fixtures: typeof workerFixtures, info: TestInfo) => unknown;

function scopeChain(scope: Scope) {
  const chain: Scope[] = [];
  for (let s: Scope | undefined = scope; s; s = s.parent) chain.unshift(s);
  return chain;
}

function evaluate(condition: Condition, fixtures: Fixtures) {
  return typeof condition === "function" ? condition(fixtures) : condition;
}

export function createTest(mode: Mode) {
  // After the mode's own afterAll, which disposes its context.
  bunAfterAll(closeConnections);
  const root: Scope = {
    titles: [],
    beforeEach: [],
    afterEach: [],
    use: {},
    skips: [],
  };
  let current = root;

  function register(
    title: string,
    a: unknown,
    b?: unknown,
    kind: "test" | "skip" | "only" | "fixme" = "test",
  ) {
    const fn = (typeof a === "function" ? a : b) as Hook | undefined;
    const details = (typeof a === "object" && a ? a : {}) as {
      tag?: string | string[];
    };
    const tags = details.tag ? [details.tag].flat().join(" ") : "";
    const name = tags ? `${title} ${tags}` : title;
    const scope = current;
    if (kind === "skip" || kind === "fixme" || !fn) {
      // Playwright's `test.skip(title, fn)` and `test.fixme` register skips.
      // eslint-disable-next-line bun:test/no-disabled-tests
      bunTest.skip(name, () => {});
      return;
    }
    const body = async () => {
      const chain = scopeChain(scope);
      const use: UseOptions = Object.assign({}, ...chain.map((s) => s.use));
      const { page, context } = await mode.setup(use);
      const fixtures: Fixtures = {
        page,
        context,
        browser,
        browserName: "chromium",
        baseURL,
        viewport: (use.viewport ?? DEFAULT_VIEWPORT) as Viewport,
        isMobile: false,
        hasTouch: false,
      };
      const info = makeInfo([...chain.flatMap((s) => s.titles), title]);
      running = { fixtures };
      softErrors.length = 0;
      let error: unknown;
      try {
        for (const s of chain)
          for (const skip of s.skips)
            if (evaluate(skip.condition, fixtures)) throw new Skip(skip.reason);
        for (const s of chain)
          for (const hook of s.beforeEach) await hook(fixtures, info);
        await fn(fixtures, info);
      } catch (e) {
        // bun test can't mark a running test skipped, so it reports a pass;
        // say so, or a skip that should not happen hides as a pass.
        if (e instanceof Skip)
          console.log(
            `(skip) ${info.titlePath.join(" > ")}${e.message ? `: ${e.message}` : ""}`,
          );
        else error = e;
      }
      try {
        for (const s of [...chain].reverse())
          for (const hook of s.afterEach) await hook(fixtures, info);
      } catch (e) {
        error ??= e;
      } finally {
        running = null;
        await mode.teardown(page);
      }
      if (error) throw error;
      if (softErrors.length) {
        const errors = softErrors.splice(0);
        throw new AggregateError(
          errors,
          errors.map((e) => e.message).join("\n\n"),
        );
      }
    };
    (kind === "only" ? bunTest.only : bunTest)(name, body, TEST_TIMEOUT);
  }

  function makeInfo(titlePath: string[]): TestInfo {
    return {
      title: titlePath.at(-1) ?? "",
      titlePath,
      retry: 0,
      project: {
        name: "chromium",
        use: { viewport: DEFAULT_VIEWPORT, baseURL },
      },
      annotations: [],
      timeout: TEST_TIMEOUT,
      outputDir: "test-results",
      outputPath: (...parts) => ["test-results", ...parts].join("/"),
      skip: (condition?: Condition, reason?: string) =>
        skipOrMark("skip", condition ?? true, reason),
      fixme: (condition?: Condition, reason?: string) =>
        skipOrMark("fixme", condition ?? true, reason),
      setTimeout: () => {},
      slow: () => {},
      attach: async () => {},
      config: { workers: WORKERS },
    };
  }

  /**
   * A beforeAll or afterAll in `scope`: a `test.skip(condition)` it calls
   * skips that scope's tests, not the file's.
   */
  function hook(scope: Scope, fn: WorkerHook) {
    return async () => {
      const outer = hookScope;
      hookScope = scope;
      try {
        await fn(workerFixtures, makeInfo(scope.titles));
      } finally {
        hookScope = outer;
      }
    };
  }

  /** `test.skip(cond, reason)`: skips the running test, or marks the scope. */
  function skipOrMark(
    kind: "skip" | "fixme",
    condition: Condition = true,
    reason?: string,
  ) {
    if (running) {
      if (evaluate(condition, running.fixtures)) throw new Skip(reason);
      return;
    }
    const scope = hookScope ?? current;
    if (hookScope) {
      // A hook runs once, so evaluate its condition now.
      if (evaluate(condition, workerFixtures as unknown as Fixtures))
        scope.skips.push({ kind, condition: true, reason });
      return;
    }
    scope.skips.push({ kind, condition, reason });
  }

  function describe(
    title: string | (() => void),
    a?: unknown,
    b?: unknown,
    kind?: "skip" | "only",
  ) {
    const fn = (
      typeof title === "function" ? title : typeof a === "function" ? a : b
    ) as () => void;
    const name = typeof title === "string" ? title : "";
    const parent = current;
    const scope: Scope = {
      parent,
      titles: name ? [name] : [],
      beforeEach: [],
      afterEach: [],
      use: {},
      skips: kind === "skip" ? [{ kind: "skip", condition: true }] : [],
    };
    const run = () => {
      current = scope;
      try {
        fn();
      } finally {
        current = parent;
      }
    };
    // `test.describe.only` passes through to bun's own.
    // eslint-disable-next-line bun:test/no-focused-tests
    if (kind === "only") bunDescribe.only(name, run);
    else bunDescribe(name, run);
  }
  const describeFn = Object.assign(
    (t: string | (() => void), a?: unknown, b?: unknown) => describe(t, a, b),
    {
      skip: (t: string, a?: unknown, b?: unknown) => describe(t, a, b, "skip"),
      fixme: (t: string, a?: unknown, b?: unknown) => describe(t, a, b, "skip"),
      only: (t: string, a?: unknown, b?: unknown) => describe(t, a, b, "only"),
      serial: (t: string, a?: unknown, b?: unknown) => describe(t, a, b),
      parallel: (t: string, a?: unknown, b?: unknown) => describe(t, a, b),
      configure: () => {},
    },
  );
  Object.assign(describeFn.serial, {
    only: describeFn.only,
    skip: describeFn.skip,
  });
  Object.assign(describeFn.parallel, {
    only: describeFn.only,
    skip: describeFn.skip,
  });

  const isRegistration = (a: unknown) => typeof a === "string";

  const test = Object.assign(
    (title: string, a: unknown, b?: unknown) => register(title, a, b),
    {
      describe: describeFn,
      only: (title: string, a: unknown, b?: unknown) =>
        register(title, a, b, "only"),
      skip: (a?: unknown, b?: unknown, c?: unknown) =>
        isRegistration(a) &&
        (typeof b === "function" || typeof c === "function")
          ? register(a as string, b, c, "skip")
          : skipOrMark(
              "skip",
              (a ?? true) as Condition,
              b as string | undefined,
            ),
      fixme: (a?: unknown, b?: unknown, c?: unknown) =>
        isRegistration(a) &&
        (typeof b === "function" || typeof c === "function")
          ? register(a as string, b, c, "fixme")
          : skipOrMark(
              "fixme",
              (a ?? true) as Condition,
              b as string | undefined,
            ),
      fail: (title: string, a: unknown, b?: unknown) =>
        register(title, a, b, "skip"),
      slow: () => {},
      setTimeout: () => {},
      use: (options: UseOptions) => Object.assign(current.use, options),
      beforeEach: (fn: Hook) => current.beforeEach.push(fn),
      afterEach: (fn: Hook) => current.afterEach.push(fn),
      beforeAll: (fn: WorkerHook) => bunBeforeAll(hook(current, fn)),
      afterAll: (fn: WorkerHook) => bunAfterAll(hook(current, fn)),
      step: <T>(_title: string, fn: () => T | Promise<T>) =>
        Promise.resolve(fn()),
      info: () => makeInfo([]),
      extend: () => {
        throw new Error("test.extend is not supported in the WebView harness");
      },
    },
  );
  return test;
}

/**
 * A fresh page in a fresh browser context per test, as `@playwright/test`'s
 * own `page` fixture gives.
 */
export function freshMode(): Mode {
  let context: BrowserContext | undefined;
  return {
    async setup(use) {
      context = new BrowserContext({
        viewport: use.viewport ?? DEFAULT_VIEWPORT,
        colorScheme: use.colorScheme,
        reducedMotion: use.reducedMotion,
        forcedColors: use.forcedColors,
        contrast: use.contrast,
        hasTouch: use.hasTouch as boolean | undefined,
        isMobile: use.isMobile as boolean | undefined,
        locale: use.locale as string | undefined,
        launchOptions: use.launchOptions as ContextOptions["launchOptions"],
      });
      return { page: await context.newPage(), context };
    },
    async teardown() {
      await context?.close();
      context = undefined;
    },
  };
}
