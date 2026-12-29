// @vitest-environment node
// @depends-on src/** src/index.d.ts

// A hand-written `.d.ts` next to a `.js` module is the module's public
// type: `./src/*` is a public export. Each side must cover the other's
// values:
// - a value the `.js` exports but the `.d.ts` doesn't declare is a type
//   error for anyone who imports it;
// - a value the `.d.ts` declares but the `.js` doesn't export type-checks,
//   then is `undefined` at run time.
import { existsSync, globSync, readFileSync } from "node:fs";
import path from "node:path";
import { followExports } from "svelte-ast";

const root = path.resolve(import.meta.dirname, "..");

const pairs = globSync("src/**/*.d.ts", { cwd: root })
  .filter((dts) => !dts.endsWith(".svelte.d.ts"))
  .map((dts) => [dts, dts.replace(/\.d\.ts$/, ".js")])
  .filter(([, js]) => existsSync(path.join(root, js)));

/**
 * `"types"` reads a `.d.ts` beside a `.js` file in its place, as
 * TypeScript does; `"runtime"` reads only `.js` files, as an import does.
 */
type Resolution = "types" | "runtime";

const JS_EXTENSION = /\.js$/;
/** A specifier that names something other than a module: `./Button.svelte`. */
const OTHER_EXTENSION = /\.(?!js$)\w+$/;

/**
 * The module a relative specifier names, or `undefined` for a package or a
 * component. An extensionless one, as a `.d.ts` may write, is tried as
 * `.js`.
 */
function resolve(from: string, specifier: string, resolution: Resolution) {
  if (!specifier.startsWith(".") || OTHER_EXTENSION.test(specifier)) return;
  const file = path.resolve(path.dirname(from), specifier);
  const js = JS_EXTENSION.test(file) ? file : `${file}.js`;
  const dts = js.replace(JS_EXTENSION, ".d.ts");
  if (resolution === "types" && existsSync(dts)) return dts;
  return existsSync(js) ? js : undefined;
}

const read = (file: string) =>
  existsSync(file) ? readFileSync(file, "utf8") : undefined;
// Each file's parsed export table, shared by every call below.
const cache = new Map();

/**
 * Each name `file` exports, and whether it's a value, with its re-exports
 * followed. A name from a module this can't read counts as a value.
 */
function exportsOf(file: string, resolution: Resolution = "types") {
  const { exports } = followExports(file, {
    read,
    resolve: (specifier, from) => resolve(from, specifier, resolution),
    cache,
  });
  return new Map(exports.map(({ name, kind }) => [name, kind === "value"]));
}

const values = (file: string, resolution?: Resolution) =>
  [...exportsOf(path.join(root, file), resolution)]
    .filter(([, value]) => value)
    .map(([name]) => name);

describe(".d.ts value exports", () => {
  it("declare every value the module exports", () => {
    const missing = pairs.flatMap(([dts, js]) => {
      const declared = exportsOf(path.join(root, dts));
      return values(js)
        .filter((name) => !declared.has(name))
        .map((name) => `${dts}: ${name}`);
    });
    expect(missing).toEqual([]);
  });

  it("declare only values the module exports at run time", () => {
    const missing = pairs.flatMap(([dts, js]) => {
      const exported = exportsOf(path.join(root, js), "runtime");
      return values(dts)
        .filter((name) => !exported.has(name))
        .map((name) => `${js}: ${name}`);
    });
    expect(missing).toEqual([]);
  });
});

// With TypeScript 7.1's content mappers, `./Button.svelte` is the component's
// source, whose published copy has no types, so a wrong prop passes.
// `./Button.svelte.js` is `Button.svelte.d.ts` in every version. sveld writes
// it in the files it generates.
const COMPONENT_SOURCE = /["']\.{1,2}\/[^"']*\.svelte["']/g;

it(".d.ts files import components as `.svelte.js`", () => {
  const imports = globSync("src/**/*.d.ts", { cwd: root }).flatMap((dts) =>
    (
      readFileSync(path.join(root, dts), "utf8").match(COMPONENT_SOURCE) ?? []
    ).map((specifier) => `${dts}: ${specifier}`),
  );
  expect(imports).toEqual([]);
});
