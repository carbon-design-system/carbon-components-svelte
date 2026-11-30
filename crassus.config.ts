// @depends-on css/*.scss
import path from "node:path";
import { pathToFileURL } from "node:url";
import { defineConfig, type Stylesheets } from "crassus";
import { initAsyncCompiler, type Options } from "sass-embedded";

// `bun run check:css` (crassus diff) and `bun run check:css:overrides`
// (crassus dead) compile the theme entries here, expanded and with a source
// map, so findings land on the .scss line. `root` is this checkout, or a
// temporary one of the base for `--base`.
const ENTRIES = ["all", "white"];

// How a theme entry pulls in the shared component sheet (css/carbon.scss).
const SHARED_IMPORT = '@import "./carbon.css";';

// The e2e fixtures as a static multi-page build, for `crassus capture` and
// `crassus usage`.
const FIXTURES = ".crassus/fixtures";

export default defineConfig({
  // Everything `compile` reads (the vendored Carbon SCSS is under
  // css/vendor), so `--base` builds and `compileAt` check out only css/ and
  // cache each build by that tree.
  inputs: "css",
  async compile(root, options) {
    const compiler = await initAsyncCompiler();
    try {
      const compile = async (name: string) => {
        const file = path.join(root, "css", `${name}.scss`);
        // A theme entry imports the shared carbon.css as plain CSS. Read
        // it the way an app gets it, with the shared sheet in place:
        // importing the carbon partial instead lets Sass inline it, so the
        // one source map still points each rule at its .scss line.
        const source = await Bun.file(file).text();
        const shared = source.includes(SHARED_IMPORT);
        const options = {
          style: "expanded",
          sourceMap: true,
          loadPaths: [path.join(root, "css/vendor")],
          quietDeps: true,
          silenceDeprecations: [
            "import",
            "global-builtin",
            "color-functions",
            "if-function",
          ],
        } satisfies Options<"async">;
        const { css, sourceMap } = shared
          ? await compiler.compileStringAsync(
              source.replace(SHARED_IMPORT, '@import "./carbon";'),
              { ...options, url: pathToFileURL(file) },
            )
          : await compiler.compileAsync(file, options);
        return [name, { css, map: sourceMap }] as const;
      };
      return Object.fromEntries(
        await Promise.all((options?.entries ?? ENTRIES).map(compile)),
      ) as Stylesheets;
    } finally {
      await compiler.dispose();
    }
  },
  // Every theme imports the shared partials, so `dead --fix` proves an edit
  // against all of them, not just the two it reports on.
  fixEntries: ["g10", "g80", "g90", "g100"],
  browser: {
    fixtures: {
      dir: FIXTURES,
      build: `bun run build:css && bun e2e/build.ts --outdir ${FIXTURES} --no-minify --link-css`,
    },
    themes: ["white", "g100"],
    themeAttribute: "theme",
    sheetMarker: ".bx--",
    // Below md, md to lg, and above max (99rem), so every min-width and
    // max-width breakpoint rule applies at one of them.
    viewports: [
      { width: 320, height: 640 },
      { width: 1280, height: 900 },
      { width: 1600, height: 900 },
    ],
    // index.html is the fixture nav, not a mounted fixture, and
    // table-of-contents-framed is static HTML around an iframe of another
    // fixture: both are ready as served.
    readySelector: "#app > *, body > nav, body > iframe",
    // compare and bisect also fail where a property stops following a theme
    // token without its value changing (a dropped `color: $text-primary`
    // falling back to the user agent's), and `tokens` maps who uses which.
    tokens: "--cds-",
  },
});
