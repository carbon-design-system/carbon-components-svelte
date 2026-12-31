<script lang="ts">
  import { GanttChart } from "carbon-components-svelte/viz";
  import type { ComponentProps } from "svelte";

  type Task = {
    id: string;
    name: string;
    stream: string;
    start?: string;
    end?: string;
    done: number;
    after?: string[];
  };

  export let data: ReadonlyArray<Task> = [
    {
      id: "bay",
      name: "Clear the bay",
      stream: "Hall",
      start: "2026-11-02",
      end: "2026-11-13",
      done: 1,
    },
    {
      id: "build",
      name: "Build the press",
      stream: "Press",
      start: "2026-11-16",
      end: "2026-12-18",
      done: 0,
    },
    {
      id: "power",
      name: "Lay the power line",
      stream: "Hall",
      start: "2026-11-23",
      end: "2026-12-09",
      done: 0.7,
      after: ["bay"],
    },
  ];
  export let options: Partial<ComponentProps<GanttChart<Task>>> = {};
  export let selected: string | number | null = null;
  export let withCell = false;
  export let onselect: (detail: unknown) => void = () => {};
  export let onhover: (detail: unknown) => void = () => {};
</script>

<GanttChart
  {data}
  id="id"
  label="name"
  group="stream"
  start="start"
  end="end"
  progress="done"
  dependsOn="after"
  today="2026-12-14"
  title="Plan"
  locale="en-US"
  bind:selected
  on:select={(e) => onselect(e.detail)}
  on:hover={(e) => onhover(e.detail)}
  {...options}
>
  <svelte:fragment slot="cell" let:task let:formattedValue>
    {#if withCell}
      <span data-testid="cell">{task.id} {formattedValue}</span>
    {:else}
      {formattedValue}
    {/if}
  </svelte:fragment>
</GanttChart>
<output>{selected ?? ""}</output>
