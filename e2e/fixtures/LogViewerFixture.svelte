<script lang="ts">
  import { LogViewer } from "carbon-components-svelte";
  import { lines } from "./log-viewer-lines";

  const params = new URLSearchParams(location.search);
  let count = Number(params.get("count") ?? 400);
  let items = lines(count);
  let atEnd = true;

  function append(added = 5, dropped = 0) {
    items = [...items.slice(dropped), ...lines(added, count)];
    count += added;
  }
</script>

<div class="page">
  <div>
    <button type="button" on:click={() => append()}>Append</button>
    <button type="button" on:click={() => append(5, 5)}>Roll</button>
    <button type="button" on:click={() => append(5, 200)}>Trim</button>
    <span data-testid="at-end">{atEnd}</span>
  </div>
  <LogViewer
    data-testid="log"
    labelText="Payments, all services"
    height="22rem"
    {items}
    bind:atEnd
    followEnd={!params.has("start")}
    wrapText={params.has("wrap")}
  />
  <LogViewer
    data-testid="build"
    labelText="Build output"
    height="6rem"
    followEnd={false}
    items={[
      { text: "bun install v1.5.0" },
      { text: "Resolved 1,204 packages in 2.1 s" },
      { text: "Done" },
    ]}
  />
  <LogViewer data-testid="empty" labelText="Nothing yet" height="4rem" />
</div>

<style>
  .page {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
</style>
