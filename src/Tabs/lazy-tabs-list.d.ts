export const lazyTabsList: import("svelte/store").Readable<
  typeof import("./TabsList.svelte.js").default | null
> & { load(): void };
