export const lazyDataTableReorder: import("svelte/store").Readable<
  typeof import("./DataTableReorder.svelte.js").default | null
> & { load(): void };

export const lazyDataTableReorderDialog: import("svelte/store").Readable<
  typeof import("./DataTableReorderDialog.svelte.js").default | null
> & { load(): void };
