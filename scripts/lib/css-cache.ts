// @depends-on css/**
import { createHash } from "node:crypto";
import {
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { Glob } from "bun";
import { markRead, pruneUnread } from "../../docs/scripts/cache-prune.ts";
import { type Chunk, joinChunks, splitCarbon } from "./css-chunks";
import { compileSass, SASS_VERSION } from "./sass";

const POLL_MS = 100;
const MAX_WAIT_MS = 120_000;

function cacheHome(): string {
  if (process.env.XDG_CACHE_HOME) return process.env.XDG_CACHE_HOME;
  return process.platform === "darwin"
    ? path.join(os.homedir(), "Library/Caches")
    : path.join(os.homedir(), ".cache");
}

/** Shared by every checkout on the machine, except in CI, which saves it. */
export function sharedCacheDir(name: string, ciName = `ccs-${name}`): string {
  return process.env.CI
    ? path.join(import.meta.dir, "../../node_modules/.cache", ciName)
    : path.join(cacheHome(), "carbon-components-svelte", name);
}

const CACHE_DIR = sharedCacheDir("css", "ccs-css-tests");

/** A hash of every `.scss` file under `cssDir`, by path and content. */
export function hashScss(cssDir: string): string {
  const hash = createHash("sha256");
  const files = Array.from(new Glob("**/*.scss").scanSync({ cwd: cssDir }));
  for (const file of files.sort()) {
    hash.update(`${file}\0`);
    hash.update(readFileSync(path.join(cssDir, file)));
    hash.update("\0");
  }
  return hash.digest("hex");
}

function read(file: string): string | undefined {
  try {
    const text = readFileSync(file, "utf8");
    markRead(file);
    return text;
  } catch {
    return undefined;
  }
}

function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // EPERM: it runs, as another user.
    return error instanceof Error && "code" in error && error.code === "EPERM";
  }
}

function lockOwner(lock: string): number | undefined {
  try {
    return Number(readFileSync(lock, "utf8")) || undefined;
  } catch {
    return undefined;
  }
}

/**
 * Resolves once this process holds `lock`, or once `cached` exists. A lock
 * whose process is gone, as a killed test run leaves, is taken over.
 */
async function claim(cached: string, lock: string, waited = 0): Promise<void> {
  try {
    writeFileSync(lock, String(process.pid), { flag: "wx" });
    return;
  } catch {
    if (waited > MAX_WAIT_MS) return;
    const owner = lockOwner(lock);
    if (owner !== undefined && !isRunning(owner)) rmSync(lock, { force: true });
  }
  await Bun.sleep(POLL_MS);
  if (read(cached) !== undefined) return;
  await claim(cached, lock, waited + POLL_MS);
}

function store(cached: string, css: string) {
  const partial = `${cached}.${process.pid}.tmp`;
  writeFileSync(partial, css);
  renameSync(partial, cached);
}

function chunkKey({ source, files }: Chunk): string {
  const hash = createHash("sha256").update(`${SASS_VERSION}\0${source}\0`);
  for (const file of files) hash.update(readFileSync(file)).update("\0");
  return hash.digest("hex");
}

/**
 * `carbon.scss` from its chunks, of which an edit to a partial compiles one
 * or a few. CI compiles the sheet whole, and checks that the two match
 * (tests/css/carbon-chunks.test.ts).
 */
export async function compileChunks(
  cssDir: string,
  { quiet, cacheDir = CACHE_DIR }: { quiet?: boolean; cacheDir?: string } = {},
): Promise<string> {
  const sheets = splitCarbon(cssDir).map(async (chunk) => {
    const key = chunkKey(chunk);
    const cached = path.join(cacheDir, `${key}.css`);
    const hit = read(cached);
    if (hit !== undefined) return hit;
    const { css } = await compileSass(path.join(cssDir, "carbon.scss"), {
      loadPath: path.join(cssDir, "vendor"),
      source: chunk.source,
      quiet,
    });
    if (chunkKey(chunk) === key) store(cached, css);
    return css;
  });
  return joinChunks(await Promise.all(sheets));
}

type CachedCompile = {
  cssDir: string;
  /** From `hashScss(cssDir)`, so a caller with many entries hashes once. */
  sourceHash: string;
  style: "expanded" | "compressed";
  quiet?: boolean;
  /** For tests. */
  cacheDir?: string;
  compile?: (
    file: string,
    options: Parameters<typeof compileSass>[1],
  ) => Promise<{ css: string }>;
};

/**
 * Compiles `css/<entry>`, or reads the result of an earlier compile of the
 * same sources. One process compiles an entry while the others wait for it.
 */
export async function compileCached(
  entry: string,
  {
    cssDir,
    sourceHash,
    style,
    quiet,
    cacheDir = CACHE_DIR,
    compile = compileSass,
  }: CachedCompile,
): Promise<string> {
  const key = createHash("sha256")
    .update([SASS_VERSION, sourceHash, style, entry].join("\0"))
    .digest("hex");
  const cached = path.join(cacheDir, `${key}.css`);
  const hit = read(cached);
  if (hit !== undefined) return hit;

  mkdirSync(cacheDir, { recursive: true });
  const lock = `${cached}.lock`;
  await claim(cached, lock);
  try {
    const waitedFor = read(cached);
    if (waitedFor !== undefined) return waitedFor;
    const inChunks =
      entry === "carbon.scss" &&
      style === "expanded" &&
      compile === compileSass &&
      !process.env.CI;
    const chunked = inChunks
      ? await compileChunks(cssDir, { quiet, cacheDir }).catch(() => undefined)
      : undefined;
    // Whole when a chunk fails: it names the file and line of a Sass error.
    const css =
      chunked ??
      (
        await compile(path.join(cssDir, entry), {
          loadPath: path.join(cssDir, "vendor"),
          style,
          quiet,
        })
      ).css;
    // A rebase or an edit during the compile would store the new sources'
    // CSS under the old ones' hash, for every checkout.
    if (hashScss(cssDir) === sourceHash) {
      store(cached, css);
      pruneUnread(cacheDir);
    }
    return css;
  } finally {
    if (lockOwner(lock) === process.pid) rmSync(lock, { force: true });
  }
}
