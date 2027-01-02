// @depends-on css/**
import { join } from "node:path";
import { parseRules, type Rule } from "crassus";
import { compileCached, hashScss } from "../../scripts/lib/css-cache";

export const CSS_DIR = join(__dirname, "../../css");

let sourceHash: string | undefined;

/**
 * Compile a theme entry the way the css tests need it, through the cache
 * every test file and checkout shares. Always the expanded style: a second,
 * compressed compile of the same entry would cost as much again, so a test
 * that needs shipped bytes minifies this instead.
 */
export async function compileEntry(entry: string): Promise<string> {
  return inlineImports(await compileSheet(entry));
}

const entryRules = new Map<string, Promise<Rule[]>>();

const SCREEN = /^@media screen( \/ |$)/;
const SCREEN_AND = /^@media screen and /;

/**
 * The rules a screen applies. The dark themes' tokens are in
 * `@media screen`, since those themes print with White's.
 */
export function screenRules(css: string): Rule[] {
  return parseRules(css)
    .filter((rule) => rule.context !== "@media print")
    .map((rule) => ({
      ...rule,
      context: rule.context.replace(SCREEN, "").replace(SCREEN_AND, "@media "),
    }));
}

/** The entry's rules on a screen, parsed once per test file: all.css takes 60 ms. */
export function compileRules(entry: string): Promise<Rule[]> {
  let rules = entryRules.get(entry);
  if (!rules) {
    rules = compileEntry(entry).then(screenRules);
    entryRules.set(entry, rules);
  }
  return rules;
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

function compileSheet(entry: string): Promise<string> {
  sourceHash ??= hashScss(CSS_DIR);
  return compileCached(entry, {
    cssDir: CSS_DIR,
    sourceHash,
    style: "expanded",
    quiet: true,
  });
}

// Every theme sheet imports it, and it takes 40 s on a loaded machine.
// Compiled inside a test, it dies with the test's timeout, since `bun test`
// kills what a timed-out test started, and the next test starts it again.
await compileSheet("carbon.scss");

const PRINT_BLOCK = /@media print\s*\{(?:[^{}]|\{[^{}]*\})*\}/g;
const ROOT_BLOCK = /(?:^|[\n}])\s*(?::root|html)\s*\{([^{}]*)\}/g;
const VAR = /var\((--[\w-]+)(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g;

/** The custom properties a sheet declares on `:root` or `html`, on a screen. */
export function rootTokens(css: string): Map<string, string> {
  const tokens = new Map<string, string>();
  for (const [, body] of css.replace(PRINT_BLOCK, "").matchAll(ROOT_BLOCK)) {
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
