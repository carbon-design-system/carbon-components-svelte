export const lazyTreeViewMove: import("svelte/store").Readable<
  typeof import("./TreeViewMove.svelte.js").default | null
> & { load(): void };

export const lazyTreeViewMoveDialog: import("svelte/store").Readable<
  typeof import("./TreeViewMoveDialog.svelte.js").default | null
> & { load(): void };
