<script lang="ts">
  import DecisionQueue from "carbon-components-svelte/DecisionQueue/DecisionQueue.svelte";
  import type { DecisionQueueItem } from "carbon-components-svelte/DecisionQueue/DecisionQueue.svelte";
  import type { ComponentProps } from "svelte";

  export let items: DecisionQueueItem[] = [];
  export let startsWith: {
    openId?: string;
    selectedIds?: Record<string, string>;
  } = {};
  export let drawn = false;
  export let props: Partial<ComponentProps<DecisionQueue>> = {};
  export let onevent: (type: string, detail: unknown) => void = () => {};
  let { openId, selectedIds = {} } = startsWith;
  export const getState = () => ({ openId, selectedIds });
</script>

<button type="button">Outside</button>
{#if drawn}
  <DecisionQueue
    {...props}
    {items}
    bind:selectedIds
    bind:openId
    let:item
    let:option
  >
    <i data-testid="picture">{item.id}-{option.id}</i>
    <b slot="avatar" let:item let:size data-testid="avatar">{item.id} {size}</b>
  </DecisionQueue>
{:else}
  <DecisionQueue
    {...props}
    {items}
    bind:selectedIds
    bind:openId
    on:change={({ detail }) => onevent("change", detail)}
    on:decide={({ detail }) => onevent("decide", detail)}
    on:defer={({ detail }) => onevent("defer", detail)}
    on:reply={({ detail }) => onevent("reply", detail)}
  />
{/if}
