<svelte:options accessors />

<script lang="ts">
  import ContainedList from "carbon-components-svelte/ContainedList/ContainedList.svelte";
  import ListDetail from "carbon-components-svelte/ListDetail/ListDetail.svelte";
  import ListDetailItem from "carbon-components-svelte/ListDetail/ListDetailItem.svelte";
  import type { ComponentProps } from "svelte";

  type Props = ComponentProps<ListDetail>;

  export let ids: Props["ids"] = undefined;
  export let selectedId: Props["selectedId"] = "";
  export let detailText: Props["detailText"] = undefined;
  export let heading = "";
  export let ownList = false;
  export let onEvent: (event: CustomEvent) => void = () => {};
</script>

<ListDetail
  {ids}
  bind:selectedId
  {detailText}
  listText="Requests"
  on:open={onEvent}
  on:close={onEvent}
>
  <svelte:fragment slot="list" let:open>
    {#if ownList}
      <button type="button" on:click={() => open(2)}>Row 2</button>
    {:else}
      <ContainedList labelText="Requests">
        {#each [0, 1, 2] as id (id)}
          <ListDetailItem {id}>Request {id}</ListDetailItem>
        {/each}
      </ContainedList>
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="detail">
    {#if heading}<h2>{heading}</h2>{/if}
  </svelte:fragment>
</ListDetail>
