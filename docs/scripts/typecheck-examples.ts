// Needs the library's .d.ts files: run `bun run build:docs` at the root.
//
// Checks each page as the component the site's preprocessors make of it,
// and the framed examples, against tsconfig.examples.json: the package's
// exports, in plain JS as a reader copies them.
import path from "node:path";
import { typecheck } from "svelte-typecheck";

const DOCS = path.resolve(import.meta.dirname, "..");

/**
 * The examples are plain JS, so TypeScript widens their literals and types
 * DOM events loosely. A JavaScript reader never hits these.
 */
const IGNORED = [
  // `let kind = "red"` widens to `string`, not Tag's `"red" | …`.
  /^Type '(string|number|boolean)(\[\])?' is not assignable to type/,
  // `const headers = [{ key: "name" }]` widens `key` to `string`.
  /^Type '.*\bkey: string\b.*\[\]' is not assignable to type 'readonly DataTableHeader</,
  // `{ status: "success" }` widens `status` to `string`, not Timeline's
  // `"success" | …`.
  /^Type '.*\bstatus: string\b.*\[\]' is not assignable to type 'readonly TimelineEvent\[\]'/,
  // `const columns = [{ key: "cost", columnAlign: "end" }]` widens `columnAlign`
  // to `string`.
  /^Type '.*\bcolumnAlign: string\b.*\[\]' is not assignable to type 'readonly DataGridColumn\[\]'/,
  // `e.target.value`: the target is typed `EventTarget`.
  /^Property '\w+' does not exist on type '(EventTarget|Element)'/,
  // `new Date(a) - new Date(b)`, and `a - b` on a `string | number` cell.
  /^The (left|right)-hand side of an arithmetic operation must be/,
];

/**
 * Library typing gaps that TypeScript users hit too. Fix the type, then
 * delete the entry: a stale entry fails the run.
 */
const KNOWN: Array<[file: string, message: RegExp]> = [
  // `sort` gets the union of every cell type, so `new Date(a)` fails.
  ["src/pages/components/DataTable.md", /^No overload matches this call/],
];
const knownHits = new Set<number>();

const result = await typecheck({
  cwd: path.dirname(DOCS),
  workspace: "docs",
  tsconfig: "tsconfig.examples.json",
  // svelte-bun's plugin, whose options are the site's Svelte config.
  config: "scripts/svelte.ts",
  pages: true,
  checker: "bun",
});

let errors = 0;
for (const d of result.diagnostics) {
  if (d.severity !== "error") continue;
  const message = d.message.split("\n")[0];
  if (IGNORED.some((re) => re.test(message))) continue;
  const file = path.relative(DOCS, d.file);
  const known = KNOWN.findIndex(([f, re]) => f === file && re.test(message));
  if (known !== -1) {
    knownHits.add(known);
    continue;
  }
  errors++;
  console.log(`${file}:${d.line}:${d.column}  ${message}`);
}
for (const [i, [file, re]] of KNOWN.entries()) {
  if (knownHits.has(i)) continue;
  errors++;
  console.log(`${file}  Fixed? Remove its KNOWN entry: ${re}`);
}
// A run that checks no pages passes with nothing to report.
const unchecked = result.uncheckedJsPages ?? 0;
if (unchecked > 0) {
  errors++;
  console.log(
    `${unchecked} pages not checked: tsconfig.examples.json needs checkJs`,
  );
} else if (!result.pages) {
  errors++;
  console.log("No pages checked: the Svelte config lists no page extensions");
}
console.log(
  `\nChecked ${result.pages ?? 0} pages and ${result.components} framed examples: ${errors} ${errors === 1 ? "error" : "errors"}.`,
);
process.exit(errors > 0 ? 1 : 0);
