export const lazyAllTags: import("svelte/store").Readable<
  typeof import("./TagSetAllTags.svelte.js").default | null
> & { load(): void };
