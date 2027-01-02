// @depends-on css/**
import { createHash } from "node:crypto";
import { watch } from "node:fs";
import { access, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Glob } from "bun";
import { transform } from "lightningcss";
import { compileCached, hashScss } from "./lib/css-cache";
import { targets } from "./lib/css-targets";

const PARTIAL_FILE_REGEX = /^_/;
const CACHE_DIR = ".cache/build-css";
const WATCH = process.argv.includes("--watch");
const FULL_THEMES = process.argv.includes("--themes");
// Built by default: `all` and the `carbon` component sheet it imports, and
// the small sheets the docs site loads.
const DEFAULT_ENTRIES = [
  "all",
  "carbon",
  "devtools",
  "fonts",
  "prose",
  "syntax",
  "syntax-tokens",
  "viz",
];

// `BUILD_CSS_MINIFY=0` keeps the output readable for debugging.
const MINIFY = process.env.BUILD_CSS_MINIFY !== "0";

// The tests compile the expanded style (tests/css/compile.ts), so a local
// build shares their 8 s compile of carbon.scss. What ships stays compressed:
// lightningcss keeps the spaces in a `var()` fallback, about 0.5 kB.
const STYLE = process.env.CI || FULL_THEMES ? "compressed" : "expanded";

/**
 * Lowers the CSS to the browser targets (vendor prefixes such as
 * `-webkit-user-select`) and minifies it. It runs locally as in CI, so
 * local and e2e builds style pages the way the published CSS does; it
 * costs ~15ms against the Sass compile's seconds.
 */
function postprocessCss(css: string, outFile: string): Uint8Array {
  const { code } = transform({
    filename: outFile,
    code: Buffer.from(css, "utf8"),
    targets,
    minify: MINIFY,
  });
  return code;
}

function themeEntries() {
  return Array.from(new Glob("*.scss").scanSync({ cwd: "css" }))
    .filter((file) => !PARTIAL_FILE_REGEX.test(file))
    .sort()
    .map((file) => path.parse(file));
}

function compileEntries() {
  const entries = themeEntries();
  if (FULL_THEMES) return entries;
  if (!entries.some((entry) => entry.name === "all")) {
    throw new Error("css/all.scss is required for the default CSS build");
  }
  return entries.filter((entry) => DEFAULT_ENTRIES.includes(entry.name));
}

async function hashPathStats(files: string[], cwd: string): Promise<string> {
  const hash = createHash("sha256");
  const stats = await Promise.all(
    files.map((file) => stat(path.join(cwd, file))),
  );
  files.forEach((file, i) => {
    hash.update(file);
    hash.update("\0");
    hash.update(String(stats[i].mtimeMs));
    hash.update("\0");
    hash.update(String(stats[i].size));
    hash.update("\0");
  });
  return hash.digest("hex");
}

async function hashGlob(pattern: string, cwd: string): Promise<string> {
  const files = Array.from(new Glob(pattern).scanSync({ cwd })).sort();
  return await hashPathStats(files, cwd);
}

async function sharedInputs(): Promise<string> {
  const packageJson = JSON.parse(await readFile("package.json", "utf8")) as {
    devDependencies?: {
      lightningcss?: string;
    };
  };

  return [
    await hashGlob("_*.scss", "css"),
    await hashGlob("syntax/**/*.scss", "css"),
    await hashGlob("viz/**/*.scss", "css"),
    await hashGlob("vendor/**/*.scss", "css"),
    packageJson.devDependencies?.lightningcss ?? "",
    JSON.stringify(targets),
    STYLE,
    MINIFY ? "lightningcss-minify" : "lightningcss-targets",
    "stat-cache-v1",
  ].join("\0");
}

function inputHash(entryMtimeSize: string, shared: string): string {
  const hash = createHash("sha256");
  hash.update(entryMtimeSize);
  hash.update(shared);
  return hash.digest("hex");
}

async function isCached(name: string, hash: string): Promise<boolean> {
  try {
    const cachedHash = (
      await readFile(`${CACHE_DIR}/${name}.hash`, "utf8")
    ).trim();
    if (cachedHash !== hash) return false;
    await access(`css/${name}.css`);
    return true;
  } catch {
    return false;
  }
}

function ms(started: number): string {
  return `${Math.round(performance.now() - started)}ms`;
}

async function build(): Promise<void> {
  const started = performance.now();
  await mkdir(CACHE_DIR, { recursive: true });

  const keyStarted = performance.now();
  const shared = await sharedInputs();
  const scss = compileEntries();
  console.log("[build-css] cache keys", ms(keyStarted));

  let compiled = 0;
  let cached = 0;
  let sourceHash: string | undefined;
  const workStarted = performance.now();

  await Promise.all(
    scss.map(async ({ name, base }) => {
      const file = `css/${base}`;
      const outFile = `css/${name}.css`;
      const hash = inputHash(await hashPathStats([base], "css"), shared);

      if (await isCached(name, hash)) {
        cached += 1;
        console.log("[build-css]", file, "-->", outFile, "(cached)");
        return;
      }

      console.log("[build-css]", file, "-->", outFile);
      compiled += 1;

      sourceHash ??= hashScss("css");
      const css = await compileCached(base, {
        cssDir: "css",
        sourceHash,
        style: STYLE,
      });
      const code = postprocessCss(css, outFile);

      await Bun.write(outFile, code);
      await writeFile(`${CACHE_DIR}/${name}.hash`, `${hash}\n`);
    }),
  );

  const cssTypes = `${themeEntries()
    .map(
      ({ name }) =>
        `declare module "carbon-components-svelte/css/${name}.css";`,
    )
    .join("\n")}\n`;
  const previousTypes = await readFile("css/css.d.ts", "utf8").catch(() => "");
  if (previousTypes !== cssTypes) {
    await Bun.write("css/css.d.ts", cssTypes);
  }

  console.log(
    [
      "[build-css]",
      `${compiled} compiled`,
      `${cached} cached`,
      FULL_THEMES ? "all themes" : `${DEFAULT_ENTRIES.join(", ")} only`,
      MINIFY ? "minify on" : "minify off",
      compiled ? `compile ${ms(workStarted)}` : "",
      `total ${ms(started)}`,
    ]
      .filter(Boolean)
      .join(" "),
  );
}

await build();

if (WATCH) {
  console.log("[build-css] watching css/**/*.scss");
  let pending: ReturnType<typeof setTimeout> | undefined;
  let running = false;
  let rerun = false;

  const kick = () => {
    if (running) {
      rerun = true;
      return;
    }
    running = true;
    build()
      .catch((error: unknown) => {
        console.error(error);
      })
      .finally(() => {
        running = false;
        if (rerun) {
          rerun = false;
          kick();
        }
      });
  };

  const watcher = watch("css", { recursive: true }, (_event, filename) => {
    if (filename && !filename.endsWith(".scss")) return;
    clearTimeout(pending);
    pending = setTimeout(kick, 150);
  });
  watcher.on("error", (error) => console.error(error));
}
