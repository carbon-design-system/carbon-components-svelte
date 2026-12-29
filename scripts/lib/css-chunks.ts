// @depends-on css/**
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const LOAD = /^\s*@(?:import|use|forward)\s+["'](?!sass:)([^"']+)["']/gm;
const MODULE = /@include\s+exports\(\s*["']([^"']+)["']\s*\)/g;
const COMPONENT = /^@import "carbon-components\/scss\/components\//;
const STYLES = '@import "./carbon-styles";';
const CHUNKS = 10;
const START = ".ccs-chunk-start";
const START_RULE = /\.ccs-chunk-start\s*\{[^}]*\}\s*/;
const CHARSET = /^@charset "UTF-8";\s*/;

export type Chunk = {
  source: string;
  /** Every file the chunk reads, for its cache key. */
  files: string[];
};

/**
 * The files `url` can name in a file of `dir`: Sass picks one, by whether
 * it's imported or used, so all of them count.
 */
function resolve(url: string, dir: string, loadPath: string): string[] {
  const { dir: folder, base } = path.parse(url);
  for (const from of [dir, loadPath]) {
    const files = [
      path.join(from, folder, `_${base}`),
      path.join(from, folder, base),
      path.join(from, url, "_index"),
      path.join(from, url, "index"),
    ]
      .flatMap((file) => [`${file}.import.scss`, `${file}.scss`])
      .filter((file) => existsSync(file));
    if (files.length > 0) return files;
  }
  throw new Error(`No Sass file for "${url}" from ${dir}`);
}

/**
 * Splits `carbon.scss` into sheets that compile apart, so an edit to one
 * partial compiles a tenth of the components. Joined by `joinChunks`, they
 * are the sheet Sass writes for the whole file.
 *
 * Each starts with the entry's settings and globals, and with the modules the
 * chunks before it emit already in Carbon's import-once list, so a partial
 * that two chunks import is emitted once, in the first.
 */
export function splitCarbon(cssDir: string): Chunk[] {
  const loadPath = path.join(cssDir, "vendor");
  const entry = readFileSync(path.join(cssDir, "carbon.scss"), "utf8");
  const styles = readFileSync(path.join(cssDir, "_carbon-styles.scss"), "utf8");
  if (!entry.trimEnd().endsWith(STYLES)) {
    throw new Error("css/carbon.scss doesn't end with its styles");
  }
  const lines = styles.split("\n");
  const first = lines.findIndex((line) => COMPONENT.test(line));
  const head = `${entry.replace(STYLES, "")}\n${lines.slice(0, first).join("\n")}`;
  const imports = lines
    .slice(first)
    .filter((line) => line.trim() !== "" && !line.startsWith("//"));

  const seen = new Map<string, { imports: string[]; modules: string[] }>();
  const read = (file: string) => {
    let entryOf = seen.get(file);
    if (!entryOf) {
      const text = readFileSync(file, "utf8");
      entryOf = {
        imports: [...text.matchAll(LOAD)].flatMap(([, url]) =>
          resolve(url, path.dirname(file), loadPath),
        ),
        modules: [...text.matchAll(MODULE)].map(([, name]) => name),
      };
      seen.set(file, entryOf);
    }
    return entryOf;
  };
  const reach = (source: string) => {
    const files = new Set<string>();
    const queue = [...source.matchAll(LOAD)].flatMap(([, url]) =>
      resolve(url, cssDir, loadPath),
    );
    for (let file = queue.pop(); file; file = queue.pop()) {
      if (files.has(file)) continue;
      files.add(file);
      queue.push(...read(file).imports);
    }
    return files;
  };

  const size = Math.ceil(imports.length / CHUNKS);
  const bodies = [
    "",
    ...Array.from({ length: CHUNKS }, (_, i) =>
      imports.slice(i * size, (i + 1) * size).join("\n"),
    ),
  ];
  const emitted = new Set<string>();
  return bodies.map((body, i) => {
    const files = reach(`${head}\n${body}`);
    const list = [...emitted].map((name) => `"${name}"`).join(", ");
    for (const file of files) {
      for (const name of read(file).modules) emitted.add(name);
    }
    // The first holds what the head itself emits.
    const source =
      i === 0
        ? `${START} { top: 0; }\n${head}`
        : `$imported-modules: (${list});\n${head}\n${START} { top: 0; }\n${body}`;
    return { source, files: [...files].sort() };
  });
}

export function joinChunks(sheets: string[]): string {
  const parts = sheets.map((css) => {
    const start = START_RULE.exec(css);
    if (!start) throw new Error("A chunk of carbon.scss lost its marker");
    return css.slice(start.index + start[0].length).trim();
  });
  const charset = sheets.some((css) => CHARSET.test(css));
  return `${charset ? '@charset "UTF-8";\n' : ""}${parts.filter(Boolean).join("\n\n")}`;
}
