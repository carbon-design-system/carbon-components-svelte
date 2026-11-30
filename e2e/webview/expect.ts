/**
 * Playwright's `expect`: retrying matchers on locators and pages, `soft`,
 * `poll`, `toPass` and `configure`; every other value goes to bun:test.
 */
import { expect as bunExpect } from "bun:test";
import { Locator, Page, poll } from "./page";

const DEFAULT_TIMEOUT = 5_000;

/** Soft failures of the running test; test.ts throws them at its end. */
export const softErrors: Error[] = [];

type MatcherArgs = { expected: unknown; options: Record<string, unknown> };

/** Maps a Playwright matcher call to the in-page matcher's expected and options. */
function args(name: string, a: unknown[]): MatcherArgs {
  const serialize = (v: unknown): unknown =>
    v instanceof RegExp
      ? { source: v.source, flags: v.flags }
      : Array.isArray(v)
        ? v.map(serialize)
        : v;
  switch (name) {
    case "toHaveAttribute":
      return {
        expected: serialize(
          typeof a[1] === "object" && !(a[1] instanceof RegExp)
            ? undefined
            : a[1],
        ),
        options: {
          name: a[0],
          ...(typeof a[1] === "object" && !(a[1] instanceof RegExp)
            ? a[1]
            : (a[2] ?? {})),
        },
      };
    case "toHaveCSS":
    case "toHaveJSProperty":
      return {
        expected: serialize(a[1]),
        options: { name: a[0], ...((a[2] as object) ?? {}) },
      };
    case "toBeVisible":
    case "toBeHidden":
    case "toBeAttached":
    case "toBeChecked":
    case "toBeDisabled":
    case "toBeEnabled":
    case "toBeEditable":
    case "toBeEmpty":
    case "toBeFocused":
    case "toBeInViewport":
      return {
        expected: undefined,
        options: (a[0] as Record<string, unknown>) ?? {},
      };
    default:
      return {
        expected: serialize(a[0]),
        options: (a[1] as Record<string, unknown>) ?? {},
      };
  }
}

const show = (v: unknown) =>
  typeof v === "string" ? JSON.stringify(v) : Bun.inspect(v);

function locatorMatchers(
  target: Locator,
  isNot: boolean,
  message?: string,
  soft = false,
  configured?: number,
) {
  return new Proxy({} as Record<string, unknown>, {
    get(_, name: string) {
      if (name === "not")
        return locatorMatchers(target, !isNot, message, soft, configured);
      return async (...a: unknown[]) => {
        const { expected, options } = args(name, a);
        const timeout =
          (options.timeout as number | undefined) ??
          configured ??
          DEFAULT_TIMEOUT;
        let last: { pass: boolean; actual: unknown } | undefined;
        try {
          // The page waits frame by frame; Bun only retries when the wait
          // itself fails, as when a navigation replaces the document.
          const deadline = Date.now() + timeout;
          await poll(
            async () => {
              const r = await target.pageRef.wv<
                { pass: boolean; actual: unknown } | { error: string }
              >(
                "assertUntil",
                target.steps,
                target.description,
                name,
                expected,
                options,
                isNot,
                Math.max(0, deadline - Date.now()),
              );
              if ("error" in r) throw new Error(r.error);
              last = r;
              return r.pass !== isNot;
            },
            timeout,
            name,
          );
        } catch (e) {
          const text = String(e);
          const error = new Error(
            `${message ? `${message}\n\n` : ""}expect(${target.description}).${isNot ? "not." : ""}${name}(${a
              .slice(
                0,
                name === "toHaveAttribute" || name === "toHaveCSS" ? 2 : 1,
              )
              .map(show)
              .join(", ")}) failed\n\n` +
              `Expected: ${isNot ? "not " : ""}${show(a[name === "toHaveAttribute" || name === "toHaveCSS" ? 1 : 0] ?? true)}\n` +
              `Received: ${last ? show(last.actual) : "<no read>"}\n` +
              `Timeout: ${timeout}ms${text.includes("timed out") ? "" : `\n${text}`}`,
          );
          if (soft) softErrors.push(error);
          else throw error;
        }
      };
    },
  });
}

function pageMatchers(
  page: Page,
  isNot: boolean,
  message?: string,
  soft = false,
  configured?: number,
) {
  return new Proxy({} as Record<string, unknown>, {
    get(_, name: string) {
      if (name === "not")
        return pageMatchers(page, !isNot, message, soft, configured);
      return async (
        expected: string | RegExp,
        options: { timeout?: number } = {},
      ) => {
        const read =
          name === "toHaveURL"
            ? () => page.url()
            : name === "toHaveTitle"
              ? () => page.title()
              : null;
        if (!read)
          throw new Error(
            `unsupported page matcher in the WebView harness: ${name}`,
          );
        let actual = "";
        const test = (v: string) =>
          typeof expected === "string"
            ? v === new URL(expected, page.url() || "http://x").href ||
              v === expected
            : expected.test(v);
        try {
          await poll(
            async () => {
              actual = await read();
              return test(actual) !== isNot;
            },
            options.timeout ?? configured ?? DEFAULT_TIMEOUT,
            name,
          );
        } catch {
          const error = new Error(
            `${message ? `${message}\n\n` : ""}expect(page).${isNot ? "not." : ""}${name}(${show(expected)}) failed\nReceived: ${show(actual)}`,
          );
          if (soft) softErrors.push(error);
          else throw error;
        }
      };
    },
  });
}

/** bun:test matchers, with failures collected instead of thrown when soft. */
function valueMatchers(
  value: unknown,
  message: string | undefined,
  soft: boolean,
): unknown {
  const real = bunExpect(value, message);
  const wrap = (target: Record<string, unknown>): unknown =>
    new Proxy(target, {
      get(t, name: string) {
        if (name === "toPass" && typeof value === "function")
          return (options: { timeout?: number; intervals?: number[] } = {}) =>
            toPass(value as () => unknown, options, message, soft);
        const prop = t[name];
        if (name === "not" || name === "resolves" || name === "rejects")
          return wrap(prop as Record<string, unknown>);
        if (typeof prop !== "function") return prop;
        if (!soft) return (prop as (...x: unknown[]) => unknown).bind(t);
        return (...a: unknown[]) => {
          try {
            const r = (prop as (...x: unknown[]) => unknown).apply(t, a);
            if (r instanceof Promise) return r.catch((e) => softErrors.push(e));
            return r;
          } catch (e) {
            softErrors.push(e as Error);
          }
        };
      },
    });
  return wrap(real as unknown as Record<string, unknown>);
}

async function toPass(
  fn: () => unknown,
  options: { timeout?: number; intervals?: number[] },
  message: string | undefined,
  soft: boolean,
) {
  const deadline = Date.now() + (options.timeout ?? DEFAULT_TIMEOUT);
  const intervals = options.intervals ?? [100, 250, 500, 1000];
  let last: unknown;
  for (let i = 0; ; i++) {
    try {
      await fn();
      return;
    } catch (e) {
      last = e;
    }
    if (Date.now() >= deadline) break;
    await Bun.sleep(intervals[Math.min(i, intervals.length - 1)]);
  }
  const error = new Error(
    `${message ? `${message}\n\n` : ""}toPass() timed out\n${last}`,
  );
  if (soft) softErrors.push(error);
  else throw error;
}

function make(soft: boolean, timeout?: number) {
  return (value: unknown, message?: string | { message?: string }) => {
    const text = typeof message === "string" ? message : message?.message;
    if (value instanceof Locator)
      return locatorMatchers(value, false, text, soft, timeout);
    if (value instanceof Page)
      return pageMatchers(value, false, text, soft, timeout);
    return valueMatchers(value, text, soft);
  };
}

type BunMatcher = (...args: unknown[]) => unknown;
type BunMatchers = Record<string, BunMatcher> & {
  not: Record<string, BunMatcher>;
};

type Expect = ((
  value: unknown,
  message?: string | { message?: string },
) => unknown) & {
  soft: (value: unknown, message?: string | { message?: string }) => unknown;
  poll: (
    fn: () => unknown,
    options?:
      { timeout?: number; intervals?: number[]; message?: string } | string,
  ) => unknown;
  configure: (options: { timeout?: number; soft?: boolean }) => Expect;
  [k: string]: unknown;
};

export const expect = make(false) as Expect;
expect.soft = make(true);

for (const key of [
  "any",
  "anything",
  "arrayContaining",
  "objectContaining",
  "stringContaining",
  "stringMatching",
  "closeTo",
  "not",
  "extend",
  "assertions",
  "hasAssertions",
]) {
  const v = (bunExpect as unknown as Record<string, unknown>)[key];
  if (v !== undefined) expect[key] = v;
}

expect.poll = (fn, opts = {}) => {
  const options = typeof opts === "string" ? { message: opts } : opts;
  const timeout = options.timeout ?? DEFAULT_TIMEOUT;
  const intervals = options.intervals ?? [100, 250, 500, 1000];
  const build = (isNot: boolean): unknown =>
    new Proxy(
      {},
      {
        get(_, name: string) {
          if (name === "not") return build(!isNot);
          return async (...a: unknown[]) => {
            const deadline = Date.now() + timeout;
            let last: unknown;
            for (let i = 0; ; i++) {
              try {
                const value = await fn();
                const m = bunExpect(
                  value,
                  options.message,
                ) as unknown as BunMatchers;
                (isNot ? m.not : m)[name](...a);
                return;
              } catch (e) {
                last = e;
              }
              if (Date.now() >= deadline) throw last;
              await Bun.sleep(intervals[Math.min(i, intervals.length - 1)]);
            }
          };
        },
      },
    );
  return build(false);
};

expect.configure = (options) => {
  const configured = make(!!options.soft, options.timeout) as Expect;
  Object.assign(configured, expect);
  configured.soft = make(true, options.timeout);
  return configured;
};
