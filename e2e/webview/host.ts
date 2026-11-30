/**
 * e2e/helpers/host.ts for the WebView harness: one page per file on
 * host.html, where `goto` of a fixture that only mounts one component
 * remounts it in place, reset between tests.
 */
import { afterAll } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect } from "./expect";
import {
  BrowserContext,
  type ContextOptions,
  DEFAULT_VIEWPORT,
  type Page,
} from "./page";
import { createTest, type Mode, type UseOptions } from "./runner";

const FIXTURES = join(import.meta.dir, "../fixtures");
const entries = new Map<string, string | null>();
const FIXTURE_IMPORT = /^import \w+ from "\.\/(\w+Fixture)\.svelte";$/gm;
const MOUNT_IMPORT = /^import \{ mount \} from "\.\/mount";$/m;
const COMMENTS = /^\s*\/\/.*$/gm;
const SINGLE_MOUNT = /^mount\(\w+\);$/m;
const FIXTURE_URL = /^\/([\w-]+)\.html(\?.*)?$/;

function fixtureFor(entry: string) {
  if (!entries.has(entry)) {
    let name: string | null = null;
    try {
      const source = readFileSync(join(FIXTURES, `${entry}.ts`), "utf8");
      const imports = [...source.matchAll(FIXTURE_IMPORT)];
      const rest = source
        .replace(FIXTURE_IMPORT, "")
        .replace(MOUNT_IMPORT, "")
        .replace(SINGLE_MOUNT, "")
        .replace(COMMENTS, "")
        .trim();
      if (imports.length === 1 && SINGLE_MOUNT.test(source) && rest === "")
        name = imports[0][1];
    } catch {}
    entries.set(entry, name);
  }
  return entries.get(entry) ?? null;
}

type HostWindow = {
  __host: {
    mount: (name: string, search: string, keep: boolean) => Promise<void>;
    clear: () => void;
  };
};

function hostMode(): Mode {
  let context: BrowserContext | undefined;
  let page: Page | undefined;
  let onHost = false;
  let mounted: readonly [string, string] | null = null;
  afterAll(async () => {
    await context?.close();
    context = undefined;
    page = undefined;
    onHost = false;
    mounted = null;
  });

  async function open(use: UseOptions) {
    // `launchOptions` picks the browser, as a Playwright worker option does.
    context = new BrowserContext({
      launchOptions: use.launchOptions as ContextOptions["launchOptions"],
    });
    const p = await context.newPage();
    const remount = (fixture: readonly [string, string], keep: boolean) =>
      p.evaluate(
        ([name, search, k]) =>
          (window as unknown as HostWindow).__host.mount(name, search, k),
        [fixture[0], fixture[1], keep] as const,
      );
    const reload = p.reload;
    p.reload = async (options) => {
      if (!onHost || !mounted) return reload(options);
      await remount(mounted, true);
      return null;
    };
    p.goto = async (url, options) => {
      const match = FIXTURE_URL.exec(url);
      const name = match && fixtureFor(match[1]);
      if (!name) {
        onHost = false;
        mounted = null;
        return p.navigate(url, options);
      }
      if (!onHost) {
        await p.navigate("/host.html");
        await p.waitForFunction(
          () => (window as unknown as Partial<HostWindow>).__host !== undefined,
        );
        onHost = true;
      }
      mounted = [name, match[2] ?? ""];
      await remount(mounted, false);
      return null;
    };
    return p;
  }

  return {
    async setup(use) {
      page ??= await open(use);
      const viewport = use.viewport ?? DEFAULT_VIEWPORT;
      const current = page.viewportSize();
      if (
        current.width !== viewport.width ||
        current.height !== viewport.height
      )
        await page.setViewportSize(viewport);
      // Park the pointer where no fixture renders, as helpers/host.ts does.
      await page.mouse.move(viewport.width - 1, viewport.height - 1);
      return { page, context: context as BrowserContext };
    },
    async teardown(p) {
      p.removeAllListeners();
      await p.unrouteAll();
      // Unmount, then let exit animations end: a portalled tooltip leaves
      // the page only after its fade, and the next test would find it.
      const hosted = await p.evaluate(async () => {
        const w = window as unknown as Partial<HostWindow>;
        w.__host?.clear();
        const finite = document.getAnimations().filter((a) => {
          const end = a.effect?.getComputedTiming().endTime;
          return typeof end === "number" && Number.isFinite(end);
        });
        await Promise.race([
          Promise.all(finite.map((a) => a.finished.catch(() => {}))),
          new Promise((r) => setTimeout(r, 1000)),
        ]);
        return w.__host !== undefined;
      });
      if (hosted) await p.keyboard.press("Shift");
      const size = p.viewportSize();
      if (
        size.width !== DEFAULT_VIEWPORT.width ||
        size.height !== DEFAULT_VIEWPORT.height
      )
        await p.setViewportSize(DEFAULT_VIEWPORT);
      await p.emulateMedia({
        media: null,
        colorScheme: null,
        reducedMotion: null,
        forcedColors: null,
        contrast: null,
      });
      await context?.clearPermissions();
    },
  };
}

export const test = createTest(hostMode());
export { expect };
