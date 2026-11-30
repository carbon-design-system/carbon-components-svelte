/**
 * Whether this run compiles components with `experimental.async`, as
 * `test:async` does through svelte-bun's SVELTE_BUN_COMPILER_OPTIONS.
 */
export const asyncMode: boolean =
  JSON.parse(process.env.SVELTE_BUN_COMPILER_OPTIONS || "{}").experimental
    ?.async === true;
