/**
 * What the e2e fixtures need from Bun beyond svelte-bun and the
 * `carbon-components-svelte` alias, in the build (e2e/build.ts) and the dev
 * server (e2e/dev.ts, through e2e/dev-plugin.ts).
 */
import path from "node:path";
import type { BunPlugin } from "bun";
import { carbonAlias, resolveCarbon } from "../scripts/lib/carbon-alias.ts";

const CSS = /\.css$/;
const RELATIVE_IMPORT = /@import\s+["'](\.{1,2}\/[^"']+\.css)["'];?/g;

/**
 * A sheet's text with each relative `@import` replaced by the imported
 * sheet's, as a bundler resolves it: in a `<style>`, `@import "./x.css"`
 * would resolve against the page's URL instead. The theme sheets import
 * the shared component sheet this way.
 */
async function inlineImports(file: string, files: string[]): Promise<string> {
  files.push(file);
  const css = await Bun.file(file).text();
  const parts: string[] = [];
  let last = 0;
  for (const match of css.matchAll(RELATIVE_IMPORT)) {
    parts.push(css.slice(last, match.index));
    // eslint-disable-next-line no-await-in-loop -- each import is inlined in order
    parts.push(
      await inlineImports(path.resolve(path.dirname(file), match[1]), files),
    );
    last = match.index + match[0].length;
  }
  return parts.join("") + css.slice(last);
}
const CARBON_SPECIFIER = /^carbon-components-svelte\//;
const ANY = /.*/;
const LIBRARY_CSS = path.resolve(import.meta.dirname, "../css") + path.sep;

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
export const styleModules: BunPlugin = styleModulesPlugin();

/**
 * `styleModules`, but with `linkInto`, each of the library's own sheets
 * (`carbon-components-svelte/css/*.css`) is written, with its imports
 * inlined, to `<linkInto>/css/` and linked instead of inlined. crassus
 * swaps the stylesheet file a page loads, so its fixture build needs one
 * (crassus.config.ts).
 */
export function styleModulesPlugin({
  linkInto,
}: { linkInto?: string } = {}): BunPlugin {
  return {
    name: "style-modules",
    setup(build) {
      build.onResolve({ filter: CSS }, (args) => ({
        path: CARBON_SPECIFIER.test(args.path)
          ? resolveCarbon(args.path)
          : path.resolve(path.dirname(args.importer), args.path),
        namespace: "style-module",
      }));
      build.onLoad({ filter: ANY, namespace: "style-module" }, async (args) => {
        const files: string[] = [];
        const css = await inlineImports(args.path, files);
        if (linkInto && args.path.startsWith(LIBRARY_CSS)) {
          const href = `/css/${path.basename(args.path)}`;
          await Bun.write(path.join(linkInto, href), css);
          return {
            contents: `const link = document.createElement("link");
link.rel = "stylesheet";
link.href = ${JSON.stringify(href)};
document.head.append(link);
`,
            loader: "js",
            watchFiles: files,
          };
        }
        return {
          contents: `const style = document.createElement("style");
style.textContent = ${JSON.stringify(css)};
document.head.append(style);
`,
          loader: "js",
          watchFiles: files,
        };
      });
    },
  };
}

/** The plugins ahead of svelte-bun, in order. */
export const fixturePlugins: BunPlugin[] = [styleModules, carbonAlias];
