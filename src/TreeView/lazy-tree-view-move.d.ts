export const lazyTreeViewMove: import("svelte/store").Readable<
  typeof import("./TreeViewMove.svelte.js").default | null
> & { load(): void };
