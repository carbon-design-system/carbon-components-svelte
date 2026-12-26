export const lazyDataTableResize: import("svelte/store").Readable<
  typeof import("./DataTableResize.svelte.js").default | null
> & { load(): void };
