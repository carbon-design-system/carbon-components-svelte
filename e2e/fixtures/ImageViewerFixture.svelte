<script lang="ts">
  import { Button, ImageViewer, Stack } from "carbon-components-svelte";
  import type { ComponentProps } from "svelte";
  import { check } from "./image-viewer-images";

  const params = new URLSearchParams(location.search);
  const view = params.get("view");
  if (params.has("rtl")) document.documentElement.dir = "rtl";

  const december = check("0004127", "Dec 14", "four hundred eighty", "480.00");
  const november = check(
    "0004119",
    "Nov 3",
    "one hundred sixty-five",
    "165.00",
    1,
  );
  const marks: ComponentProps<ImageViewer>["marks"] = [
    {
      id: "words",
      text: "Amount in words",
      x: 0.12,
      y: 0.24,
      width: 0.48,
      height: 0.12,
    },
    {
      id: "sum",
      text: "Amount",
      x: 0.655,
      y: 0.2,
      width: 0.26,
      height: 0.15,
      kind: "error",
    },
  ];
  let current = { x: 0.5, y: 0.5, zoom: 1 };
</script>

{#if view === "compare"}
  <Stack>
    <ImageViewer
      src={december}
      alt="Check no. 0004127"
      ratio="5x1"
      hideMap
      bind:view={current}
      data-testid="december"
    />
    <ImageViewer
      src={november}
      alt="Check no. 0004119"
      ratio="5x1"
      hideToolbar
      hideMap
      bind:view={current}
      data-testid="november"
    />
  </Stack>
{:else}
  <ImageViewer
    src={december}
    alt="Check no. 0004127"
    {marks}
    bind:view={current}
    data-testid="viewer"
  >
    <Button
      slot="actions"
      kind="ghost"
      size="small"
      on:click={() => {
        current = { x: 0.785, y: 0.275, zoom: 3 };
      }}>Show the amount</Button
    >
  </ImageViewer>
{/if}
