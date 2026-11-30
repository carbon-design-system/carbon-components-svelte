// @lists e2e/fixtures/*.html
/**
 * Builds every e2e fixture page, `e2e/fixtures/*.html`, into
 * `e2e/fixtures/dist/` with `Bun.build` and svelte-bun, for e2e/serve.ts to
 * serve. Playwright's web server runs both in CI (playwright.config.ts).
 *
 * `--outdir <dir>` writes elsewhere, relative to the working directory,
 * `--no-minify` keeps the output readable, and `--link-css` links the
 * library's stylesheets as files rather than inlining them: crassus builds
 * the fixtures this way (crassus.config.ts), since it swaps the sheet file.
 */
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { svelte, type SvelteBunOptions } from "svelte-bun";
import { carbonAlias } from "../scripts/lib/carbon-alias.ts";
import { fixturePlugins, styleModulesPlugin } from "./bun-plugins.ts";

const REPO = path.resolve(import.meta.dirname, "..");
export const FIXTURES = path.join(import.meta.dirname, "fixtures");
export const DIST = path.join(FIXTURES, "dist");

/**
 * svelte-bun's options, shared with the dev server (e2e/dev-plugin.ts) and
 * the server renders (e2e/render.ts).
 */
export const svelteOptions = {
  root: REPO,
  // In each component's module, so Bun's CSS bundler never sees them; see
  // `styleModules` in e2e/bun-plugins.ts.
  css: "injected",
  cache: true,
  // The compiler's a11y and unused-selector warnings are the fixtures' own
  // business; `check:fixtures` and svelte-lint report what matters.
  onwarn: () => {},
} satisfies SvelteBunOptions;

/** The fixture pages, as absolute paths. */
export function fixturePages(): string[] {
  return fs
    .readdirSync(FIXTURES)
    .filter((file) => file.endsWith(".html"))
    .sort()
    .map((file) => path.join(FIXTURES, file));
}

export async function buildFixtures({
  outdir = DIST,
  minify = true,
  linkCss = false,
}: { outdir?: string; minify?: boolean; linkCss?: boolean } = {}) {
  fs.rmSync(outdir, { recursive: true, force: true });
  const result = await Bun.build({
    entrypoints: fixturePages(),
    root: FIXTURES,
    outdir,
    target: "browser",
    conditions: ["browser"],
    splitting: true,
    minify,
    // Each page's script is named after the page. Shared chunks take the
    // name of the first page that has them.
    naming: {
      entry: "[dir]/[name].[ext]",
      chunk: "assets/[name]-[hash].[ext]",
      asset: "assets/[name]-[hash].[ext]",
    },
    plugins: [
      ...(linkCss
        ? [styleModulesPlugin({ linkInto: outdir }), carbonAlias]
        : fixturePlugins),
      svelte({ ...svelteOptions, production: true }),
    ],
  });
  return result;
}

if (import.meta.main) {
  const { values } = parseArgs({
    options: {
      outdir: { type: "string" },
      "no-minify": { type: "boolean", default: false },
      "link-css": { type: "boolean", default: false },
    },
  });
  const start = performance.now();
  const result = await buildFixtures({
    outdir: values.outdir ? path.resolve(values.outdir) : DIST,
    minify: !values["no-minify"],
    linkCss: values["link-css"],
  });
  const pages = result.outputs.filter((o) => o.path.endsWith(".html")).length;
  const seconds = ((performance.now() - start) / 1000).toFixed(2);
  console.log(
    `Built ${pages} fixture pages, ${result.outputs.length} files, in ${seconds} s`,
  );
}
