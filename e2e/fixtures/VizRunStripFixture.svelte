<script lang="ts">
  import "carbon-components-svelte/css/viz.css";
  import { DataTable, Stack } from "carbon-components-svelte";
  import { RunStrip } from "carbon-components-svelte/viz";

  const at = (hour: number, minute = 0) => Date.UTC(2027, 0, 1, hour, minute);
  const day = {
    domain: [at(6), at(16)] as const,
    now: at(15, 20),
    locale: "en-GB",
    utc: true,
  };
  const gray = { color: "neutral" } as const;

  const headers = [
    { key: "name", value: "Agent", width: "12rem" },
    { key: "runs", value: "Today" },
    { key: "files", value: "Files", width: "6rem" },
  ] as const;
  const rows = [
    {
      id: "work",
      name: "At work",
      files: 4,
      runs: [{ start: at(8, 20), end: at(11) }, { start: at(12) }],
    },
    {
      id: "question",
      name: "A question is open",
      files: 2,
      runs: [{ start: at(11, 20), end: at(14, 30) }],
      waits: [{ start: at(14, 20) }],
    },
    {
      id: "stuck",
      name: "Stuck",
      files: 1,
      runs: [{ start: at(10, 10), end: at(13) }],
      waits: [{ start: at(13), kind: "error" as const }],
    },
    {
      id: "paused",
      name: "Free or paused",
      files: 0,
      runs: [
        { start: at(5), end: at(10, 20), ...gray },
        { start: at(11), end: at(14, 10), ...gray },
      ],
    },
    {
      id: "begun",
      name: "Just begun",
      files: 12,
      runs: [{ start: at(15, 20) }],
    },
    { id: "nothing", name: "Nothing today", files: 0, runs: [] },
  ];
</script>

<main style="padding: 1rem;">
  <h1 class="bx--visually-hidden">Runs</h1>
  <Stack gap={7}>
    {#each ["medium", "compact"] as const as size (size)}
      <DataTable radio selectedRowIds={["stuck"]} {size} {headers} {rows}>
        <svelte:fragment slot="cell" let:cell let:row>
          {#if cell.key === "runs"}
            <RunStrip
              {...day}
              runs={row.runs}
              waits={row.waits}
              size={size === "compact" ? "sm" : "md"}
              label={row.name}
            />
          {:else}
            {cell.value}
          {/if}
        </svelte:fragment>
      </DataTable>
    {/each}
    <div data-testid="sizes">
      {#each ["sm", "md", "lg"] as const as size (size)}
        <RunStrip
          {...day}
          {size}
          runs={[...(rows[0].runs ?? []), { start: at(16), end: at(16) }]}
          waits={[
            { start: at(9), end: at(9, 30) },
            { start: at(13), kind: "error" },
          ]}
          label="Size {size}"
        />
      {/each}
    </div>
    <RunStrip
      domain={day.domain}
      runs={[
        { start: at(7), end: at(9), color: 3 },
        { start: at(15, 59), end: at(16) },
      ]}
      label="Without a now"
      locale="en-GB"
      utc
    />
  </Stack>
</main>
