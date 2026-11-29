/**
 * What the e2e fixtures need from Bun beyond svelte-bun and the
 * `carbon-components-svelte` alias, in the build (e2e/build.ts) and the dev
 * server (e2e/dev.ts, through e2e/dev-plugin.ts).
 */
import path from "node:path";
import type { BunPlugin } from "bun";
import { carbonAlias, resolveCarbon } from "../scripts/lib/carbon-alias.ts";

const CSS = /\.css$/;
const CARBON_SPECIFIER = /^carbon-components-svelte\//;
const ANY = /.*/;

/**
 * Each stylesheet a fixture imports, as a module that adds it to the page
 * as a `<style>` when it runs, untouched by Bun's CSS bundler.
 *
 * - Bun lowers `inset-inline-*` to `left` and `right` under `:lang()`
 *   selectors, which a `dir="rtl"` page with no `lang` doesn't match, and
 *   takes no browser targets to stop it: the right-to-left tests fail on
 *   the bundled sheet.
 * - Bun puts every sheet a page reaches, lazy imports included, in the
 *   page's one stylesheet. The host page (fixtures/host.ts) imports every
 *   fixture lazily, so `syntax.css` would style every fixture there. As a
 *   module, a sheet arrives with its fixture, as under Vite, and the host
 *   turns it off while another fixture is mounted.
 *
 * Components' own styles are in their modules too (`css: "injected"` in
 * e2e/build.ts), so no CSS reaches Bun's bundler.
 */
export const styleModules: BunPlugin = {
  name: "style-modules",
  setup(build) {
    build.onResolve({ filter: CSS }, (args) => ({
      path: CARBON_SPECIFIER.test(args.path)
        ? resolveCarbon(args.path)
        : path.resolve(path.dirname(args.importer), args.path),
      namespace: "style-module",
    }));
    build.onLoad({ filter: ANY, namespace: "style-module" }, async (args) => {
      const css = await Bun.file(args.path).text();
      return {
        contents: `const style = document.createElement("style");
style.textContent = ${JSON.stringify(css)};
document.head.append(style);
`,
        loader: "js",
        watchFiles: [args.path],
      };
    });
  },
};

/** The plugins ahead of svelte-bun, in order. */
export const fixturePlugins: BunPlugin[] = [styleModules, carbonAlias];
