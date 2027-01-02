export const lazyConditionDate: import("svelte/store").Readable<
  typeof import("./ConditionDate.svelte.js").default | null
> & { load(): void };

export const lazyConditionItems: import("svelte/store").Readable<
  typeof import("../MultiSelect/MultiSelect.svelte.js").default | null
> & { load(): void };
