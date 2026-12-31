<script lang="ts">
  import {
    DescriptionList,
    DescriptionListItem,
    LogViewer,
    queryParam,
  } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";
  import { type Line, lines } from "./log-viewer-lines";

  type Item = Line & { id: number; number?: number };

  const params = new URLSearchParams(location.search);
  const numbered = !params.has("plain");
  const toItems = (count: number, from = 0): Item[] =>
    lines(count, from).map((line, i) => ({
      ...line,
      id: from + i + 1,
      number: numbered ? from + i + 1 : undefined,
    }));

  let count = Number(params.get("count") ?? 400);
  let items = params.has("late") ? [] : toItems(count);
  const selection = queryParam("line", {
    defaultValue: null,
    parse(raw) {
      const [from, to = from] = raw.split("-");
      return { from: Number(from), to: Number(to) };
    },
    serialize: ({ from, to }) => `${from}-${to}`,
  });
  let selectedItems: ReadonlyArray<Item> = [];
  let minLevel: ComponentProps<LogViewer>["minLevel"];
  let escapes = 0;

  function append(added = 5, dropped = 0) {
    items = [...items.slice(dropped), ...toItems(added, count)];
    count += added;
  }

  const log = {
    timeZone: "Europe/Berlin",
    labelText: "Payments",
    height: "22rem",
    followEnd: !params.has("start"),
  };
</script>

<svelte:window
  on:keydown={(event) => {
    if (event.key === "Escape") escapes++;
  }}
/>

<div>
  <button type="button" on:click={() => append()}>Append</button>
  <button type="button" on:click={() => append(5, 200)}>Trim</button>
  <button type="button" on:click={() => (items = toItems(count))}>Load</button>
  <button type="button" on:click={() => (minLevel = "error")}>Errors</button>
  <output data-testid="selection"
    >{$selection ? `${$selection.from}-${$selection.to}` : "none"}, {selectedItems.length}</output
  >
  <output data-testid="escapes">{escapes}</output>
</div>
{#if params.has("details")}
  <LogViewer
    {...log}
    {items}
    {minLevel}
    bind:selection={$selection}
    bind:selectedItems
  >
    <svelte:fragment slot="details" let:item>
      <DescriptionList layout="horizontal" dividers>
        <DescriptionListItem term="Service">{item.source}</DescriptionListItem>
        <DescriptionListItem term="Request">
          <a href="#request">req_{item.id}</a>
        </DescriptionListItem>
        <DescriptionListItem term="Level">
          <button type="button" on:click={() => (minLevel = "error")}>
            Only errors
          </button>
        </DescriptionListItem>
      </DescriptionList>
    </svelte:fragment>
  </LogViewer>
{:else}
  <LogViewer
    {...log}
    {items}
    {minLevel}
    bind:selection={$selection}
    bind:selectedItems
  />
{/if}
