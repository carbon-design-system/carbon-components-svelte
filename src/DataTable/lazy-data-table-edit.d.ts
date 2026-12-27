export const lazyDataTableEdit: import("svelte/store").Readable<
  typeof import("./DataTableEdit.svelte.js").default | null
> & { load(): void };

export const lazyDataTableEditField: import("svelte/store").Readable<
  typeof import("./DataTableEditField.svelte.js").default | null
> & { load(): void };
