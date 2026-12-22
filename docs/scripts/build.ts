/**
 * Builds the site into `dist/` with Bun.
 *
 * - svelte-bun compiles the components, and the `.md` pages that
 *   `scripts/svelte.ts` lists in `extensions`.
 * - bun-plugin-page adds each route's `modulepreload`s to the page, and
 *   minifies it. The router imports each page lazily, so without them a
 *   cold load of a deep link waits on the entry, then `App`, then the
 *   page's chunk, then its imports.
 * - The library's theme sheets ship as `build:css` wrote them, in one
 *   file linked ahead of the bundle's (`carbon-sheets.ts`); a framed
 *   example's iframe gets its page's trimmed copy instead
 *   (`framed-css.ts`).
 * - `public/` is copied as is, as the site's root.
 */
import fs from "node:fs";
import path from "node:path";
import { page } from "bun-plugin-page";
import { svelte } from "svelte-bun";
import { buildRoutes, FRAMED_PREFIX } from "../src/routes.ts";
import {
  carbonAlias,
  componentApi,
  componentMdSizes,
  framedStart,
  importMetaGlob,
} from "./bun-plugins.ts";
import { noCarbonSheetImports, readCarbonSheets } from "./carbon-sheets.ts";
import { importDirectly, indexHash } from "./direct-imports.ts";
import { writeFramedSheets } from "./framed-css.ts";
import { logDist } from "./log-dist.ts";
import { formatCount, formatNumber, logProgress, logStep } from "./report.ts";
import { checkPlexFonts, PLEX_URL, selfHostPlex } from "./self-host-plex.ts";
import { siteModule } from "./site-module.ts";
import { options } from "./svelte.ts";

const DOCS = path.resolve(import.meta.dirname, "..");
const PAGES = path.join(DOCS, "src/pages");
const OUTDIR = path.join(DOCS, "dist");
const SHELL = "docs/src/App.svelte";

/**
 * Writes the theme sheets as one hashed file, and a trimmed sheet per
 * framed page, then links the one a path needs ahead of the bundle's
 * sheet. `document.write` keeps the link render-blocking, as a static one
 * is; a framed page's name must be letters and digits to reach it.
 */
function linkCarbonSheets(indexFile: string) {
  const [all, ...rest] = readCarbonSheets();
  const css = [all, ...rest].join("\n");
  const name = `/assets/carbon-${Bun.hash(css).toString(36).slice(0, 8)}.css`;
  fs.writeFileSync(path.join(OUTDIR, name), css);
  const framed = writeFramedSheets({
    result,
    outdir: OUTDIR,
    repo: path.resolve(DOCS, ".."),
    carbonCss: all,
    shared: rest.join("\n"),
  });
  // The paths go in as attributes, so the script itself is constant.
  const script = `<script data-full="${Bun.escapeHTML(name)}" data-framed="${Bun.escapeHTML(framed.dir)}">(()=>{const s=document.currentScript.dataset,m=/^\\/framed\\/([A-Za-z0-9]+)\\//.exec(location.pathname),l=h=>'<link rel="stylesheet" crossorigin href="'+h+'">';document.write(l(m?s.framed+m[1]+".css":s.full))})()</script>`;
  const html = fs.readFileSync(indexFile, "utf8");
  const link = '<link rel="stylesheet"';
  if (!html.includes(link)) throw new Error("index.html links no stylesheet");
  fs.writeFileSync(indexFile, html.replace(link, `${script}${link}`));
  return { sheet: name.slice(1), framedSheets: framed.count };
}

/** Each route, by the module the router imports for it. */
function routeEntries() {
  const files = Array.from(
    new Bun.Glob("**/*").scanSync(PAGES),
    (file) => `./pages/${file.split(path.sep).join("/")}`,
  );
  return Object.fromEntries(
    Array.from(buildRoutes(files).routes.values(), (route) => [
      route.path,
      `docs/src/${route.file.slice("./".length)}`,
    ]),
  );
}

/**
 * Counts the components the build reads, and those it compiles: svelte-bun
 * preprocesses only what its cache misses.
 */
const progress = { read: 0, compiled: 0 };
let shownAt = 0;
function showProgress() {
  if (performance.now() - shownAt < 100) return;
  shownAt = performance.now();
  logProgress(
    "Site",
    `${formatCount(progress.read, "component")} read, ${formatNumber(progress.compiled)} compiled`,
  );
}

const siteOptions = {
  ...options,
  cacheKey(file: string, source: string) {
    progress.read++;
    showProgress();
    return `${options.cacheKey(file, source)}\0${indexHash}`;
  },
  preprocess: [
    {
      markup() {
        progress.compiled++;
        showProgress();
      },
    },
    ...options.preprocess,
    {
      script({ content }: { content: string }) {
        return { code: importDirectly(content) };
      },
    },
  ],
};

const start = performance.now();
fs.rmSync(OUTDIR, { recursive: true, force: true });

const result = await Bun.build({
  entrypoints: [path.join(DOCS, "index.html")],
  // The repo root, so chunks from the library's `src/` and the site's
  // `docs/src/` get distinct names: two chunks with the same name and
  // content would otherwise collide.
  root: path.resolve(DOCS, ".."),
  outdir: OUTDIR,
  publicPath: "/",
  target: "browser",
  splitting: true,
  // Folds small chunks that have no top-level side effects into one their
  // importers already load: 90 fewer files, and a cold page 20 to 26 ms
  // sooner over HTTP/2.
  minChunkSize: 16384,
  minify: true,
  naming: {
    entry: "[name].[ext]",
    chunk: "assets/[dir]/[name]-[hash].[ext]",
    asset: "assets/[name]-[hash].[ext]",
  },
  external: [`${PLEX_URL}/*`],
  plugins: [
    carbonAlias,
    importMetaGlob,
    componentApi,
    componentMdSizes,
    siteModule({ dev: false }),
    framedStart({ dev: false }),
    noCarbonSheetImports,
    svelte({ ...siteOptions, production: true }),
    selfHostPlex,
    page({
      routes: {
        entries: routeEntries,
        // The entry imports `App` lazily, so its chunks are preloaded too.
        shell: [SHELL],
        preloadShell: true,
        // A framed example loads only itself, in an iframe.
        exclude: (route) => route.startsWith(FRAMED_PREFIX),
      },
      minify: true,
    }),
  ],
});

logStep(
  "Site",
  `${formatCount(progress.read, "component")}, ${progress.compiled === 0 ? "all cached" : `${formatNumber(progress.compiled)} compiled`}`,
  performance.now() - start,
);

const sheetsStart = performance.now();
fs.cpSync(path.join(DOCS, "public"), OUTDIR, { recursive: true });
const indexFile = path.join(OUTDIR, "index.html");
const { sheet, framedSheets } = linkCarbonSheets(indexFile);
const fonts = checkPlexFonts(OUTDIR, [
  indexFile,
  // The framed sheets name the same Plex files as the full one.
  path.join(OUTDIR, sheet),
  ...result.outputs.map((output) => output.path),
]);
logStep(
  "Theme sheets",
  `${formatCount(framedSheets, "framed sheet")}, ${formatCount(fonts, "Plex font")}`,
  performance.now() - sheetsStart,
);

logDist({
  result,
  outdir: OUTDIR,
  repo: path.resolve(DOCS, ".."),
  routes: routeEntries(),
  shell: ["docs/index.html", SHELL],
  carbonSheet: sheet,
});
