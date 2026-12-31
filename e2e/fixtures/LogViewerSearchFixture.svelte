<script lang="ts">
  import { LogViewer } from "carbon-components-svelte";
  import { type ComponentProps, onMount } from "svelte";
  import { type Line, lines } from "./log-viewer-lines";

  const params = new URLSearchParams(location.search);
  let count = Number(params.get("count") ?? 400);
  let items: Line[] = params.has("late") ? [] : lines(count);
  const long = params.get("long");
  if (long) {
    const text = `${"payload=0f3a91 ".repeat(Number(long))}needle ${"rest ".repeat(80)}`;
    items[200] = { ...items[200], text };
    items[300] = {
      ...items[300],
      text: `${"  at step (job.ts:12:4)\n".repeat(50)}  at needle (job.ts:1:1)`,
    };
  }

  let log: LogViewer<Line>;
  let searchText = params.get("q") ?? "";
  let minLevel: ComponentProps<LogViewer>["minLevel"];
  let source = "";
  // Another function for each change of `items`, like one in the markup.
  $: filter = source
    ? (line: Line) => items.length > 0 && line.source === source
    : undefined;
  let matchesOnly = params.has("only");
  let matches: ReadonlyArray<Line> = [];
  let currentMatch: Line | null = null;
  let levelCounts: ComponentProps<LogViewer>["levelCounts"];
  let atEnd = true;

  function append(added = 5, dropped = 0) {
    items = [...items.slice(dropped), ...lines(added, count)];
    count += added;
  }

  onMount(() => {
    if (params.has("late")) items = lines(count);
    Object.assign(window, {
      go: (index: number) => {
        currentMatch = matches[index];
      },
    });
  });
</script>

<div>
  <input aria-label="Search" bind:value={searchText} />
  <button type="button" on:click={() => log.previousMatch()}>Previous</button>
  <button type="button" on:click={() => log.nextMatch()}>Next</button>
  <label><input type="checkbox" bind:checked={matchesOnly} /> Only these</label>
  <select aria-label="Level" bind:value={minLevel}>
    <option value="debug">All {items.length}</option>
    <option value="info">Info</option>
    <option value="warn"
      >{(levelCounts?.warn ?? 0) + (levelCounts?.error ?? 0)} warnings and errors</option
    >
    <option value="error">{levelCounts?.error} errors</option>
  </select>
  <select aria-label="Source" bind:value={source}>
    <option value="">All</option>
    <option>ledger-writer</option>
  </select>
  <button type="button" on:click={() => append()}>Append</button>
  <button type="button" on:click={() => append(5, 5)}>Roll</button>
  <button type="button" on:click={() => append(5, 200)}>Trim</button>
  <output data-testid="position"
    >{currentMatch ? matches.indexOf(currentMatch) + 1 : 0} of {matches.length}</output
  >
  <output data-testid="at-end">{atEnd}</output>
</div>
<LogViewer
  bind:this={log}
  labelText="Payments"
  height="22rem"
  {items}
  {searchText}
  {matchesOnly}
  {minLevel}
  {filter}
  followEnd={!params.has("start")}
  bind:matches
  bind:currentMatch
  bind:levelCounts
  bind:atEnd
/>
