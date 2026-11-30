/**
 * Strips comments from src/**\/*.{js,svelte} for the published package
 * (see scripts/lib/strip-comments.ts). Every rewrite must parse to the
 * same tree as the original, comments aside, or the script fails without
 * writing. `--compile` checks instead that each compiles to the same code
 * with svelte, which is slower. Run after `build:docs`, which reads the
 * doc comments.
 *
 *   bun scripts/strip-comments.ts            # verify and report only
 *   bun scripts/strip-comments.ts --write    # verify, then rewrite
 *   bun scripts/strip-comments.ts --compile  # verify by compiling
 */
import { parseArgs } from "node:util";
import { Glob } from "bun";
import { compile } from "svelte/compiler";
import {
  type SourceKind,
  stripComments,
  strippedDifference,
} from "./lib/strip-comments";

const { values } = parseArgs({
  options: {
    write: { type: "boolean", default: false },
    compile: { type: "boolean", default: false },
  },
});

// Minify whitespace: dropping a JSDoc cast such as
// `/** @type {HTMLDivElement} */ (ref)` can make Svelte print an object
// on one line, which changes the layout but not the code.
const transpiler = new Bun.Transpiler({ loader: "js", minifyWhitespace: true });

/** Comment-free, whitespace-free JS for `code`. */
function normalize(code: string): string {
  return transpiler.transformSync(code);
}

function compiled(path: string, code: string): string {
  if (!path.endsWith(".svelte")) return normalize(code);
  const { js, css, warnings } = compile(code, {
    filename: path,
    generate: "client",
  });
  return [
    normalize(js.code),
    css?.code ?? "",
    warnings.map((w) => w.code).join(","),
  ].join("\n");
}

/** Why `stripped` isn't `code` without its comments, or `null`. */
function problem(
  path: string,
  code: string,
  stripped: string,
  kind: SourceKind,
): string | null {
  if (!values.compile) return strippedDifference(code, stripped, kind);
  return compiled(path, code) === compiled(path, stripped)
    ? null
    : "compiled output changed";
}

const failures: string[] = [];
let files = 0;
let before = 0;
let after = 0;

for await (const path of new Glob("src/**/*.{js,svelte}").scan()) {
  const code = await Bun.file(path).text();
  const kind = path.endsWith(".svelte") ? "svelte" : "js";
  const stripped = stripComments(code, kind);
  before += code.length;
  after += stripped.length;
  if (stripped === code) continue;

  const found = problem(path, code, stripped, kind);
  if (found) {
    failures.push(`${path}: ${found}`);
    continue;
  }
  files++;
  if (values.write) await Bun.write(path, stripped);
}

console.log(
  `[strip-comments] ${files} files, ${before} -> ${after} B (-${before - after})${values.write ? "" : " (dry run)"}`,
);

if (failures.length > 0) {
  console.error("  changed more than comments, nothing written for:");
  for (const failure of failures) console.error(`  ${failure}`);
  process.exit(1);
}
