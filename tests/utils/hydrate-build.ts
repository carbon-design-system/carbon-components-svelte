import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { svelte } from "svelte-bun";
import { carbonAlias } from "../../scripts/lib/carbon-alias.ts";

const REPO = fileURLToPath(new URL("../..", import.meta.url));

export type BuildOptions = {
  /** `.svelte` files to compile. One build covers all of them. */
  fixtures: string[];
};

export type BuildResult = {
  /** Holds `runtime.js` plus one `<entry>.js` per fixture. */
  serverDir: string;
  clientDir: string;
  /** Absolute fixture path to its entry name in both output dirs. */
  entries: Map<string, string>;
  svelteVersion: string;
  ms: { server: number; client: number };
  /** Deletes the build output. */
  dispose: () => void;
};

/** The version of a package installed at or above `dir`. */
function packageVersion(dir: string, name: string) {
  for (let current = dir; ; current = path.dirname(current)) {
    const pkgFile = path.join(current, "node_modules", name, "package.json");
    if (fs.existsSync(pkgFile)) {
      return String(JSON.parse(fs.readFileSync(pkgFile, "utf8")).version);
    }
    if (current === path.dirname(current)) {
      throw new Error(`Cannot find "${name}" from ${dir}`);
    }
  }
}

const SVELTE_EXTENSION = /\.svelte$/;
const NON_WORD = /\W+/g;

function entryName(file: string) {
  return path
    .relative(REPO, file)
    .replace(SVELTE_EXTENSION, "")
    .replace(NON_WORD, "_");
}

let buildCount = 0;

/**
 * Compiles `fixtures` twice with `Bun.build` and svelte-bun: a server bundle
 * and a client bundle, both in Svelte's dev mode, so hydration warnings
 * exist. Each side is one build with code splitting, so every fixture on it
 * shares a single Svelte runtime with that side's `runtime.js`.
 *
 * Output goes to `node_modules/.cache/ccs-hydrate/` under the repo root.
 */
export async function buildFixtures(opts: BuildOptions): Promise<BuildResult> {
  const svelteVersion = packageVersion(REPO, "svelte");

  if (Number(svelteVersion.split(".")[0]) < 5) {
    throw new Error(
      `Hydration builds support Svelte 5 only (found ${svelteVersion})`,
    );
  }

  const fixtures = [...new Set(opts.fixtures.map((f) => path.resolve(f)))];
  const hash = createHash("sha1")
    .update(JSON.stringify({ fixtures, pid: process.pid, n: buildCount++ }))
    .digest("hex")
    .slice(0, 12);
  const base = path.join(REPO, "node_modules/.cache/ccs-hydrate", hash);
  const serverDir = path.join(base, "server");
  const clientDir = path.join(base, "client");
  const entries = new Map(fixtures.map((f) => [f, entryName(f)]));

  // One module per output, named as the output is: Bun names an entry's
  // output after its file, and two fixtures can share a file name.
  fs.rmSync(base, { recursive: true, force: true });
  const entry = (dir: string, name: string, code: string) => {
    fs.mkdirSync(path.join(base, dir), { recursive: true });
    const file = path.join(base, dir, `${name}.js`);
    fs.writeFileSync(file, code);
    return file;
  };
  const fixtureEntries = fixtures.map((f) =>
    entry(
      "entries",
      entries.get(f) as string,
      `export { default } from ${JSON.stringify(f)};\n`,
    ),
  );
  const runtimes = {
    server: entry(
      "entries-server",
      "runtime",
      `export { render } from "svelte/server";\n`,
    ),
    client: entry(
      "entries-client",
      "runtime",
      `export { flushSync, hydrate, tick, unmount } from "svelte";\n`,
    ),
  };

  const build = (side: "server" | "client", outdir: string) =>
    Bun.build({
      entrypoints: [runtimes[side], ...fixtureEntries],
      root: base,
      outdir,
      target: side === "server" ? "bun" : "browser",
      format: "esm",
      splitting: true,
      minify: false,
      conditions:
        side === "server" ? ["development"] : ["browser", "development"],
      define: { "process.env.NODE_ENV": JSON.stringify("development") },
      naming: {
        entry: "[name].[ext]",
        chunk: "chunks/[name]-[hash].[ext]",
        asset: "assets/[name]-[hash].[ext]",
      },
      plugins: [
        carbonAlias,
        svelte({
          root: REPO,
          side,
          // Svelte only emits hydration warnings in dev.
          production: false,
          // One Svelte for every file, from the install being tested.
          dedupe: true,
          cache: true,
          // Compile-time a11y and unused-export warnings are not hydration
          // drift.
          onwarn: () => {},
        }),
      ],
    });

  const ms = { server: 0, client: 0 };

  try {
    let start = performance.now();
    await build("server", serverDir);
    ms.server = Math.round(performance.now() - start);

    start = performance.now();
    await build("client", clientDir);
    ms.client = Math.round(performance.now() - start);
  } catch (error) {
    fs.rmSync(base, { recursive: true, force: true });
    throw error;
  }

  return {
    serverDir,
    clientDir,
    entries,
    svelteVersion,
    ms,
    dispose: () => fs.rmSync(base, { recursive: true, force: true }),
  };
}
