<script lang="ts">
  import { VirtualList } from "carbon-components-svelte";

  const params = new URLSearchParams(location.search);
  const measured = params.has("measured");
  const external = params.has("external");
  const rows = (count: number, from = 0) =>
    Array.from({ length: count }, (_, i) => ({
      id: from + i,
      height: measured ? 30 + ((from + i) % 5) * 20 : 40,
    }));

  let items = rows(2000);
  /** Adds 20 rows and drops the 20 oldest, as a log of a fixed length does. */
  function roll() {
    const last = items[items.length - 1].id;
    items = [...items.slice(20), ...rows(20, last + 1)];
  }
  /** Adds 20 rows and drops 400, as a log that is trimmed once in a while. */
  function trim() {
    const last = items[items.length - 1].id;
    items = [...items.slice(400), ...rows(20, last + 1)];
  }
  let list: VirtualList<{ id: number; height: number }>;
  let scroller: HTMLDivElement | null = null;
  let atEnd = false;
  let followEnd = params.has("follow");
  let index = 0;
  let block: "start" | "center" | "end" | "nearest" = "nearest";
</script>

<div class="page">
  <div class="bar">
    <button
      type="button"
      on:click={() => (items = [...items, ...rows(20, items.length)])}
    >
      Append
    </button>
    <button type="button" on:click={roll}>Roll</button>
    <button type="button" on:click={trim}>Trim</button>
    <label>Follow <input type="checkbox" bind:checked={followEnd} /></label>
    <input data-testid="index" type="number" bind:value={index} />
    <select data-testid="block" bind:value={block}>
      <option>start</option>
      <option>center</option>
      <option>end</option>
      <option>nearest</option>
    </select>
    <button type="button" on:click={() => list.scrollToIndex(index, { block })}
      >Go</button
    >
    <span data-testid="at-end">{atEnd}</span>
  </div>
  <div
    class="pane"
    class:auto={params.has("auto")}
    class:scrolls={external}
    data-testid="pane"
    bind:this={scroller}
  >
    {#if !external || scroller}
      <VirtualList
        bind:this={list}
        bind:atEnd
        data-testid="list"
        labelText="Rows"
        {items}
        itemHeight={40}
        containerHeight={200}
        fill
        {followEnd}
        {measured}
        scrollElement={external ? scroller : null}
        getKey={(item) => item.id}
        let:item
        let:index
      >
        <div
          class="row"
          data-row={index}
          data-id={item.id}
          style:height="{item.height}px"
        >
          Row {index}
        </div>
      </VirtualList>
    {/if}
  </div>
</div>

<style>
  .page {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .pane {
    height: 300px;
    outline: 1px solid;
  }
  .pane.auto {
    height: auto;
  }
  .pane.scrolls {
    overflow-y: auto;
  }
  .row {
    box-sizing: border-box;
    border-bottom: 1px solid;
  }
</style>
