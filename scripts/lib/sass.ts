// @depends-on css/**
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

// The Dart Sass build that `sass-embedded` wraps. It ships the command line
// too, so running that needs none of the wrapper's own dependencies.
const PACKAGE_JSON = createRequire(import.meta.url).resolve(
  `sass-embedded-${process.platform}-${process.arch}/package.json`,
);
/** Names the compiler in a cache key. */
export const SASS_VERSION: string = JSON.parse(
  readFileSync(PACKAGE_JSON, "utf8"),
).version;
const DART_SASS = path.join(path.dirname(PACKAGE_JSON), "dart-sass/src");
const COMMAND = [
  path.join(DART_SASS, process.platform === "win32" ? "dart.exe" : "dart"),
  path.join(DART_SASS, "sass.snapshot"),
];

const SOURCE_MAP =
  /\n*\/\*# sourceMappingURL=data:application\/json;charset=utf-8,(\S+) \*\/\s*$/;

type SassOptions = {
  /** Resolves `@import "carbon-components/..."`: a `css/vendor` directory. */
  loadPath: string;
  style?: "expanded" | "compressed";
  /** Compiled in place of the file's own text, as if saved there. */
  source?: string;
  sourceMap?: boolean;
  /** Drops warnings and `@debug` output. */
  quiet?: boolean;
};

type SourceMap = {
  sources: string[];
  mappings: string;
  [key: string]: unknown;
};

// Each compile is a process of its own, so a build of every entry can't
// start them all at once.
const MAX_RUNNING = Math.min(4, os.availableParallelism());
let running = 0;
const waiting: Array<() => void> = [];

async function run(args: string[], source?: string): Promise<string> {
  if (running >= MAX_RUNNING) {
    await new Promise<void>((resolve) => waiting.push(resolve));
  } else {
    running += 1;
  }
  try {
    const sass = Bun.spawn([...COMMAND, ...args], {
      stdin: source === undefined ? "ignore" : Buffer.from(source),
      stdout: "pipe",
      stderr: "pipe",
    });
    const [css, messages, code] = await Promise.all([
      new Response(sass.stdout).text(),
      new Response(sass.stderr).text(),
      sass.exited,
    ]);
    if (code !== 0) throw new Error(messages.trim() || `sass exited ${code}`);
    if (messages) process.stderr.write(messages);
    return css;
  } finally {
    const next = waiting.shift();
    if (next) next();
    else running -= 1;
  }
}

export async function compileSass(
  file: string,
  {
    loadPath,
    style = "expanded",
    source,
    sourceMap = false,
    quiet = false,
  }: SassOptions,
): Promise<{ css: string; sourceMap?: SourceMap }> {
  const output = await run(
    [
      `--style=${style}`,
      ...(sourceMap
        ? ["--embed-source-map", "--source-map-urls=absolute"]
        : ["--no-source-map"]),
      // Text on stdin has no path, so its relative imports need one.
      ...(source === undefined ? [] : [`--load-path=${path.dirname(file)}`]),
      `--load-path=${loadPath}`,
      "--quiet-deps",
      "--silence-deprecation=import,global-builtin,color-functions,if-function",
      ...(quiet ? ["--quiet"] : []),
      source === undefined ? file : "--stdin",
    ],
    source,
  );
  const embedded = sourceMap ? SOURCE_MAP.exec(output) : null;
  if (!embedded) return { css: output.trimEnd() };

  const map: SourceMap = JSON.parse(decodeURIComponent(embedded[1]));
  // Sass names stdin by its whole text, as a `data:` URL.
  map.sources = map.sources.map((url) =>
    url.startsWith("data:") ? pathToFileURL(file).href : url,
  );
  return { css: output.slice(0, embedded.index), sourceMap: map };
}
