// The harness's Svelte: svelte-bun resolves `svelte/*` from the directory
// `bun test` runs in (the root, or tests-svelte3 and tests-svelte4).
const sveltePkg = await import("svelte/package.json");

const SVELTE_VERSION = Number.parseInt(sveltePkg.version.split(".")[0], 10);
export const isSvelte5 = SVELTE_VERSION === 5;
export const isSvelte3 = SVELTE_VERSION === 3;
