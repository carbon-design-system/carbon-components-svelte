// @depends-on css/**
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { compileAsync } from "sass-embedded";
import { scssFiles } from "./scss-files";

export const CSS_DIR = join(__dirname, "../../css");
const CACHE_DIR = join(__dirname, "../../node_modules/.cache/ccs-css-tests");

let sourceHash: string | undefined;
function hashSources(): string {
  if (sourceHash) return sourceHash;
  const hash = createHash("sha1");
  for (const file of scssFiles(CSS_DIR).sort())
    hash.update(file).update(readFileSync(file));
  sourceHash = hash.digest("hex").slice(0, 16);
  return sourceHash;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Resolves true once this worker holds the lock, false when the output
// appeared meanwhile or the lock looks stale and waiting should stop.
async function claim(
  cached: string,
  lock: string,
  waited = 0,
): Promise<boolean> {
  if (existsSync(cached)) return false;
  try {
    mkdirSync(lock);
    return true;
  } catch {
    if (waited > 45_000) return false;
    await sleep(100);
    return claim(cached, lock, waited + 100);
  }
}

/**
 * Compile a theme entry the way the css tests need it. Each test file runs
 * in its own worker, so a dozen of them compiling the same sheet at once is
 * what made this suite slow and its timeouts flaky. Results are cached on
 * disk under a hash of every `.scss` source, and a lock directory lets the
 * first worker compile while the rest wait for its output. Always the
 * expanded style: a second, compressed compile of the same entry would cost
 * as much again, so a test that needs shipped bytes minifies this instead.
 */
export async function compileEntry(entry: string): Promise<string> {
  return inlineImports(await compileSheet(entry));
}

const SHEET_IMPORT = /@import\s+"\.\/([\w-]+)\.css";\n?/g;

/**
 * The theme entries `@import "./carbon.css"` (and `prose-<theme>` imports
 * `prose.css`), as a bundler resolves them for the published sheets. The
 * tests read a sheet whole, so each import is replaced by the compiled
 * entry it names.
 */
async function inlineImports(css: string): Promise<string> {
  const parts: string[] = [];
  let last = 0;
  for (const match of css.matchAll(SHEET_IMPORT)) {
    parts.push(css.slice(last, match.index));
    // eslint-disable-next-line no-await-in-loop -- each import is inlined in order
    parts.push(await compileEntry(`${match[1]}.scss`));
    last = match.index + match[0].length;
  }
  return parts.join("") + css.slice(last);
}

async function compileSheet(entry: string): Promise<string> {
  const key = `${hashSources()}-${entry}`;
  const cached = join(CACHE_DIR, `${key}.css`);
  const lock = join(CACHE_DIR, `${key}.lock`);
  mkdirSync(CACHE_DIR, { recursive: true });

  const owner = await claim(cached, lock);
  if (existsSync(cached)) return readFileSync(cached, "utf8");

  try {
    const { css } = await compileAsync(join(CSS_DIR, entry), {
      style: "expanded",
      loadPaths: [join(CSS_DIR, "vendor")],
      quietDeps: true,
      silenceDeprecations: [
        "import",
        "global-builtin",
        "color-functions",
        "if-function",
      ],
      logger: { warn() {}, debug() {} },
    });
    const partial = `${cached}.${process.pid}.tmp`;
    writeFileSync(partial, css);
    renameSync(partial, cached);
    return css;
  } finally {
    if (owner) rmSync(lock, { recursive: true, force: true });
  }
}

const ROOT_BLOCK = /(?:^|[\n}])\s*(?::root|html)\s*\{([^{}]*)\}/g;
const VAR = /var\((--[\w-]+)(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g;

/** The custom properties a sheet declares on `:root` or `html`. */
export function rootTokens(css: string): Map<string, string> {
  const tokens = new Map<string, string>();
  for (const [, body] of css.matchAll(ROOT_BLOCK)) {
    for (const declaration of body.split(";")) {
      const colon = declaration.indexOf(":");
      const name = declaration.slice(0, colon).trim();
      if (name.startsWith("--")) {
        tokens.set(name, declaration.slice(colon + 1).trim());
      }
    }
  }
  return tokens;
}

/**
 * `value` with each `var()` replaced by what `tokens` declares, or its
 * fallback: the value a browser computes where only `:root` sets them.
 */
export function resolveTokens(
  value: string,
  tokens: Map<string, string>,
): string {
  let resolved = value;
  for (let depth = 0; depth < 8 && resolved.includes("var("); depth++) {
    resolved = resolved.replace(
      VAR,
      (whole, name: string, fallback: string | undefined) =>
        tokens.get(name) ?? fallback?.trim() ?? whole,
    );
  }
  return resolved;
}

/**
 * A theme sheet with every `var()` resolved against the tokens its theme
 * declares on `:root`, as a page with only that sheet computes them.
 * `tokensFrom` names the entry that declares them, for a sheet such as
 * `prose-white.scss` that reads the tokens `white.scss` sets.
 */
export async function compileResolved(
  entry: string,
  tokensFrom = entry,
): Promise<string> {
  const [css, tokenSheet] = await Promise.all([
    compileEntry(entry),
    compileEntry(tokensFrom),
  ]);
  return resolveTokens(css, rootTokens(tokenSheet));
}
