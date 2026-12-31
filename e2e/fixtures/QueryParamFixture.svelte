<script lang="ts">
  import { queryParam } from "carbon-components-svelte";

  const item = queryParam("item", { defaultValue: "", addHistory: true });
  const status = queryParam("status", { defaultValue: "open" });
  const tab = queryParam("tab", { defaultValue: "", addHistory: true });

  const items: string[] = [];
  item.subscribe((value) => items.push(value));
  Object.assign(window, { items });
</script>

<div style="position: fixed; inset-inline-end: 0">
  <output data-testid="item">{$item}</output>
  <output data-testid="status">{$status}</output>
  <button type="button" on:click={() => ($item = "")}>Close</button>
  <button
    type="button"
    on:click={() => {
      $item = "";
      $item = "3";
      $status = "done";
    }}>Reopen</button
  >
  <button type="button" on:click={() => ($status = "waiting")}>Waiting</button>
  <button type="button" on:click={() => ($tab = "notes")}>Notes</button>
  <button
    type="button"
    on:click={() => {
      $tab = "";
      $item = "";
    }}>Close both</button
  >
</div>
{#each { length: 100 } as _, index}
  <button
    type="button"
    style="display: block; block-size: 50px"
    on:click={() => ($item = `${index}`)}>Item {index}</button
  >
{/each}
