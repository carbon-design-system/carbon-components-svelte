export const lazyTreeViewLevels: import("svelte/store").Readable<
  typeof import("./TreeViewLevels.svelte.js").default | null
> & { load(): void };
