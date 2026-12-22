/**
 * Imports each name from the library's own file, not `src/index.js`.
 *
 * Every example imports from that barrel, which only re-exports. Bun drops
 * it from the output, but credits it to different pages from one build to
 * the next, which moves a chunk boundary and renames most chunks.
 */
import fs from "node:fs";
import path from "node:path";

const INDEX = path.resolve(import.meta.dirname, "../../src/index.js");
const REEXPORT = /^export\s*\{([^}]*)\}\s*from\s*"([^"]+)";/gm;
const IMPORT =
  /^([ \t]*)import\s*\{([^}]*)\}\s*from\s*["']carbon-components-svelte["'];?/gm;
const AS = /\s+as\s+/;

function readNames(list: string): { name: string; local: string }[] {
  return list
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [name, local = name] = part.split(AS);
      return { name, local };
    });
}

const index = fs.readFileSync(INDEX, "utf8");
/** For svelte-bun's `cacheKey`, as the rewrite depends on the barrel. */
export const indexHash = Bun.hash(index).toString(36);

const exported = new Map<string, { file: string; name: string }>();
for (const [, list, from] of index.matchAll(REEXPORT)) {
  const file = path.resolve(path.dirname(INDEX), from);
  for (const { name, local } of readNames(list)) {
    exported.set(local, { file, name });
  }
}

export function importDirectly(code: string): string {
  return code.replace(IMPORT, (_, indent: string, list: string) =>
    readNames(list)
      .map(({ name, local }) => {
        const target = exported.get(name);
        if (!target) {
          throw new Error(`carbon-components-svelte has no export "${name}"`);
        }
        return `${indent}import { ${target.name} as ${local} } from ${JSON.stringify(target.file)};`;
      })
      .join("\n"),
  );
}
