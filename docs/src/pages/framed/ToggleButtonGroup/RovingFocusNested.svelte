<script>
  import { Box, Button, rovingFocus, Stack } from "carbon-components-svelte";

  let charts = [
    { name: "Orders", comments: ["Ines", "Omar"] },
    { name: "Returns", comments: [] },
    { name: "Stock", comments: ["Lena", "Ines", "Tom"] },
  ];

  function resolve(name, author) {
    charts = charts.map((chart) =>
      chart.name === name
        ? {
            ...chart,
            comments: chart.comments.filter((comment) => comment !== author),
          }
        : chart,
    );
  }
</script>

<Box width="28rem">
  <Stack as gap={3} let:props>
    <div
      {...props}
      role="toolbar"
      aria-label="Charts and their comments"
      use:rovingFocus={{
        selector: "[data-chart]",
        orientation: "nested",
        groupOf: (item) => item.dataset.chart,
        manageTabindex: true,
      }}
    >
      {#each charts as { name, comments } (name)}
        <Stack orientation="horizontal" gap={3}>
          <Button kind="secondary" size="small" data-chart={name}>
            {name}
          </Button>
          {#each comments as author (author)}
            <Button
              kind="ghost"
              size="small"
              data-chart={name}
              on:click={() => resolve(name, author)}
            >
              Resolve {author}
            </Button>
          {/each}
        </Stack>
      {/each}
    </div>
  </Stack>
</Box>
